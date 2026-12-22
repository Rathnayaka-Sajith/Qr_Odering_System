import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { prisma } from '@/lib/db';
import { POST as createOrderRoute } from '@/app/api/orders/route';
import { POST as startRoute } from '@/app/api/payment/payhere-hash/route';
import { POST as notifyRoute } from '@/app/api/payment/payhere-notify/route';
import { GET as statusRoute } from '@/app/api/payment/payhere-status/route';
import { POST as cancelRoute } from '@/app/api/payment/payhere-cancel/route';
import { POST as payAtTableRoute } from '@/app/api/payment/pay-at-table/route';

// Every row a run creates carries this prefix, so cleanup deletes only test data.
export const runId = `p${randomBytes(4).toString('hex')}`;
let counter = 0;
export const unique = (label: string) => `${runId}_${label}_${++counter}`;
/** A PayHere payment ID unique to this run: the same key gives the same ID, so tests
 *  can still send a repeat, but a run never collides with rows an interrupted run left. */
const payIdPrefix = String(randomBytes(4).readUInt32BE(0) % 100_000_000).padStart(8, '0');
export const payId = (key: string) => `9${payIdPrefix}${key}`;
/** A PayHere order_id that matches no payment attempt, unique to this run for the same reason. */
export const unknownReference = () => `QMUNKNOWN${runId}`;

export const MERCHANT_ID = () => process.env.PAYHERE_MERCHANT_ID!;
const SECRET = () => process.env.PAYHERE_MERCHANT_SECRET!;

const md5Upper = (value: string) => createHash('md5').update(value).digest('hex').toUpperCase();

/** Written independently from the app code, straight from PayHere's documentation. */
export const expectedRequestHash = (orderId: string, amount: string, currency = 'LKR', merchantId = MERCHANT_ID(), secret = SECRET()) =>
  md5Upper(merchantId + orderId + amount + currency + md5Upper(secret));

export const CUSTOMER = {
  firstName: 'Nimal', lastName: 'Perera', email: 'nimal.perera@example.com', phone: '0771234567',
  address: '12 Galle Road', city: 'Colombo',
};

async function json(response: Response | Promise<Response>) {
  const res = await response;
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

const jsonRequest = (url: string, method: string, body: unknown, token?: string) =>
  new Request(`http://localhost${url}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { 'x-checkout-token': token } : {}) },
    body: method === 'GET' ? undefined : JSON.stringify(body),
  });

export type TestOrder = { orderId: string; token: string; restaurantId: string; amount: string };

export const api = {
  start: (order: TestOrder, extra: Record<string, unknown> = {}, token = order.token) =>
    json(startRoute(jsonRequest('/api/payment/payhere-hash', 'POST',
      { orderId: order.orderId, restaurantId: order.restaurantId, customer: CUSTOMER, ...extra }, token))),
  status: (order: TestOrder, reference?: string) =>
    json(statusRoute(jsonRequest(
      `/api/payment/payhere-status?order=${encodeURIComponent(order.orderId)}${reference ? `&ref=${reference}` : ''}`,
      'GET', null, order.token))),
  cancel: (order: TestOrder, reference: string) =>
    json(cancelRoute(jsonRequest('/api/payment/payhere-cancel', 'POST', { orderId: order.orderId, reference }, order.token))),
  payAtTable: (order: TestOrder) =>
    json(payAtTableRoute(jsonRequest('/api/payment/pay-at-table', 'POST',
      { orderId: order.orderId, restaurantId: order.restaurantId }, order.token))),
  /** Sends a PayHere-style notification. Signed correctly unless overridden. */
  notify: async (fields: Record<string, string>, options: { sign?: boolean; secret?: string } = {}) => {
    const body = { ...fields };
    if (options.sign !== false && !body.md5sig) {
      body.md5sig = md5Upper(
        body.merchant_id + body.order_id + body.payhere_amount + body.payhere_currency + body.status_code +
        md5Upper(options.secret ?? SECRET()),
      );
    }
    const res = await notifyRoute(new Request('http://localhost/api/payment/payhere-notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(body).toString(),
    }));
    return res.status;
  },
};

export function notification(reference: string, statusCode: string, overrides: Record<string, string> = {}) {
  return {
    merchant_id: MERCHANT_ID(),
    order_id: reference,
    payment_id: overrides.payment_id ?? `32${randomBytes(5).readUIntBE(0, 5)}`,
    payhere_amount: '3000.00',
    payhere_currency: 'LKR',
    status_code: statusCode,
    status_message: statusCode === '2' ? 'Successfully completed the payment.' : statusCode === '-2' ? 'Insufficient funds' : 'Payment cancelled',
    method: 'VISA',
    card_holder_name: 'Nimal Perera',
    card_no: '************1292',
    card_expiry: '1228',
    ...overrides,
  };
}

// ── Fixtures ────────────────────────────────────────────────────────────────

export async function createRestaurantWithTable() {
  const superAdminId = `${runId}-sa`;
  await prisma.superAdmin.upsert({
    where: { SuperAdminID: superAdminId },
    update: {},
    create: { SuperAdminID: superAdminId, Name: 'Test Operator', Email: `${superAdminId}@test.invalid`, PasswordHash: 'x' },
  });
  const restaurant = await prisma.restaurant.create({ data: {
    RestaurantID: unique('rest'), SuperAdminID: superAdminId, Name: 'Test Bistro',
    AddressNumber: '1', AddressRoad: 'Test Road', AddressCity: 'Colombo',
  } });
  const qr = unique('qr');
  await prisma.restaurantTable.create({ data: {
    TableID: unique('table'), RestaurantID: restaurant.RestaurantID, TableNumber: 7,
    QRCodeString: `https://qmenu.lk/${restaurant.RestaurantID}/menu?table=7&t=${qr}`,
  } });
  const item = await prisma.menuItem.create({ data: {
    ItemID: unique('item'), RestaurantID: restaurant.RestaurantID, Name: 'Chicken Kottu', Price: '1500.00',
  } });
  return { restaurantId: restaurant.RestaurantID, qr, itemId: item.ItemID };
}

