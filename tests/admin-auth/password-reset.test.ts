import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { cookieJar } from './cookie-jar';
import { NEW_PASSWORD, api, cleanup, createActiveAdmin, createPendingAdmin, createRestaurant, uniqueIp } from './helpers';

// ── Test doubles ────────────────────────────────────────────────────────────
// Emails are captured instead of sent (a separate opt-in test sends a real one),
// and after() work is collected so a test can wait for it.
const mocks = vi.hoisted(() => ({
  sent: [] as { to: string; subject: string; html: string }[],
  pending: [] as Promise<unknown>[],
  failDelivery: false,
}));

vi.mock('@/lib/email', () => ({
  isEmailConfigured: () => true,
  sendEmail: async (message: { to: string; subject: string; html: string }) => {
    if (mocks.failDelivery) throw new Error('simulated provider failure');
    mocks.sent.push(message);
  },
}));

vi.mock('next/server', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next/server')>();
  return { ...actual, after: (task: () => unknown) => { mocks.pending.push(Promise.resolve().then(task)); } };
});

const RESET_PASSWORD = 'Brand-New-Pass-2468';
const GENERIC_MESSAGE = 'If an active staff account uses this email, we have sent it a 6-digit code.';

async function flushEmails() {
  await Promise.all(mocks.pending.splice(0));
}

function lastCodeFor(email: string) {
  const message = mocks.sent.filter(m => m.to === email).at(-1);
  const code = message?.html.match(/>(\d{6})<\/span>/)?.[1];
  if (!code) throw new Error(`No code was emailed to ${email}`);
  return code;
}

function wrongCode(code: string) {
  return code === '000000' ? '111111' : '000000';
}

async function activeAdmin() {
  const restaurant = await createRestaurant();
  return createActiveAdmin(restaurant.RestaurantID);
}

async function requestCode(email: string, ip?: string) {
  const res = await api.forgotPassword(email, ip);
  expect(res).toEqual({ status: 200, body: { message: GENERIC_MESSAGE, expiresInSeconds: 60 } });
  await flushEmails();
  return res;
}

/** Runs steps 1 and 2 for an admin and returns the issued reset-cookie value. */
async function verifiedReset(email: string) {
  await requestCode(email);
  const verify = await api.verifyResetCode(lastCodeFor(email));
  expect(verify).toEqual({ status: 200, body: { verified: true } });
  return cookieJar.get('admin_password_reset')!.value;
}

beforeEach(() => {
  cookieJar.clear();
  mocks.sent.length = 0;
  mocks.failDelivery = false;
});
afterEach(() => {
  vi.useRealTimers();
});
afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

