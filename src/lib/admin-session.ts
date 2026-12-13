import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

const cookieName = 'admin_session';
const maxAge = 60 * 60 * 24 * 7;
// Short session that only allows first-time activation, never the dashboard.
const activationCookieName = 'admin_activation';
const activationMaxAge = 60 * 15;
const activationCookiePath = '/api/admin/auth';

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

async function sessionHash(name = cookieName) {
  const token = (await cookies()).get(name)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  return hashToken(token);
}

export async function currentAdmin() {
  const hash = await sessionHash();
  if (!hash) return null;
  const session = await prisma.adminSession.findUnique({
    where: { TokenHash: hash },
    include: { Admin: true },
  });
  if (!session || session.Purpose !== 'FULL' || session.ExpiresAt <= new Date() ||
      session.Admin.MustChangePassword || session.Admin.Status !== 'ACTIVE' || !session.Admin.Email) return null;
  return { ...session.Admin, Email: session.Admin.Email };
}

export async function currentActivationAdmin() {
  const hash = await sessionHash(activationCookieName);
  if (!hash) return null;
  const session = await prisma.adminSession.findUnique({
    where: { TokenHash: hash },
    include: { Admin: true },
  });
  if (!session || session.Purpose !== 'ACTIVATION' || session.ExpiresAt <= new Date() ||
      session.Admin.Status !== 'PENDING_ACTIVATION') return null;
  return session.Admin;
}

export function unauthorized() {
  return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
}

export async function startSession(adminId: string) {
  const token = randomBytes(32).toString('hex');
  await prisma.adminSession.create({ data: {
    AdminID: adminId, TokenHash: hashToken(token),
    ExpiresAt: new Date(Date.now() + maxAge * 1000),
  } });
  (await cookies()).set(cookieName, token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge,
  });
}

export async function startActivationSession(adminId: string) {
  const token = randomBytes(32).toString('hex');
  await prisma.$transaction([
    prisma.adminSession.deleteMany({ where: { AdminID: adminId, Purpose: 'ACTIVATION' } }),
    prisma.adminSession.create({ data: {
      AdminID: adminId, TokenHash: hashToken(token), Purpose: 'ACTIVATION',
      ExpiresAt: new Date(Date.now() + activationMaxAge * 1000),
    } }),
  ]);
  (await cookies()).set(activationCookieName, token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict',
    path: activationCookiePath, maxAge: activationMaxAge,
  });
}

export async function clearActivationCookie() {
  (await cookies()).set(activationCookieName, '', { path: activationCookiePath, maxAge: 0 });
}

export async function endSession() {
  const hash = await sessionHash();
  if (hash) await prisma.adminSession.deleteMany({ where: { TokenHash: hash } });
  await prisma.adminSession.deleteMany({ where: { ExpiresAt: { lte: new Date() } } });
  (await cookies()).delete(cookieName);
}

export function validAdminPassword(password: unknown): password is string {
  return typeof password === 'string' && password.length >= 8 && Buffer.byteLength(password) <= 72;
}
