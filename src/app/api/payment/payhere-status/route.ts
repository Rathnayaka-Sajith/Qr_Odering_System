// Payment state of a customer's order, read from the database only.
// GET ?order=<orderId>[&ref=<payment reference>]  Header: x-checkout-token
import { NextResponse } from 'next/server';
import { checkoutTokenHash } from '@/lib/customer-order-access';
import { paymentStatusForCustomer } from '@/lib/payments/payment-service';

const noStore = { 'Cache-Control': 'private, no-store' };

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const token = checkoutTokenHash(request.headers.get('x-checkout-token'));
  const orderId = params.get('order');
  const reference = params.get('ref');
  if (!token || !orderId || orderId.length > 64 || (reference && !/^QM[A-Z0-9]{8,30}$/.test(reference))) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404, headers: noStore });
  }
  try {
    const result = await paymentStatusForCustomer({ orderId, tokenHash: token, reference });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status, headers: noStore });
    const { ok: _ok, ...body } = result;
    return NextResponse.json(body, { headers: noStore });
  } catch (error) {
    console.error('Could not load payment status:', error);
    return NextResponse.json({ error: 'Could not check the payment. Try again.' }, { status: 500, headers: noStore });
  }
}
