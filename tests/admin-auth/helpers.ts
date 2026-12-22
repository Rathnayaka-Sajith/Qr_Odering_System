import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { POST as loginRoute } from '@/app/api/admin/auth/login/route';
import { POST as logoutRoute } from '@/app/api/admin/auth/logout/route';
import { GET as activationStatusRoute, POST as activateRoute } from '@/app/api/admin/auth/activate/route';
import { GET as profileGetRoute, PATCH as profilePatchRoute } from '@/app/api/admin/profile/route';
import { GET as tablesRoute } from '@/app/api/admin/tables/route';
import { POST as forgotPasswordRoute } from '@/app/api/admin/auth/forgot-password/route';
import { POST as verifyResetCodeRoute } from '@/app/api/admin/auth/forgot-password/verify/route';
import { POST as resetPasswordRoute } from '@/app/api/admin/auth/reset-password/route';

// Every row a run creates carries this prefix, so cleanup deletes only test data.
export const runId = `t${randomBytes(4).toString('hex')}`;
const runStartedAt = new Date();
let counter = 0;
export const unique = (label: string) => `${runId}_${label}_${++counter}`.toLowerCase();

export const TEMP_PASSWORD = 'Temp-Pass-12345';
export const NEW_PASSWORD = 'Permanent-Pass-678';

function jsonRequest(url: string, method: string, body?: unknown, headers: Record<string, string> = {}) {
  return new NextRequest(`http://localhost${url}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export async function call(response: Promise<Response> | Response) {
  const res = await response;
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

export const api = {
  login: (email: string, password: string) =>
    call(loginRoute(jsonRequest('/api/admin/auth/login', 'POST', { email, password }))),
  activationStatus: () => call(activationStatusRoute()),
  activate: (body: Record<string, string>) =>
    call(activateRoute(jsonRequest('/api/admin/auth/activate', 'POST', body))),
  logout: () => call(logoutRoute()),
  profile: () => call(profileGetRoute(jsonRequest('/api/admin/profile', 'GET'))),
  updateProfile: (body: Record<string, string>) =>
    call(profilePatchRoute(jsonRequest('/api/admin/profile', 'PATCH', body))),
  tables: () => call(tablesRoute()),
  // Each call gets its own client IP unless one is given, so the per-IP limit only applies where a test wants it.
  forgotPassword: (email: string, ip = uniqueIp()) =>
    call(forgotPasswordRoute(jsonRequest('/api/admin/auth/forgot-password', 'POST', { email }, { 'x-forwarded-for': ip }))),
  verifyResetCode: (code: string) =>
    call(verifyResetCodeRoute(jsonRequest('/api/admin/auth/forgot-password/verify', 'POST', { code }))),
  resetPassword: (body: Record<string, string>) =>
    call(resetPasswordRoute(jsonRequest('/api/admin/auth/reset-password', 'POST', body))),
};

let ipCounter = 0;
export const uniqueIp = () => `test-ip-${runId}-${++ipCounter}`;

export async function createRestaurant(subscription: 'ACTIVE' | 'SUSPENDED' = 'ACTIVE') {
  const superAdminId = `${runId}-sa`;
  await prisma.superAdmin.upsert({
    where: { SuperAdminID: superAdminId },
    update: {},
    create: { SuperAdminID: superAdminId, Name: 'Test Operator', Email: `${superAdminId}@test.invalid`, PasswordHash: 'x' },
  });
  return prisma.restaurant.create({ data: {
    RestaurantID: unique('rest'), SuperAdminID: superAdminId, Name: 'Test Restaurant',
    AddressNumber: '1', AddressRoad: 'Test Road', AddressCity: 'Colombo', SubscriptionStatus: subscription,
  } });
}

export async function createPendingAdmin(restaurantId: string, options: { expiresAt?: Date | null; role?: 'MANAGER' | 'STAFF' } = {}) {
  return prisma.restaurantAdmin.create({ data: {
    RestaurantID: restaurantId, Name: 'Pending Staff', Username: unique('temp'), Email: null,
    Password: await bcrypt.hash(TEMP_PASSWORD, 4), Role: options.role ?? 'MANAGER', MustChangePassword: true,
    Status: 'PENDING_ACTIVATION',
    TempCredentialsExpireAt: options.expiresAt === undefined ? new Date(Date.now() + 72 * 3600_000) : options.expiresAt,
  } });
}

export async function createActiveAdmin(restaurantId: string, status: 'ACTIVE' | 'DISABLED' = 'ACTIVE') {
  const username = unique('staff');
  return prisma.restaurantAdmin.create({ data: {
    RestaurantID: restaurantId, Name: 'Active Staff', Username: username, Email: `${username}@example.com`,
    Password: await bcrypt.hash(NEW_PASSWORD, 4), Role: 'MANAGER', MustChangePassword: false,
    Status: status, ActivatedAt: new Date(),
  } });
}

export function activationBody(overrides: Record<string, string> = {}) {
  const username = unique('perm');
  return { email: `${username}@gmail.com`, username, password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD, ...overrides };
}

export async function cleanup() {
  const restaurants = await prisma.restaurant.findMany({
    where: { RestaurantID: { startsWith: runId } }, select: { RestaurantID: true },
  });
  const ids = restaurants.map(r => r.RestaurantID);
  await prisma.auditLog.deleteMany({ where: { restaurantId: { in: ids } } }).catch(() => {});
  // Reset rows of test admins go with the admins (cascade); decoy rows have no admin.
  await prisma.adminPasswordReset.deleteMany({ where: { AdminID: null, CreatedAt: { gte: runStartedAt } } }).catch(() => {});
  await prisma.restaurant.deleteMany({ where: { RestaurantID: { in: ids } } });
  await prisma.superAdmin.deleteMany({ where: { SuperAdminID: `${runId}-sa` } });
}
