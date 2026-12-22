// Restaurant Admin/Staff password recovery (Super Admin is not handled here).
//
// Flow:
//   1. requestPasswordReset   email -> 6-digit code by email (60 s), challenge cookie
//   2. verifyResetCode        code + challenge cookie -> reset cookie (10 min)
//   3. resetPassword          reset cookie + new password -> password changed
//
// Nothing secret is stored in plain text, and the code, tokens and passwords are
// never returned in responses or written to logs.
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/db';
import { isEmailConfigured, sendEmail } from '@/lib/email';
import { passwordResetCodeEmail } from '@/lib/email/templates/password-reset';

export const CODE_TTL_SECONDS = 60;
export const MAX_CODE_ATTEMPTS = 5;
export const MAX_REQUESTS_PER_WINDOW = 3;
export const REQUEST_WINDOW_MINUTES = 15;
export const RESET_TOKEN_TTL_SECONDS = 10 * 60;
const CHALLENGE_TTL_SECONDS = REQUEST_WINDOW_MINUTES * 60;
const ROW_RETENTION_HOURS = 24;
const BCRYPT_COST = 12; // same as activation
const BLOCKED_SUBSCRIPTIONS = ['SUSPENDED', 'INACTIVE']; // same as login

const COOKIE_PATH = '/api/admin/auth';
export const CHALLENGE_COOKIE = 'admin_reset_challenge';
export const RESET_COOKIE = 'admin_password_reset';

// ── Configuration ───────────────────────────────────────────────────────────
function codeSecret() {
  const secret = process.env.ADMIN_RESET_CODE_SECRET;
  return secret && secret.length >= 32 ? secret : null;
}

/** Recovery needs both a hashing secret and a working email provider. */
export function passwordResetConfigured() {
  return codeSecret() !== null && isEmailConfigured();
}

// ── Hashing ─────────────────────────────────────────────────────────────────
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const hmac = (purpose: string, value: string) =>
  createHmac('sha256', codeSecret()!).update(`${purpose}:${value}`).digest('hex');

// The code hash is bound to its own request, so a hash cannot be reused for another row.
const hashCode = (challengeHash: string, code: string) => hmac('code', `${challengeHash}:${code}`);

function sameHash(a: string, b: string) {
  const left = Buffer.from(a, 'hex');
  const right = Buffer.from(b, 'hex');
  return left.length === right.length && timingSafeEqual(left, right);
}

const newToken = () => randomBytes(32).toString('hex');
const newCode = () => randomInt(0, 1_000_000).toString().padStart(6, '0');

export function clientIp(headers: Headers) {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || headers.get('x-real-ip')?.trim() || 'unknown';
}

// ── Cookies ─────────────────────────────────────────────────────────────────
async function setCookie(name: string, value: string, maxAge: number) {
  (await cookies()).set(name, value, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: COOKIE_PATH, maxAge,
  });
}

async function clearCookie(name: string) {
  (await cookies()).set(name, '', { path: COOKIE_PATH, maxAge: 0 });
}

async function cookieHash(name: string) {
  const token = (await cookies()).get(name)?.value;
  return token && /^[a-f0-9]{64}$/.test(token) ? sha256(token) : null;
}

async function audit(action: string, admin: { AdminID: string; RestaurantID: string }) {
  try {
    await prisma.auditLog.create({ data: { action, actorId: admin.AdminID, restaurantId: admin.RestaurantID } });
  } catch (error) {
    console.error('Admin auth audit log failed:', error instanceof Error ? error.message : error);
  }
}

// ── Step 1: request a code ──────────────────────────────────────────────────
export type RequestResult =
  | { status: 'sent'; deliver: (() => Promise<void>) | null }
  | { status: 'rate_limited' }
  | { status: 'unavailable' };

/**
 * Creates a code request. Every allowed request looks the same to the caller, whether or
 * not the email has an account: unknown emails get a decoy row whose code is never sent.
 * `deliver` sends the email; the route runs it after the response so timing is equal too.
 */
