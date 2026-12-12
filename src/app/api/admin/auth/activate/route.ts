import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { clearActivationCookie, currentActivationAdmin } from '@/lib/admin-session';
import { adminActivationSchema, fieldErrors } from '@/lib/admin-auth-schemas';

class ActivationConflict extends Error {}

function sessionExpired() {
  return NextResponse.json(
    { error: 'Your activation session has expired. Sign in again with your temporary credentials.' },
    { status: 401 },
  );
}

function inUse() {
  return NextResponse.json({ error: 'That email or username is already in use.' }, { status: 409 });
}

export async function GET() {
  const admin = await currentActivationAdmin();
  if (!admin) return sessionExpired();
  return NextResponse.json({ pending: true });
}

export async function POST(request: NextRequest) {
  const admin = await currentActivationAdmin();
  if (!admin) return sessionExpired();

  const parsed = adminActivationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const errors = fieldErrors(parsed.error);
    return NextResponse.json({ error: Object.values(errors)[0], fieldErrors: errors }, { status: 400 });
  }
  const { email, username, password } = parsed.data;

  if (await bcrypt.compare(password, admin.Password)) {
    return NextResponse.json(
      { error: 'Choose a new password, not your temporary one.', fieldErrors: { password: 'Choose a new password, not your temporary one.' } },
      { status: 400 },
    );
  }

  const taken = await prisma.restaurantAdmin.findFirst({
    where: {
      AdminID: { not: admin.AdminID },
      OR: [
        { Email: { equals: email, mode: 'insensitive' } },
        { Username: { equals: username, mode: 'insensitive' } },
      ],
    },
    select: { AdminID: true },
  });
  if (taken) return inUse();

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    await prisma.$transaction(async (tx) => {
      // Matches only while the account is still pending with its temporary password,
      // so a repeated or parallel activation changes nothing.
      const updated = await tx.restaurantAdmin.updateMany({
        where: { AdminID: admin.AdminID, Status: 'PENDING_ACTIVATION', Password: admin.Password },
        data: {
          Email: email, Username: username, Password: passwordHash,
          Status: 'ACTIVE', MustChangePassword: false, ActivatedAt: new Date(),
          TempCredentialsExpireAt: null, FailedLoginCount: 0, LockedUntil: null,
        },
      });
      if (updated.count !== 1) throw new ActivationConflict();
      await tx.adminSession.deleteMany({ where: { AdminID: admin.AdminID } });
    });
  } catch (error) {
    if (error instanceof ActivationConflict) return sessionExpired();
    if (typeof error === 'object' && error && 'code' in error && error.code === 'P2002') return inUse();
    throw error;
  }

  try {
    await prisma.auditLog.create({ data: {
      action: 'ADMIN_ACTIVATED', actorId: admin.AdminID, restaurantId: admin.RestaurantID,
    } });
  } catch (error) {
    console.error('Admin auth audit log failed:', error);
  }

  await clearActivationCookie();
  return NextResponse.json({ activated: true });
}
