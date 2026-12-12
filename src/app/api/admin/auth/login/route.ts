import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { startActivationSession, startSession } from '@/lib/admin-session';
import { adminLoginSchema } from '@/lib/admin-auth-schemas';

const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;
// Hash of a random value nobody knows: keeps response time the same for unknown accounts.
const DUMMY_HASH = '$2b$12$vKHi7bOJHbD7Rrz17yRs3.idqJVFbQFLaMULoGfQrnrVLjqE33K5C';
const BLOCKED_SUBSCRIPTIONS = ['SUSPENDED', 'INACTIVE'];

function invalid() {
  return NextResponse.json({ error: 'Invalid username or password.' }, { status: 401 });
}

async function audit(action: string, admin: { AdminID: string; RestaurantID: string }) {
  try {
    await prisma.auditLog.create({ data: { action, actorId: admin.AdminID, restaurantId: admin.RestaurantID } });
  } catch (error) {
    console.error('Admin auth audit log failed:', error);
  }
}

export async function POST(request: NextRequest) {
  const parsed = adminLoginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Enter your username or email and password.' }, { status: 400 });
  }
  const { email: identifier, password } = parsed.data;

  const admin = await prisma.restaurantAdmin.findFirst({
    where: identifier.includes('@')
      ? { Email: { equals: identifier, mode: 'insensitive' } }
      : { Username: identifier },
    include: { Restaurant: { select: { SubscriptionStatus: true } } },
  });
  const now = new Date();
  if (!admin || (admin.LockedUntil && admin.LockedUntil > now)) {
    await bcrypt.compare(password, DUMMY_HASH);
    return invalid();
  }

  if (!await bcrypt.compare(password, admin.Password)) {
    const { FailedLoginCount } = await prisma.restaurantAdmin.update({
      where: { AdminID: admin.AdminID },
      data: { FailedLoginCount: { increment: 1 } },
      select: { FailedLoginCount: true },
    });
    if (FailedLoginCount >= MAX_FAILED_LOGINS) {
      await prisma.restaurantAdmin.update({
        where: { AdminID: admin.AdminID },
        data: { FailedLoginCount: 0, LockedUntil: new Date(now.getTime() + LOCK_MINUTES * 60_000) },
      });
    }
    await audit('ADMIN_LOGIN_FAILED', admin);
    return invalid();
  }

  const tempExpired = admin.Status === 'PENDING_ACTIVATION' &&
    admin.TempCredentialsExpireAt !== null && admin.TempCredentialsExpireAt <= now;
  if (admin.Status === 'DISABLED' || tempExpired ||
      BLOCKED_SUBSCRIPTIONS.includes(admin.Restaurant.SubscriptionStatus)) {
    await audit('ADMIN_LOGIN_FAILED', admin);
    return invalid();
  }

  if (admin.FailedLoginCount || admin.LockedUntil) {
    await prisma.restaurantAdmin.update({
      where: { AdminID: admin.AdminID },
      data: { FailedLoginCount: 0, LockedUntil: null },
    });
  }

  if (admin.Status === 'PENDING_ACTIVATION') {
    await startActivationSession(admin.AdminID);
    await audit('ADMIN_ACTIVATION_STARTED', admin);
    return NextResponse.json({ activationRequired: true });
  }

  await startSession(admin.AdminID);
  await audit('ADMIN_LOGIN', admin);
  return NextResponse.json({ authenticated: true });
}