export async function requestPasswordReset(email: string, ip: string): Promise<RequestResult> {
  if (!passwordResetConfigured()) return { status: 'unavailable' };

  const now = new Date();
  const emailHash = hmac('email', email);
  const ipHash = hmac('ip', ip);
  const windowStart = new Date(now.getTime() - REQUEST_WINDOW_MINUTES * 60_000);

  const [byEmail, byIp] = await Promise.all([
    prisma.adminPasswordReset.count({ where: { EmailHash: emailHash, CreatedAt: { gt: windowStart } } }),
    prisma.adminPasswordReset.count({ where: { IpHash: ipHash, CreatedAt: { gt: windowStart } } }),
  ]);
  if (byEmail >= MAX_REQUESTS_PER_WINDOW || byIp >= MAX_REQUESTS_PER_WINDOW) return { status: 'rate_limited' };

  const admin = await prisma.restaurantAdmin.findFirst({
    where: { Email: { equals: email, mode: 'insensitive' } },
    include: { Restaurant: { select: { SubscriptionStatus: true } } },
  });
  const eligible = admin && admin.Email && admin.Status === 'ACTIVE' &&
    !BLOCKED_SUBSCRIPTIONS.includes(admin.Restaurant.SubscriptionStatus) ? admin : null;

  const challenge = newToken();
  const challengeHash = sha256(challenge);
  const code = newCode();

  await prisma.$transaction([
    // A new code replaces every earlier code for this email.
    prisma.adminPasswordReset.updateMany({
      where: { EmailHash: emailHash, InvalidatedAt: null, UsedAt: null },
      data: { InvalidatedAt: now },
    }),
    prisma.adminPasswordReset.create({ data: {
      AdminID: eligible?.AdminID ?? null,
      EmailHash: emailHash,
      IpHash: ipHash,
      ChallengeHash: challengeHash,
      CodeHash: hashCode(challengeHash, code),
      CodeExpiresAt: new Date(now.getTime() + CODE_TTL_SECONDS * 1000),
      CreatedAt: now,
    } }),
    prisma.adminPasswordReset.deleteMany({
      where: { CreatedAt: { lt: new Date(now.getTime() - ROW_RETENTION_HOURS * 3600_000) } },
    }),
  ]);
  await setCookie(CHALLENGE_COOKIE, challenge, CHALLENGE_TTL_SECONDS);

  if (!eligible) return { status: 'sent', deliver: null };

  const deliver = async () => {
    try {
      await sendEmail(passwordResetCodeEmail({
        to: eligible.Email!, name: eligible.Name, code, expiresInSeconds: CODE_TTL_SECONDS,
      }));
      await audit('ADMIN_PASSWORD_RESET_REQUESTED', eligible);
    } catch (error) {
      // Logs the reason only: never the code, the address or the API key.
      console.error('Password reset email failed:', error instanceof Error ? error.message : 'unknown error');
      await audit('ADMIN_PASSWORD_RESET_EMAIL_FAILED', eligible);
    }
  };
  return { status: 'sent', deliver };
}

// ── Step 2: verify the code ─────────────────────────────────────────────────
export type VerifyResult =
  | { status: 'verified' }
  | { status: 'invalid' }            // no request, replaced, already used
  | { status: 'expired' }
  | { status: 'incorrect'; attemptsLeft: number }
  | { status: 'too_many_attempts' }
  | { status: 'unavailable' };

