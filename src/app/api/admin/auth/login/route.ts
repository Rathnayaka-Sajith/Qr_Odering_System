import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { startSession, validAdminPassword } from '@/lib/admin-session';

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const identifier = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = body?.password;
  if (!identifier || typeof password !== 'string' || !password || Buffer.byteLength(password) > 72) {
    return NextResponse.json({ error: 'Enter your username or email and password.' }, { status: 400 });
  }
  const admin = await prisma.restaurantAdmin.findFirst({
    where: identifier.includes('@')
      ? { Email: { equals: identifier, mode: 'insensitive' } }
      : { Username: identifier },
  });
  if (!admin || !await bcrypt.compare(password, admin.Password)) {
    return NextResponse.json({ error: 'Invalid username or password.' }, { status: 401 });
  }

  if (admin.MustChangePassword) {
    if (body.newPassword === undefined) {
      return NextResponse.json({ mustChangePassword: true });
    }
    if (!validAdminPassword(body.newPassword) || body.newPassword === password) {
      return NextResponse.json({ error: 'Choose a different password, at least 8 characters and at most 72 bytes.' }, { status: 400 });
    }
    const updated = await prisma.restaurantAdmin.updateMany({
      where: { AdminID: admin.AdminID, MustChangePassword: true, Password: admin.Password },
      data: { Password: await bcrypt.hash(body.newPassword, 12), MustChangePassword: false },
    });
    if (!updated.count) {
      return NextResponse.json({ error: 'Your credentials changed. Sign in again.' }, { status: 409 });
    }
  }
  await startSession(admin.AdminID);
  return NextResponse.json({ authenticated: true });
}
