import { NextRequest, NextResponse } from 'next/server';
import { adminResetPasswordSchema, fieldErrors } from '@/lib/admin-auth-schemas';
import { resetPassword } from '@/lib/admin-password-reset';

function unauthorized() {
  return NextResponse.json(
    { error: 'Your reset session has expired or is not valid. Request a new code to start again.', code: 'RESET_UNAUTHORIZED' },
    { status: 401 },
  );
}

// Step 3 of password recovery. Works only with the reset authorization cookie that a
// successful code verification issued; the frontend's own state is never trusted.
export async function POST(request: NextRequest) {
  const parsed = adminResetPasswordSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const errors = fieldErrors(parsed.error);
    return NextResponse.json({ error: Object.values(errors)[0], fieldErrors: errors, code: 'INVALID_PASSWORD' }, { status: 400 });
  }

  const result = await resetPassword(parsed.data.password);
  if (result.status === 'unauthorized') return unauthorized();
  if (result.status === 'same_password') {
    const message = 'Choose a new password, not your current one.';
    return NextResponse.json({ error: message, fieldErrors: { password: message }, code: 'SAME_PASSWORD' }, { status: 400 });
  }
  return NextResponse.json({ reset: true });
}