export async function verifyResetCode(code: string): Promise<VerifyResult> {
  if (!codeSecret()) return { status: 'unavailable' };
  const challengeHash = await cookieHash(CHALLENGE_COOKIE);
  if (!challengeHash) return { status: 'invalid' };

  const row = await prisma.adminPasswordReset.findUnique({ where: { ChallengeHash: challengeHash } });
  const now = new Date();
  if (!row || row.InvalidatedAt || row.UsedAt || row.VerifiedAt) return { status: 'invalid' };
  if (row.FailedAttempts >= MAX_CODE_ATTEMPTS) return { status: 'too_many_attempts' };
  if (row.CodeExpiresAt <= now) return { status: 'expired' };

  const open = {
    ResetID: row.ResetID, InvalidatedAt: null, UsedAt: null, VerifiedAt: null,
    FailedAttempts: { lt: MAX_CODE_ATTEMPTS }, CodeExpiresAt: { gt: now },
  };

  // Decoy rows (no account) never verify, but count attempts exactly like real ones.
  const matches = row.AdminID !== null && sameHash(row.CodeHash, hashCode(challengeHash, code));
  if (!matches) {
    const updated = await prisma.adminPasswordReset.updateMany({
      where: open, data: { FailedAttempts: { increment: 1 } },
    });
    if (updated.count !== 1) return { status: 'invalid' };
    const attempts = row.FailedAttempts + 1;
    if (attempts >= MAX_CODE_ATTEMPTS) {
      await prisma.adminPasswordReset.updateMany({ where: { ResetID: row.ResetID }, data: { InvalidatedAt: now } });
      return { status: 'too_many_attempts' };
    }
    return { status: 'incorrect', attemptsLeft: MAX_CODE_ATTEMPTS - attempts };
  }

  // Single use: only one request can move the row from "open" to "verified".
  const resetToken = newToken();
  const verified = await prisma.adminPasswordReset.updateMany({
    where: open,
    data: {
      VerifiedAt: now,
      ResetTokenHash: sha256(resetToken),
      ResetTokenExpiresAt: new Date(now.getTime() + RESET_TOKEN_TTL_SECONDS * 1000),
    },
  });
  if (verified.count !== 1) return { status: 'invalid' };

  await setCookie(RESET_COOKIE, resetToken, RESET_TOKEN_TTL_SECONDS);
  await clearCookie(CHALLENGE_COOKIE);
  return { status: 'verified' };
}

// ── Step 3: set the new password ────────────────────────────────────────────
class ResetConflict extends Error {}

async function openResetRow() {
  const tokenHash = await cookieHash(RESET_COOKIE);
  if (!tokenHash) return null;
  const row = await prisma.adminPasswordReset.findUnique({
    where: { ResetTokenHash: tokenHash },
    include: { Admin: { include: { Restaurant: { select: { SubscriptionStatus: true } } } } },
  });
  if (!row || !row.Admin || row.UsedAt || row.InvalidatedAt || !row.VerifiedAt ||
      !row.ResetTokenExpiresAt || row.ResetTokenExpiresAt <= new Date()) return null;
  const admin = row.Admin;
  if (admin.Status !== 'ACTIVE' || !admin.Email || BLOCKED_SUBSCRIPTIONS.includes(admin.Restaurant.SubscriptionStatus)) {
    return null;
  }
  return { row, admin };
}

export type ResetResult = { status: 'reset' } | { status: 'unauthorized' } | { status: 'same_password' };

export async function resetPassword(password: string): Promise<ResetResult> {
  const open = await openResetRow();
  if (!open) return { status: 'unauthorized' };
  const { row, admin } = open;

  if (await bcrypt.compare(password, admin.Password)) return { status: 'same_password' };
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  const now = new Date();

  try {
    await prisma.$transaction(async (tx) => {
      // Uses up the reset authorization; a second, parallel request matches nothing.
      const used = await tx.adminPasswordReset.updateMany({
        where: { ResetID: row.ResetID, UsedAt: null, InvalidatedAt: null, ResetTokenExpiresAt: { gt: now } },
        data: { UsedAt: now, InvalidatedAt: now },
      });
      if (used.count !== 1) throw new ResetConflict();
      await tx.adminPasswordReset.updateMany({
        where: { AdminID: admin.AdminID, InvalidatedAt: null },
        data: { InvalidatedAt: now },
      });
      await tx.restaurantAdmin.update({
        where: { AdminID: admin.AdminID },
        data: { Password: passwordHash, FailedLoginCount: 0, LockedUntil: null },
      });
      // Signs the admin out everywhere.
      await tx.adminSession.deleteMany({ where: { AdminID: admin.AdminID } });
    });
  } catch (error) {
    if (error instanceof ResetConflict) return { status: 'unauthorized' };
    throw error;
  }

  await clearCookie(RESET_COOKIE);
  await clearCookie(CHALLENGE_COOKIE);
  await audit('ADMIN_PASSWORD_RESET', admin);
  return { status: 'reset' };
}
