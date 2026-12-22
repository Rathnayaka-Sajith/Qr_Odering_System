import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import bcrypt from 'bcryptjs';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/db';
import { cookieJar } from './cookie-jar';
import {
  NEW_PASSWORD, TEMP_PASSWORD, activationBody, api, cleanup, createActiveAdmin,
  createPendingAdmin, createRestaurant, unique,
} from './helpers';

const GENERIC_ERROR = 'Invalid username or password.';

beforeEach(() => cookieJar.clear());
afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

async function startActivation() {
  const restaurant = await createRestaurant();
  const admin = await createPendingAdmin(restaurant.RestaurantID);
  const login = await api.login(admin.Username!, TEMP_PASSWORD);
  expect(login).toEqual({ status: 200, body: { activationRequired: true } });
  return { restaurant, admin };
}

describe('developer-issued temporary credentials', () => {
  it('script creates a pending account whose credentials lead to activation', async () => {
    const restaurant = await createRestaurant();
    const username = unique('script');
    const { stdout } = await promisify(execFile)(process.execPath, [
      'scripts/issue-admin-credentials.mjs', '--restaurant', restaurant.RestaurantID,
      '--username', username, '--name', 'Script Staff', '--role', 'STAFF',
    ], { env: { ...process.env } });
    const password = /Temporary password: (\S+)/.exec(stdout)?.[1];
    expect(password).toBeTruthy();

    const stored = await prisma.restaurantAdmin.findUniqueOrThrow({ where: { Username: username } });
    expect(stored).toMatchObject({ Status: 'PENDING_ACTIVATION', Email: null, Role: 'STAFF', RestaurantID: restaurant.RestaurantID });
    expect(stored.Password).not.toBe(password);
    expect(await bcrypt.compare(password!, stored.Password)).toBe(true);
    expect(stored.TempCredentialsExpireAt!.getTime()).toBeGreaterThan(Date.now());

    expect(await api.login(username, password!)).toEqual({ status: 200, body: { activationRequired: true } });
  });
});

describe('first-time login', () => {
  it('1. valid initial credentials give an activation session only', async () => {
    await startActivation();
    expect(cookieJar.get('admin_activation')).toBeDefined();
    expect(cookieJar.options('admin_activation')).toMatchObject({ httpOnly: true, sameSite: 'strict', path: '/api/admin/auth' });
    expect(cookieJar.get('admin_session')).toBeUndefined();
    expect((await api.activationStatus()).status).toBe(200);
  });

  it('2. invalid initial credentials are rejected with a generic error', async () => {
    const restaurant = await createRestaurant();
    const admin = await createPendingAdmin(restaurant.RestaurantID);
    expect(await api.login(admin.Username!, 'Wrong-Pass-1')).toEqual({ status: 401, body: { error: GENERIC_ERROR } });
    expect(await api.login(unique('nobody'), TEMP_PASSWORD)).toEqual({ status: 401, body: { error: GENERIC_ERROR } });
    expect(cookieJar.get('admin_activation')).toBeUndefined();
  });

  it('3. expired temporary credentials are rejected', async () => {
    const restaurant = await createRestaurant();
    const admin = await createPendingAdmin(restaurant.RestaurantID, { expiresAt: new Date(Date.now() - 1000) });
    expect(await api.login(admin.Username!, TEMP_PASSWORD)).toEqual({ status: 401, body: { error: GENERIC_ERROR } });
    expect(cookieJar.get('admin_activation')).toBeUndefined();
  });

  it('4. consumed temporary credentials cannot be used again', async () => {
    const { admin } = await startActivation();
    expect((await api.activate(activationBody())).status).toBe(200);
    cookieJar.clear();
    expect(await api.login(admin.Username!, TEMP_PASSWORD)).toEqual({ status: 401, body: { error: GENERIC_ERROR } });
  });

  it('15. a pending account cannot reach protected admin routes', async () => {
    await startActivation();
    expect((await api.profile()).status).toBe(401);
    expect((await api.tables()).status).toBe(401);
  });
});

