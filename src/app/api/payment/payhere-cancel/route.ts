// Records that the customer came back through PayHere's cancel link.
// Body: { orderId, reference }  Header: x-checkout-token
// Only moves an unfinished attempt to CANCELLED; it can never mark anything paid.
import { NextResponse } from 'next/server';
import { checkoutTokenHash } from '@/lib/customer-order-access';
import { cancelPaymentSchema } from '@/lib/payments/schemas';
import { cancelPayHereAttempt } from '@/lib/payments/payment-service';

export async function POST(request: Request) {
  const token = checkoutTokenHash(request.headers.get('x-checkout-token'));
  const parsed = cancelPaymentSchema.safeParse(await request.json().catch(() => null));
  if (!token || !parsed.success) return NextResponse.json({ error: 'Payment not found.' }, { status: 404 });
  try {
    const result = await cancelPayHereAttempt({ ...parsed.data, tokenHash: token });
    return result.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: result.error }, { status: result.status });
  } catch (error) {
    console.error('Could not record PayHere cancellation:', error);
    return NextResponse.json({ error: 'Could not update the payment. Try again.' }, { status: 500 });
  }
}