// ── Step 1: request a code ──────────────────────────────────────────────────
describe('forgot password: requesting a code', () => {
  it('1 + 4. a registered active email gets one code by email, stored only as a hash', async () => {
    const admin = await activeAdmin();
    await requestCode(admin.Email!.toUpperCase()); // any case

    expect(mocks.sent).toHaveLength(1);
    expect(mocks.sent[0]).toMatchObject({ to: admin.Email, subject: 'Your Q MENU password reset code' });
    expect(mocks.sent[0].html).toContain('Q MENU');
    expect(mocks.sent[0].html).toContain('60 seconds');
    const code = lastCodeFor(admin.Email!);
    expect(code).toMatch(/^\d{6}$/);

    const rows = await prisma.adminPasswordReset.findMany({ where: { AdminID: admin.AdminID } });
    expect(rows).toHaveLength(1);
    const row = rows[0];
    // Nothing secret in plain text, and the 60-second expiry is set by the server.
    expect(JSON.stringify(row)).not.toContain(code);
    expect(JSON.stringify(row)).not.toContain(admin.Email!);
    expect(row.CodeExpiresAt.getTime() - row.CreatedAt.getTime()).toBe(60_000);
    // The browser gets an opaque challenge cookie, never the code.
    expect(cookieJar.get('admin_reset_challenge')?.value).toMatch(/^[a-f0-9]{64}$/);
    expect(cookieJar.options('admin_reset_challenge')).toMatchObject({ httpOnly: true, sameSite: 'strict' });

    const audit = await prisma.auditLog.findFirst({ where: { actorId: admin.AdminID, action: 'ADMIN_PASSWORD_RESET_REQUESTED' } });
    expect(audit).not.toBeNull();
  });

  it('2. rejects an invalid email format', async () => {
    for (const email of ['not-an-email', '', 'a@b']) {
      const res = await api.forgotPassword(email);
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('INVALID_EMAIL');
    }
    expect(mocks.sent).toHaveLength(0);
  });

  it('3. an unregistered email gets the identical reply, no email, and a decoy that behaves the same', async () => {
    const email = `nobody-${Date.now()}@example.com`;
    await requestCode(email);
    expect(mocks.sent).toHaveLength(0);

    const decoy = await prisma.adminPasswordReset.findFirst({ orderBy: { CreatedAt: 'desc' }, where: { AdminID: null } });
    expect(decoy).not.toBeNull();
    const verify = await api.verifyResetCode('123456');
    expect(verify.body.code).toBe('CODE_INCORRECT');
  });

  it('pending and disabled accounts get the generic reply but no code', async () => {
    const restaurant = await createRestaurant();
    const disabled = await createActiveAdmin(restaurant.RestaurantID, 'DISABLED');
    await requestCode(disabled.Email!);
    const pending = await createPendingAdmin(restaurant.RestaurantID);
    await prisma.restaurantAdmin.update({ where: { AdminID: pending.AdminID }, data: { Email: `${pending.Username}@example.com` } });
    await requestCode(`${pending.Username}@example.com`);
    expect(mocks.sent).toHaveLength(0);
  });

  it('staff of a suspended restaurant get no code', async () => {
    const restaurant = await createRestaurant('SUSPENDED');
    const admin = await createActiveAdmin(restaurant.RestaurantID);
    await requestCode(admin.Email!);
    expect(mocks.sent).toHaveLength(0);
  });

  it('allows at most 3 code requests per email and per IP in 15 minutes', async () => {
    const admin = await activeAdmin();
    for (let i = 0; i < 3; i++) await requestCode(admin.Email!);
    const limited = await api.forgotPassword(admin.Email!);
    expect(limited.status).toBe(429);
    expect(limited.body.code).toBe('RATE_LIMITED');
    await flushEmails();
    expect(mocks.sent).toHaveLength(3);

    const ip = uniqueIp();
    for (let i = 0; i < 3; i++) await requestCode(`ip-limit-${i}-${Date.now()}@example.com`, ip);
    expect((await api.forgotPassword(`ip-limit-x-${Date.now()}@example.com`, ip)).status).toBe(429);

    // The window is 15 minutes.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + 15 * 60_000 + 1000);
    await requestCode(admin.Email!);
  });

  it('a provider failure is logged without the code and the reply stays generic', async () => {
    const admin = await activeAdmin();
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.failDelivery = true;
    await requestCode(admin.Email!);
    const logged = errors.mock.calls.flat().join(' ');
    errors.mockRestore();
    expect(logged).toContain('Password reset email failed');
    expect(logged).not.toContain(admin.Email!);
    const row = await prisma.adminPasswordReset.findFirst({ where: { AdminID: admin.AdminID } });
    expect(logged).not.toMatch(/\b\d{6}\b/);
    expect(row).not.toBeNull();
  });
});