describe('first-time activation', () => {
  it('5. saves permanent credentials and activates the account atomically', async () => {
    const { admin } = await startActivation();
    const body = activationBody({ email: `${unique('mixed')}@Gmail.com` });
    expect(await api.activate(body)).toEqual({ status: 200, body: { activated: true } });
    expect(cookieJar.get('admin_activation')).toBeUndefined();

    const stored = await prisma.restaurantAdmin.findUniqueOrThrow({ where: { AdminID: admin.AdminID } });
    expect(stored).toMatchObject({
      Email: body.email.toLowerCase(), Username: body.username, Status: 'ACTIVE', MustChangePassword: false,
      TempCredentialsExpireAt: null, RestaurantID: admin.RestaurantID, Role: admin.Role,
    });
    expect(stored.ActivatedAt).toBeInstanceOf(Date);
    expect(await bcrypt.compare(NEW_PASSWORD, stored.Password)).toBe(true);
    expect(await bcrypt.compare(TEMP_PASSWORD, stored.Password)).toBe(false);
    expect(await prisma.adminSession.count({ where: { AdminID: admin.AdminID } })).toBe(0);
  });

  it('6. rejects an email already used by another admin (any case)', async () => {
    const { restaurant, admin } = await startActivation();
    const other = await createActiveAdmin(restaurant.RestaurantID);
    const result = await api.activate(activationBody({ email: other.Email!.toUpperCase() }));
    expect(result.status).toBe(409);
    expect((await prisma.restaurantAdmin.findUniqueOrThrow({ where: { AdminID: admin.AdminID } })).Status).toBe('PENDING_ACTIVATION');
  });

  it('7. rejects a username already in use', async () => {
    const { restaurant } = await startActivation();
    const other = await createActiveAdmin(restaurant.RestaurantID);
    expect((await api.activate(activationBody({ username: other.Username! }))).status).toBe(409);
  });

  it('8. rejects mismatched passwords', async () => {
    await startActivation();
    const result = await api.activate(activationBody({ confirmPassword: 'Different-Pass-1' }));
    expect(result.status).toBe(400);
    expect(result.body.fieldErrors.confirmPassword).toBe('Passwords do not match.');
  });

  it('9. rejects weak passwords and reuse of the temporary password', async () => {
    await startActivation();
    for (const weak of ['short1', 'lettersonly', '1234567890']) {
      const result = await api.activate(activationBody({ password: weak, confirmPassword: weak }));
      expect(result.status).toBe(400);
      expect(result.body.fieldErrors.password).toBeTruthy();
    }
    const reuse = await api.activate(activationBody({ password: TEMP_PASSWORD, confirmPassword: TEMP_PASSWORD }));
    expect(reuse.status).toBe(400);
  });

  it('rejects an invalid email and an invalid username', async () => {
    await startActivation();
    expect((await api.activate(activationBody({ email: 'not-an-email' }))).status).toBe(400);
    expect((await api.activate(activationBody({ username: 'has@sign' }))).status).toBe(400);
  });

  it('10. rejects a missing, forged or expired activation token', async () => {
    expect((await api.activate(activationBody())).status).toBe(401);
    cookieJar.set('admin_activation', 'a'.repeat(64));
    expect((await api.activate(activationBody())).status).toBe(401);

    cookieJar.clear();
    const { admin } = await startActivation();
    await prisma.adminSession.updateMany({ where: { AdminID: admin.AdminID }, data: { ExpiresAt: new Date(Date.now() - 1000) } });
    expect((await api.activate(activationBody())).status).toBe(401);
  });

  it('11. an activation token cannot be reused after activation', async () => {
    await startActivation();
    const token = cookieJar.get('admin_activation')!.value;
    expect((await api.activate(activationBody())).status).toBe(200);
    cookieJar.set('admin_activation', token);
    expect((await api.activate(activationBody())).status).toBe(401);
  });

  it('18. concurrent activation attempts: exactly one succeeds', async () => {
    const { admin } = await startActivation();
    const results = await Promise.all([api.activate(activationBody()), api.activate(activationBody()), api.activate(activationBody())]);
    expect(results.filter(r => r.status === 200)).toHaveLength(1);
    const stored = await prisma.restaurantAdmin.findUniqueOrThrow({ where: { AdminID: admin.AdminID } });
    expect(stored.Status).toBe('ACTIVE');
  });
});

describe('normal login', () => {
  it('12. works with the permanent username', async () => {
    const restaurant = await createRestaurant();
    const admin = await createActiveAdmin(restaurant.RestaurantID);
    expect(await api.login(admin.Username!, NEW_PASSWORD)).toEqual({ status: 200, body: { authenticated: true } });
    expect(cookieJar.options('admin_session')).toMatchObject({ httpOnly: true, sameSite: 'lax', path: '/' });
    expect((await api.profile()).status).toBe(200);
  });

  it('13. works with the permanent email in any case', async () => {
    const restaurant = await createRestaurant();
    const admin = await createActiveAdmin(restaurant.RestaurantID);
    expect(await api.login(admin.Email!.toUpperCase(), NEW_PASSWORD)).toEqual({ status: 200, body: { authenticated: true } });
  });

  it('end to end: activate, then sign in with username and with email', async () => {
    await startActivation();
    const body = activationBody();
    expect((await api.activate(body)).status).toBe(200);
    cookieJar.clear();
    expect((await api.login(body.username, NEW_PASSWORD)).body).toEqual({ authenticated: true });
    cookieJar.clear();
    expect((await api.login(body.email, NEW_PASSWORD)).body).toEqual({ authenticated: true });
    const profile = await api.profile();
    expect(profile.body.profile).toMatchObject({ email: body.email });
    expect(JSON.stringify(profile.body)).not.toMatch(/\$2[aby]\$/);
  });

  it('14. rejects an incorrect password', async () => {
    const restaurant = await createRestaurant();
    const admin = await createActiveAdmin(restaurant.RestaurantID);
    expect(await api.login(admin.Username!, 'Wrong-Pass-1')).toEqual({ status: 401, body: { error: GENERIC_ERROR } });
    expect(cookieJar.get('admin_session')).toBeUndefined();
  });

  it('16. rejects a disabled account even with the right password', async () => {
    const restaurant = await createRestaurant();
    const admin = await createActiveAdmin(restaurant.RestaurantID, 'DISABLED');
    expect(await api.login(admin.Username!, NEW_PASSWORD)).toEqual({ status: 401, body: { error: GENERIC_ERROR } });
  });

  it('locks the account for 15 minutes after 5 wrong passwords', async () => {
    const restaurant = await createRestaurant();
    const admin = await createActiveAdmin(restaurant.RestaurantID);
    for (let i = 0; i < 5; i++) await api.login(admin.Username!, 'Wrong-Pass-1');
    expect(await api.login(admin.Username!, NEW_PASSWORD)).toEqual({ status: 401, body: { error: GENERIC_ERROR } });
    const locked = await prisma.restaurantAdmin.findUniqueOrThrow({ where: { AdminID: admin.AdminID } });
    expect(locked.LockedUntil!.getTime()).toBeGreaterThan(Date.now() + 14 * 60_000);

    await prisma.restaurantAdmin.update({ where: { AdminID: admin.AdminID }, data: { LockedUntil: new Date(Date.now() - 1000) } });
    expect((await api.login(admin.Username!, NEW_PASSWORD)).status).toBe(200);
  });
});

