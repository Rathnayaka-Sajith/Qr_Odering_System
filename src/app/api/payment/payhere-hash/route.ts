// Starts a PayHere card payment for a customer's order.
// Body: { orderId, restaurantId, customer: { firstName, lastName, email, phone, address, city } }
// Header: x-checkout-token (the secret token from checkout, proves the order is theirs)
// Returns the PayHere Sandbox/Live checkout address and the signed form fields.
// The amount is always taken from the database; any amount sent here is ignored.
import { NextResponse } from 'next/server';
import { checkoutTokenHash } from '@/lib/customer-order-access';
import { startPaymentSchema } from '@/lib/payments/schemas';
import { startPayHerePayment } from '@/lib/payments/payment-service';

const noStore = { 'Cache-Control': 'private, no-store' };

export async function POST(request: Request) {
  const token = checkoutTokenHash(request.headers.get('x-checkout-token'));
  const parsed = startPaymentSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(parsed.error.issues
      .filter(issue => issue.path[0] === 'customer' && issue.path[1])
      .map(issue => [String(issue.path[1]), issue.message]));
    return NextResponse.json(
      { error: Object.keys(fieldErrors).length ? 'Check your billing details.' : 'Order not found.', fieldErrors },
      { status: Object.keys(fieldErrors).length ? 400 : 404, headers: noStore },
    );
  }
  if (!token) return NextResponse.json({ error: 'Order not found.' }, { status: 404, headers: noStore });

  try {
    const result = await startPayHerePayment({ ...parsed.data, tokenHash: token });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status, headers: noStore });
    return NextResponse.json({ action: result.action, fields: result.fields, reference: result.reference }, { headers: noStore });
  } catch (error) {
    console.error('Could not start PayHere payment:', error);
    return NextResponse.json({ error: 'Could not start online payment. Try again.' }, { status: 500, headers: noStore });
  }
}
