import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

const cookieName = 'admin_session';
const maxAge = 60 * 60 * 24 * 7;

async function sessionHash() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  return createHash('sha256').update(token).digest('hex');
}

export async function currentAdmin() {
  const hash = await sessionHash();
  if (!hash) return null;
  const session = await prisma.adminSession.findUnique({
    where: { TokenHash: hash },
    include: { Admin: true },
  });
  if (!session || session.ExpiresAt <= new Date() || session.Admin.MustChangePassword) return null;
  return session.Admin;
}

export function unauthorized() {
  return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
}

export async function startSession(adminId: string) {
  const token = randomBytes(32).toString('hex');
  await prisma.adminSession.create({ data: {
    AdminID: adminId, TokenHash: createHash('sha256').update(token).digest('hex'),
    ExpiresAt: new Date(Date.now() + maxAge * 1000),
  } });
  (await cookies()).set(cookieName, token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge,
  });
}

export async function endSession() {
  const hash = await sessionHash();
  if (hash) await prisma.adminSession.deleteMany({ where: { TokenHash: hash } });
  (await cookies()).delete(cookieName);
}

export function validAdminPassword(password: unknown): password is string {
  return typeof password === 'string' && password.length >= 8 && Buffer.byteLength(password) <= 72;
}
