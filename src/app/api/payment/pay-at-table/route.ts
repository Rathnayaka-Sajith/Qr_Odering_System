// "Pay at table instead": offered only after a PayHere card payment failed or
// was cancelled. Changes the bill to Pay at Table (still unpaid) so the order
// follows the existing Pay at Table workflow.
// Body: { orderId, restaurantId }  Header: x-checkout-token
import { NextResponse } from 'next/server';
import { checkoutTokenHash } from '@/lib/customer-order-access';
import { payAtTableSchema } from '@/lib/payments/schemas';
import { switchToPayAtTable } from '@/lib/payments/payment-service';

export async function POST(request: Request) {
  const token = checkoutTokenHash(request.headers.get('x-checkout-token'));
  const parsed = payAtTableSchema.safeParse(await request.json().catch(() => null));
  if (!token || !parsed.success) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  try {
    const result = await switchToPayAtTable({ ...parsed.data, tokenHash: token });
    return result.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: result.error }, { status: result.status });
  } catch (error) {
    console.error('Could not switch order to Pay at Table:', error);
    return NextResponse.json({ error: 'Could not change the payment method. Try again.' }, { status: 500 });
  }
}