describe('authorization and sessions', () => {
  it('17. an admin only sees their own restaurant, with their stored role', async () => {
    const restaurantA = await createRestaurant();
    const restaurantB = await createRestaurant();
    await prisma.restaurantTable.create({ data: { RestaurantID: restaurantA.RestaurantID, TableNumber: 1, QRCodeString: unique('qr') } });
    await prisma.restaurantTable.create({ data: { RestaurantID: restaurantB.RestaurantID, TableNumber: 7, QRCodeString: unique('qr') } });
    const admin = await createActiveAdmin(restaurantA.RestaurantID);

    await api.login(admin.Username!, NEW_PASSWORD);
    const tables = await api.tables();
    expect(tables.body.tables.map((t: { name: string }) => t.name)).toEqual(['Table 1']);
    expect((await api.profile()).body.profile).toMatchObject({ restaurantId: restaurantA.RestaurantID, role: 'MANAGER' });
  });

  it('17. staff of a suspended restaurant cannot sign in', async () => {
    const restaurant = await createRestaurant('SUSPENDED');
    const admin = await createActiveAdmin(restaurant.RestaurantID);
    expect(await api.login(admin.Username!, NEW_PASSWORD)).toEqual({ status: 401, body: { error: GENERIC_ERROR } });
  });

  it('17. a disabled admin is signed out on the next request', async () => {
    const restaurant = await createRestaurant();
    const admin = await createActiveAdmin(restaurant.RestaurantID);
    await api.login(admin.Username!, NEW_PASSWORD);
    await prisma.restaurantAdmin.update({ where: { AdminID: admin.AdminID }, data: { Status: 'DISABLED' } });
    expect((await api.profile()).status).toBe(401);
  });

  it('19. expired sessions are rejected and logout ends the session', async () => {
    const restaurant = await createRestaurant();
    const admin = await createActiveAdmin(restaurant.RestaurantID);

    await api.login(admin.Username!, NEW_PASSWORD);
    await prisma.adminSession.updateMany({ where: { AdminID: admin.AdminID }, data: { ExpiresAt: new Date(Date.now() - 1000) } });
    expect((await api.profile()).status).toBe(401);

    cookieJar.clear();
    await api.login(admin.Username!, NEW_PASSWORD);
    expect((await api.profile()).status).toBe(200);
    expect((await api.logout()).status).toBe(204);
    expect(cookieJar.get('admin_session')).toBeUndefined();
    expect(await prisma.adminSession.count({ where: { AdminID: admin.AdminID } })).toBe(0);
    expect((await api.profile()).status).toBe(401);
  });
});

describe('profile email update', () => {
  it('validates format, uniqueness and only changes the signed-in admin', async () => {
    const restaurant = await createRestaurant();
    const admin = await createActiveAdmin(restaurant.RestaurantID);
    const other = await createActiveAdmin(restaurant.RestaurantID);
    await api.login(admin.Username!, NEW_PASSWORD);

    expect((await api.updateProfile({ email: 'not-an-email' })).status).toBe(400);
    expect((await api.updateProfile({ email: other.Email!.toUpperCase() })).status).toBe(409);

    const fresh = `${unique('new')}@Example.com`;
    const updated = await api.updateProfile({ email: fresh });
    expect(updated.status).toBe(200);
    expect(updated.body.profile.email).toBe(fresh.toLowerCase());
    expect((await prisma.restaurantAdmin.findUniqueOrThrow({ where: { AdminID: other.AdminID } })).Email).toBe(other.Email);
  });

  it('rejects profile changes without a signed-in admin', async () => {
    expect((await api.updateProfile({ email: `${unique('x')}@example.com` })).status).toBe(401);
  });
});