// ── Step 2: verify the code ─────────────────────────────────────────────────
describe('forgot password: verifying the code', () => {
  it('5. the correct code issues a short-lived reset authorization without changing the password', async () => {
    const admin = await activeAdmin();
    await requestCode(admin.Email!);
    const verify = await api.verifyResetCode(lastCodeFor(admin.Email!));
    expect(verify).toEqual({ status: 200, body: { verified: true } });

    expect(cookieJar.get('admin_password_reset')?.value).toMatch(/^[a-f0-9]{64}$/);
    expect(cookieJar.options('admin_password_reset')).toMatchObject({ httpOnly: true, sameSite: 'strict', maxAge: 600 });
    expect(cookieJar.get('admin_reset_challenge')).toBeUndefined();
    const stored = await prisma.restaurantAdmin.findUniqueOrThrow({ where: { AdminID: admin.AdminID } });
    expect(stored.Password).toBe(admin.Password);
  });

  it('6. an incorrect code is rejected and counts down the attempts', async () => {
    const admin = await activeAdmin();
    await requestCode(admin.Email!);
    const res = await api.verifyResetCode(wrongCode(lastCodeFor(admin.Email!)));
    expect(res).toEqual({ status: 400, body: { error: 'Incorrect code. 4 attempts left.', code: 'CODE_INCORRECT', attemptsLeft: 4 } });
    expect(cookieJar.get('admin_password_reset')).toBeUndefined();
    expect((await api.verifyResetCode('12ab56')).body.code).toBe('INVALID_FORMAT');
  });

  it('7. a code is rejected once 60 seconds have passed, even if correct', async () => {
    const admin = await activeAdmin();
    await requestCode(admin.Email!);
    const code = lastCodeFor(admin.Email!);

    const row = await prisma.adminPasswordReset.findFirstOrThrow({ where: { AdminID: admin.AdminID } });
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(row.CreatedAt.getTime() + 59_000);
    // Still valid at 59 s: check with a wrong code so the right one stays usable.
    expect((await api.verifyResetCode(wrongCode(code))).body.code).toBe('CODE_INCORRECT');
    vi.setSystemTime(row.CreatedAt.getTime() + 60_000); // exactly 60 s
    const res = await api.verifyResetCode(code);
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('CODE_EXPIRED');
    expect(cookieJar.get('admin_password_reset')).toBeUndefined();
  });

  it('8. an already used code cannot be used again', async () => {
    const admin = await activeAdmin();
    await requestCode(admin.Email!);
    const challenge = cookieJar.get('admin_reset_challenge')!.value;
    const code = lastCodeFor(admin.Email!);
    expect((await api.verifyResetCode(code)).status).toBe(200);

    expect((await api.verifyResetCode(code)).body.code).toBe('CODE_INVALID');
    cookieJar.set('admin_reset_challenge', challenge); // even with the old challenge cookie
    expect((await api.verifyResetCode(code)).body.code).toBe('CODE_INVALID');
  });

  it('9. five incorrect attempts invalidate the code', async () => {
    const admin = await activeAdmin();
    await requestCode(admin.Email!);
    const code = lastCodeFor(admin.Email!);
    for (let left = 4; left >= 1; left--) {
      expect((await api.verifyResetCode(wrongCode(code))).body.attemptsLeft).toBe(left);
    }
    const fifth = await api.verifyResetCode(wrongCode(code));
    expect(fifth.status).toBe(429);
    expect(fifth.body.code).toBe('TOO_MANY_ATTEMPTS');
    // Now even the correct code is refused.
    expect((await api.verifyResetCode(code)).body.code).toBe('CODE_INVALID');
    expect(cookieJar.get('admin_password_reset')).toBeUndefined();
  });

  it('10 + 11. resending issues a new code and the old code stops working', async () => {
    const admin = await activeAdmin();
    await requestCode(admin.Email!);
    const oldChallenge = cookieJar.get('admin_reset_challenge')!.value;
    const oldCode = lastCodeFor(admin.Email!);

    await requestCode(admin.Email!); // "New Code"
    expect(mocks.sent).toHaveLength(2);
    const newCode = lastCodeFor(admin.Email!);
    const newChallenge = cookieJar.get('admin_reset_challenge')!.value;

    if (oldCode !== newCode) {
      expect((await api.verifyResetCode(oldCode)).body.code).toBe('CODE_INCORRECT');
    }
    cookieJar.set('admin_reset_challenge', oldChallenge);
    expect((await api.verifyResetCode(oldCode)).body.code).toBe('CODE_INVALID');

    cookieJar.set('admin_reset_challenge', newChallenge);
    expect((await api.verifyResetCode(newCode)).status).toBe(200);
  });

  it('concurrent correct submissions verify exactly once', async () => {
    const admin = await activeAdmin();
    await requestCode(admin.Email!);
    const code = lastCodeFor(admin.Email!);
    const results = await Promise.all([api.verifyResetCode(code), api.verifyResetCode(code), api.verifyResetCode(code)]);
    expect(results.filter(r => r.status === 200)).toHaveLength(1);
  });
});

