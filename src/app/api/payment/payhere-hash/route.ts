import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { checkoutTokenHash, payHereConfig } from '@/lib/customer-order-access';

export async function POST(request: Request) {
  const config = payHereConfig();
  if (!config) return NextResponse.json({ error: 'Online card payment is unavailable.' }, { status: 503 });
  const { orderId } = await request.json().catch(() => ({})) ?? {};
  const token = checkoutTokenHash(request.headers.get('x-checkout-token'));
  if (!token || typeof orderId !== 'string') return NextResponse.json({ error: 'Order not found.' }, { status: 404 });

  try {
    const bill = await prisma.bill.findFirst({
      where: {
        OrderSessionID: orderId, PaymentMethod: 'PAYHERE', PaymentStatus: { in: ['PENDING', 'FAILED', 'CANCELLED'] },
        OrderSession: { CheckoutToken: token, SessionStatus: 'CHECKOUT_LOCKED' },
      },
      select: { FinalAmount: true },
    });
    if (!bill) return NextResponse.json({ error: 'This order is unavailable for online payment.' }, { status: 409 });
    const amount = bill.FinalAmount.toFixed(2);
    const secret = createHash('md5').update(config.merchantSecret).digest('hex').toUpperCase();
    const hash = createHash('md5').update(config.merchantId + orderId + amount + 'LKR' + secret).digest('hex').toUpperCase();
    return NextResponse.json({
      merchant_id: config.merchantId, order_id: orderId, amount, currency: 'LKR',
      notify_url: config.notifyUrl, sandbox: config.sandbox, hash,
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Could not initialize PayHere payment:', error);
    return NextResponse.json({ error: 'Could not start online payment. Try again.' }, { status: 500 });
  }
}
