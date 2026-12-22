import { NextRequest, NextResponse } from 'next/server';
import { adminResetCodeSchema } from '@/lib/admin-auth-schemas';
import { verifyResetCode } from '@/lib/admin-password-reset';

// Step 2 of password recovery. Success never changes the password: it only issues a
// short-lived reset authorization cookie for /api/admin/auth/reset-password.
export async function POST(request: NextRequest) {
  const parsed = adminResetCodeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Enter the 6-digit code.', code: 'INVALID_FORMAT' }, { status: 400 });
  }

  const result = await verifyResetCode(parsed.data.code);
  switch (result.status) {
    case 'verified':
      return NextResponse.json({ verified: true });
    case 'incorrect':
      return NextResponse.json({
        error: `Incorrect code. ${result.attemptsLeft} ${result.attemptsLeft === 1 ? 'attempt' : 'attempts'} left.`,
        code: 'CODE_INCORRECT', attemptsLeft: result.attemptsLeft,
      }, { status: 400 });
    case 'expired':
      return NextResponse.json({ error: 'This code has expired. Request a new code.', code: 'CODE_EXPIRED' }, { status: 400 });
    case 'too_many_attempts':
      return NextResponse.json(
        { error: 'Too many incorrect attempts. Request a new code.', code: 'TOO_MANY_ATTEMPTS' },
        { status: 429 },
      );
    case 'unavailable':
      return NextResponse.json(
        { error: 'Password reset is temporarily unavailable. Please try again later.', code: 'UNAVAILABLE' },
        { status: 503 },
      );
    default:
      return NextResponse.json(
        { error: 'This code is no longer valid. Request a new code.', code: 'CODE_INVALID' },
        { status: 400 },
      );
  }
}
