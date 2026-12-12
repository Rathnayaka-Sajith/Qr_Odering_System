import { after, NextRequest, NextResponse } from 'next/server';
import { adminForgotPasswordSchema } from '@/lib/admin-auth-schemas';
import { CODE_TTL_SECONDS, clientIp, requestPasswordReset } from '@/lib/admin-password-reset';

// Step 1 of password recovery. The reply is the same whether or not the email has an
// account; "Send a new code" calls this endpoint again.
export async function POST(request: NextRequest) {
  const parsed = adminForgotPasswordSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Enter a valid email address.', code: 'INVALID_EMAIL' }, { status: 400 });
  }

  const result = await requestPasswordReset(parsed.data.email, clientIp(request.headers));

  if (result.status === 'unavailable') {
    return NextResponse.json(
      { error: 'Password reset is temporarily unavailable. Please try again later.', code: 'UNAVAILABLE' },
      { status: 503 },
    );
  }
  if (result.status === 'rate_limited') {
    return NextResponse.json(
      { error: 'Too many code requests. Please wait 15 minutes and try again.', code: 'RATE_LIMITED' },
      { status: 429 },
    );
  }

  // The email goes out after the response, so response time doesn't reveal whether an account exists.
  if (result.deliver) after(result.deliver);
  return NextResponse.json({
    message: 'If an active staff account uses this email, we have sent it a 6-digit code.',
    expiresInSeconds: CODE_TTL_SECONDS,
  });
}
