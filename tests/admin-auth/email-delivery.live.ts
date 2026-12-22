// LIVE test: sends real password-reset emails through the configured provider.
// Not part of `npm test`. Run with:  npm run test:email
//
// Reads (never prints) these values:
//   .env.local       EMAIL_PROVIDER, BREVO_API_KEY, EMAIL_FROM_ADDRESS, EMAIL_FROM_NAME
//   .env.test.local  TEST_EMAIL_TO  (your own Gmail address)
// The end-to-end test uses the separate TEST database only (see setup.ts).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { randomInt } from 'node:crypto';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { getEmailProvider } from '@/lib/email';
import { passwordResetCodeEmail } from '@/lib/email/templates/password-reset';

// after() work is collected so the test can wait for the real email to be sent.
const pending = vi.hoisted(() => [] as Promise<unknown>[]);
vi.mock('next/server', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next/server')>();
  return { ...actual, after: (task: () => unknown) => { pending.push(Promise.resolve().then(task)); } };
});

function readEnvFile(name: string): Record<string, string | undefined> {
  const file = join(__dirname, '..', '..', name);
  return existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {};
}

const appEnv = { ...readEnvFile('.env'), ...readEnvFile('.env.local') };
const recipient = (process.env.TEST_EMAIL_TO || readEnvFile('.env.test.local').TEST_EMAIL_TO)?.trim();
const provider = getEmailProvider({ ...appEnv } as NodeJS.ProcessEnv);

// Only the email settings are copied into this process; the database stays the test one.
for (const key of ['EMAIL_PROVIDER', 'BREVO_API_KEY', 'EMAIL_FROM_ADDRESS', 'EMAIL_FROM_NAME']) {
  if (appEnv[key] !== undefined) process.env[key] = appEnv[key];
}

const settingsMissing = 'Email settings are missing; nothing was sent';

describe('live email delivery', () => {
  afterAll(async () => {
    const { cleanup } = await import('./helpers');
    const { prisma } = await import('@/lib/db');
    await cleanup();
    await prisma.$disconnect();
  });

  it('email settings are configured', () => {
    expect(provider, 'Set EMAIL_PROVIDER, BREVO_API_KEY and EMAIL_FROM_ADDRESS in .env.local').not.toBeNull();
    expect(recipient, 'Set TEST_EMAIL_TO in .env.test.local').toBeTruthy();
  });

  it('the provider accepts a password-reset email', async () => {
    expect(provider && recipient, settingsMissing).toBeTruthy();
    if (!provider || !recipient) return;
    const sampleCode = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const receipt = await provider.send(passwordResetCodeEmail({
      to: recipient, name: 'Q MENU tester', code: sampleCode, expiresInSeconds: 60,
    }));
    expect(receipt.messageId).toBeTruthy();
    console.log(`Direct send accepted by ${provider.name}, messageId ${receipt.messageId}`);
  });

  it('end to end: the forgot-password API emails a real code to an active staff account', async () => {
    expect(provider && recipient, settingsMissing).toBeTruthy();
    if (!provider || !recipient) return;
    const { api, createRestaurant, createActiveAdmin } = await import('./helpers');
    const { prisma } = await import('@/lib/db');

    // A throwaway staff account in the TEST database that uses the TEST_EMAIL_TO address.
    const restaurant = await createRestaurant();
    const admin = await createActiveAdmin(restaurant.RestaurantID);
    const existing = await prisma.restaurantAdmin.findFirst({
      where: { Email: { equals: recipient, mode: 'insensitive' } }, select: { AdminID: true },
    });
    expect(existing, 'TEST_EMAIL_TO already belongs to a staff account in the test database').toBeNull();
    await prisma.restaurantAdmin.update({ where: { AdminID: admin.AdminID }, data: { Email: recipient.toLowerCase() } });

    const errors = vi.spyOn(console, 'error');
    const res = await api.forgotPassword(recipient);
    expect(res.status).toBe(200);
    await Promise.all(pending.splice(0));
    const loggedErrors = errors.mock.calls.flat().join(' ');
    errors.mockRestore();
    expect(loggedErrors, 'the email step logged an error').toBe('');

    // Written only after the provider accepted the email.
    const sent = await prisma.auditLog.findFirst({
      where: { actorId: admin.AdminID, action: 'ADMIN_PASSWORD_RESET_REQUESTED' },
    });
    expect(sent).not.toBeNull();
    console.log('Forgot-password API: real code email accepted by the provider.');
  });
});