// ── Step 3: set the new password ────────────────────────────────────────────
describe('forgot password: setting the new password', () => {
  it('12. rejects mismatched passwords', async () => {
    const admin = await activeAdmin();
    await verifiedReset(admin.Email!);
    const res = await api.resetPassword({ password: RESET_PASSWORD, confirmPassword: `${RESET_PASSWORD}x` });
    expect(res.status).toBe(400);
    expect(res.body.fieldErrors.confirmPassword).toBe('Passwords do not match.');
  });

  it('13. rejects weak passwords and the current password', async () => {
    const admin = await activeAdmin();
    await verifiedReset(admin.Email!);
    for (const weak of ['short1', 'onlyletterspassword', '1234567890', 'x'.repeat(80) + '1']) {
      const res = await api.resetPassword({ password: weak, confirmPassword: weak });
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('INVALID_PASSWORD');
    }
    const same = await api.resetPassword({ password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD });
    expect(same.body.code).toBe('SAME_PASSWORD');
  });

  it('14 + 15 + 16. a successful reset changes the password: new one works, old one fails', async () => {
    const admin = await activeAdmin();
    await verifiedReset(admin.Email!);
    const res = await api.resetPassword({ password: RESET_PASSWORD, confirmPassword: RESET_PASSWORD });
    expect(res).toEqual({ status: 200, body: { reset: true } });
    expect(cookieJar.get('admin_password_reset')).toBeUndefined();

    const stored = await prisma.restaurantAdmin.findUniqueOrThrow({ where: { AdminID: admin.AdminID } });
    expect(stored.Password).toMatch(/^\$2[aby]\$12\$/); // bcrypt, cost 12 like activation
    expect(await bcrypt.compare(RESET_PASSWORD, stored.Password)).toBe(true);

    const rows = await prisma.adminPasswordReset.findMany({ where: { AdminID: admin.AdminID } });
    expect(rows.every(r => r.InvalidatedAt !== null)).toBe(true);
    expect(rows.some(r => r.UsedAt !== null)).toBe(true);
    const audit = await prisma.auditLog.findFirst({ where: { actorId: admin.AdminID, action: 'ADMIN_PASSWORD_RESET' } });
    expect(audit).not.toBeNull();

    expect(await api.login(admin.Email!, RESET_PASSWORD)).toEqual({ status: 200, body: { authenticated: true } });
    expect(await api.login(admin.Username!, NEW_PASSWORD)).toEqual({ status: 401, body: { error: 'Invalid username or password.' } });
  });

  it('a reset also clears a login lockout', async () => {
    const admin = await activeAdmin();
    await prisma.restaurantAdmin.update({
      where: { AdminID: admin.AdminID },
      data: { FailedLoginCount: 0, LockedUntil: new Date(Date.now() + 15 * 60_000) },
    });
    await verifiedReset(admin.Email!);
    await api.resetPassword({ password: RESET_PASSWORD, confirmPassword: RESET_PASSWORD });
    expect((await api.login(admin.Email!, RESET_PASSWORD)).status).toBe(200);
  });

  it('17. a reset token cannot be reused', async () => {
    const admin = await activeAdmin();
    const token = await verifiedReset(admin.Email!);
    expect((await api.resetPassword({ password: RESET_PASSWORD, confirmPassword: RESET_PASSWORD })).status).toBe(200);

    cookieJar.set('admin_password_reset', token);
    const again = await api.resetPassword({ password: 'Another-Pass-1357', confirmPassword: 'Another-Pass-1357' });
    expect(again.status).toBe(401);
    expect(again.body.code).toBe('RESET_UNAUTHORIZED');
    expect((await api.login(admin.Email!, RESET_PASSWORD)).status).toBe(200);
  });

  it('concurrent resets with one token succeed exactly once', async () => {
    const admin = await activeAdmin();
    await verifiedReset(admin.Email!);
    const results = await Promise.all(['Para-Pass-1111', 'Para-Pass-2222'].map(p => api.resetPassword({ password: p, confirmPassword: p })));
    expect(results.map(r => r.status).sort()).toEqual([200, 401]);
  });

  it('18. the password cannot be reset without a verified code', async () => {
    const admin = await activeAdmin();
    const body = { password: RESET_PASSWORD, confirmPassword: RESET_PASSWORD };

    expect((await api.resetPassword(body)).status).toBe(401); // no cookie at all
    cookieJar.set('admin_password_reset', 'f'.repeat(64)); // forged token
    expect((await api.resetPassword(body)).status).toBe(401);
    cookieJar.clear();
    await requestCode(admin.Email!); // code requested but not verified
    expect((await api.resetPassword(body)).status).toBe(401);

    const stored = await prisma.restaurantAdmin.findUniqueOrThrow({ where: { AdminID: admin.AdminID } });
    expect(stored.Password).toBe(admin.Password);
  });

  it('19. the reset token expires after 10 minutes', async () => {
    const admin = await activeAdmin();
    await verifiedReset(admin.Email!);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + 10 * 60_000 + 1000);
    const res = await api.resetPassword({ password: RESET_PASSWORD, confirmPassword: RESET_PASSWORD });
    expect(res.status).toBe(401);
    const stored = await prisma.restaurantAdmin.findUniqueOrThrow({ where: { AdminID: admin.AdminID } });
    expect(stored.Password).toBe(admin.Password);
  });

  it('the account status is checked again at reset time', async () => {
    const admin = await activeAdmin();
    await verifiedReset(admin.Email!);
    await prisma.restaurantAdmin.update({ where: { AdminID: admin.AdminID }, data: { Status: 'DISABLED' } });
    expect((await api.resetPassword({ password: RESET_PASSWORD, confirmPassword: RESET_PASSWORD })).status).toBe(401);
  });

  it('20. existing sessions are signed out after a reset', async () => {
    const admin = await activeAdmin();
    expect((await api.login(admin.Email!, NEW_PASSWORD)).status).toBe(200);
    expect((await api.profile()).status).toBe(200);
    const sessionCookie = cookieJar.get('admin_session')!.value;
    // A second device signed in too.
    await prisma.adminSession.create({ data: {
      AdminID: admin.AdminID, TokenHash: 'a'.repeat(64), ExpiresAt: new Date(Date.now() + 3600_000),
    } });

    await verifiedReset(admin.Email!);
    expect((await api.resetPassword({ password: RESET_PASSWORD, confirmPassword: RESET_PASSWORD })).status).toBe(200);

    expect(await prisma.adminSession.count({ where: { AdminID: admin.AdminID } })).toBe(0);
    cookieJar.set('admin_session', sessionCookie);
    expect((await api.profile()).status).toBe(401);
  });
});