/** Places an order through the real checkout API (POST /api/orders): 2 x 1500.00 = 3000.00. */
export async function placeOrder(method: 'PAYHERE' | 'CASH' = 'PAYHERE', place?: Awaited<ReturnType<typeof createRestaurantWithTable>>): Promise<TestOrder> {
  const fixture = place ?? await createRestaurantWithTable();
  const token = randomUUID();
  // The existing checkout route uses Prisma's default 5-second transaction limit, which a slow
  // remote test database can exceed. A 500 creates nothing, so retry it (setup only, not under test).
  let res: Awaited<ReturnType<typeof json>> = { status: 0, body: null };
  for (let attempt = 1; attempt <= 3; attempt++) {
    res = await json(createOrderRoute(jsonRequest('/api/orders', 'POST', {
      restaurantId: fixture.restaurantId, table: 7, qr: fixture.qr, method, expectedAmount: '3000.00',
      items: [{ id: fixture.itemId, quantity: 2 }], guestToken: unique('guest-token'), guestName: 'Nimal',
    }, token)));
    if (res.status !== 500) break;
  }
  if (res.status !== 201) throw new Error(`Order creation failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { orderId: res.body.id, token, restaurantId: fixture.restaurantId, amount: res.body.bill.amount };
}

export async function orderState(orderId: string) {
  const session = await prisma.orderSession.findUniqueOrThrow({
    where: { OrderSessionID: orderId },
    select: {
      SessionStatus: true,
      Bill: {
        select: {
          BillID: true, PaymentMethod: true, PaymentStatus: true, PaidAt: true,
          PaymentAttempts: { orderBy: { CreatedAt: 'asc' } },
        },
      },
    },
  });
  const notifications = await prisma.paymentNotification.findMany({
    where: { Attempt: { BillID: session.Bill!.BillID } }, orderBy: { ReceivedAt: 'asc' },
  });
  return { session: session.SessionStatus, bill: session.Bill!, attempts: session.Bill!.PaymentAttempts, notifications };
}

/**
 * Invariants that must hold after every scenario:
 *  - a bill is PAID only if a verified PayHere attempt is PAID (or staff marked a cash bill paid)
 *  - a paid card bill has PaidAt and its order is no longer locked
 *  - a locked order is never paid
 *  - at most one attempt per bill has applied payment (others are flagged for refund)
 */
export async function expectConsistent(orderId: string) {
  const { session, bill, attempts } = await orderState(orderId);
  const paidAttempts = attempts.filter(a => a.Status === 'PAID' || a.Status === 'CHARGEDBACK');
  const problems: string[] = [];
  if (bill.PaymentStatus === 'PAID' && bill.PaymentMethod === 'PAYHERE') {
    if (!paidAttempts.length) problems.push('card bill PAID without a PAID attempt');
    if (!bill.PaidAt) problems.push('paid bill has no PaidAt');
    if (session === 'CHECKOUT_LOCKED') problems.push('paid order still locked');
    if (paidAttempts.filter(a => !a.RefundRequired).length !== 1) problems.push('paid card bill must have exactly one non-refund paid attempt');
  }
  if (session === 'CHECKOUT_LOCKED' && bill.PaymentStatus === 'PAID') problems.push('locked order is paid');
  if (bill.PaymentStatus !== 'PAID' && bill.PaymentStatus !== 'REFUNDED' && paidAttempts.some(a => !a.RefundRequired)) {
    problems.push('a PAID attempt was not applied to the bill');
  }
  if (attempts.filter(a => a.Status === 'INITIATED').length > 1) problems.push('more than one open attempt');
  return problems;
}

export async function cleanup() {
  const restaurants = await prisma.restaurant.findMany({ where: { RestaurantID: { startsWith: runId } }, select: { RestaurantID: true } });
  const ids = restaurants.map(r => r.RestaurantID);
  if (!ids.length) return;
  const sessions = await prisma.orderSession.findMany({ where: { Table: { RestaurantID: { in: ids } } }, select: { OrderSessionID: true, CustomerID: true } });
  const sessionIds = sessions.map(s => s.OrderSessionID);
  await prisma.paymentNotification.deleteMany({ where: { OR: [{ Attempt: { RestaurantID: { in: ids } } }, { Reference: unknownReference() }] } });
  await prisma.paymentAttempt.deleteMany({ where: { RestaurantID: { in: ids } } });
  await prisma.bill.deleteMany({ where: { OrderSessionID: { in: sessionIds } } });
  await prisma.orderSession.deleteMany({ where: { OrderSessionID: { in: sessionIds } } });
  await prisma.customer.deleteMany({ where: { CustomerID: { in: sessions.map(s => s.CustomerID) } } });
  await prisma.restaurant.deleteMany({ where: { RestaurantID: { in: ids } } });
  await prisma.superAdmin.deleteMany({ where: { SuperAdminID: `${runId}-sa` } });
}
