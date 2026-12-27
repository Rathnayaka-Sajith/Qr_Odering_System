import { createHash, timingSafeEqual } from 'node:crypto';
import { prisma } from '@/lib/db';
import { payHereConfig } from '@/lib/customer-order-access';

export async function POST(request: Request) {
  const config = payHereConfig();
  if (!config) return new Response(null, { status: 503 });
  const data = await request.formData().catch(() => null);
  const fields = ['merchant_id', 'order_id', 'payhere_amount', 'payhere_currency', 'status_code', 'md5sig'] as const;
  const [merchant, id, amount, currency, status, signature] = fields.map(field => data?.get(field));
  if (merchant !== config.merchantId || typeof id !== 'string' || !id || id.length > 64 ||
      typeof amount !== 'string' || !/^\d{1,8}\.\d{2}$/.test(amount) || currency !== 'LKR' ||
      typeof status !== 'string' || !['2', '0', '-1', '-2', '-3'].includes(status) ||
      typeof signature !== 'string' || !/^[a-f0-9]{32}$/i.test(signature)) {
    return new Response(null, { status: 400 });
  }
  const secret = createHash('md5').update(config.merchantSecret).digest('hex').toUpperCase();
  const expected = createHash('md5').update(merchant + id + amount + currency + status + secret).digest();
  if (!timingSafeEqual(expected, Buffer.from(signature, 'hex'))) return new Response(null, { status: 401 });

  try {
    const bill = await prisma.bill.findUnique({
      where: { OrderSessionID: id },
      select: { FinalAmount: true, PaymentMethod: true },
    });
    if (!bill || bill.PaymentMethod !== 'PAYHERE' || bill.FinalAmount.toFixed(2) !== amount) {
      return new Response(null, { status: 400 });
    }
    if (status === '2') {
      await prisma.$transaction(async tx => {
        const update = await tx.bill.updateMany({
          where: {
            OrderSessionID: id, PaymentMethod: 'PAYHERE', PaymentStatus: { in: ['PENDING', 'FAILED', 'CANCELLED'] },
            OrderSession: { SessionStatus: 'CHECKOUT_LOCKED' },
          },
          data: { PaymentStatus: 'PAID' },
        });
        if (update.count) await tx.orderSession.update({
          where: { OrderSessionID: id }, data: { SessionStatus: 'ACTIVE' },
        });
      });
    } else if (status === '-1' || status === '-2') {
      await prisma.bill.updateMany({
        where: { OrderSessionID: id, PaymentMethod: 'PAYHERE', PaymentStatus: 'PENDING' },
        data: { PaymentStatus: status === '-1' ? 'CANCELLED' : 'FAILED' },
      });
    } else if (status === '-3') {
      await prisma.bill.updateMany({
        where: { OrderSessionID: id, PaymentMethod: 'PAYHERE', PaymentStatus: 'PAID' },
        data: { PaymentStatus: 'REFUNDED' },
      });
    }
    return new Response(null, { status: 200 });
  } catch (error) {
    console.error('Could not record PayHere notification:', error);
    return new Response(null, { status: 500 });
  }
}
