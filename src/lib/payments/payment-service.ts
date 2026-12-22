// PayHere card payment rules for Q MENU orders. Server-only.
//
// Golden rules
//  * Bill.PaymentStatus is the only answer to "is this order paid?".
//  * Only a PayHere notification with a valid signature can mark a bill PAID.
//    Reaching the return page, or anything the browser says, never does.
//  * The amount always comes from Bill.FinalAmount, never from the browser.
//  * Each PayHere checkout is a PaymentAttempt with its own unique Reference
//    (PayHere's order_id). Rows are locked (SELECT ... FOR UPDATE) so repeated
//    or simultaneous requests and notifications are applied at most once.
//  * A second successful payment for an already paid bill is never ignored:
//    it is recorded and flagged RefundRequired.
import { randomBytes } from 'node:crypto';
import { prisma } from '@/lib/db';
import type { Prisma } from '@/generated/prisma/client';
import type { PaymentAttemptStatus, PaymentStatus } from '@/generated/prisma/enums';
import { merchantById, merchantForRestaurant } from './merchant';
import {
  PAYHERE_CURRENCY, formatPayHereAmount, payHereNotificationSignature, payHereRequestHash, payHereSandbox,
  payHereSettings, signaturesMatch,
} from './payhere';
import { payHereNotificationSchema, type PayHereNotification } from './schemas';
import type { z } from 'zod';
import type { payHereCustomerSchema } from './schemas';

type Tx = Prisma.TransactionClient;
type Failure = { ok: false; status: number; error: string };
const fail = (status: number, error: string): Failure => ({ ok: false, status, error });

/** An unfinished attempt younger than this is reused instead of starting a new PayHere checkout. */
export const OPEN_ATTEMPT_REUSE_MS = 20 * 60_000;

// Simultaneous requests for one bill wait for each other's row locks, and the
// database is remote, so allow more than Prisma's 5 second default.
const TX = { maxWait: 15_000, timeout: 20_000 } as const;

export function newPaymentReference() {
  // 16 hex characters: 64 bits of randomness, uppercase, safe for PayHere's order_id.
  return `QM${randomBytes(8).toString('hex').toUpperCase()}`;
}

// ── Loading an order for its customer ───────────────────────────────────────

async function customerOrder(db: Tx | typeof prisma, orderId: string, tokenHash: string) {
  const order = await db.orderSession.findUnique({
    where: { CheckoutToken: tokenHash },
    select: {
      OrderSessionID: true,
      SessionStatus: true,
      Table: { select: { TableNumber: true, RestaurantID: true, Restaurant: {
        select: { Name: true, AddressNumber: true, AddressRoad: true, AddressCity: true },
      } } },
      Bill: { select: { BillID: true, FinalAmount: true, PaymentMethod: true, PaymentStatus: true } },
    },
  });
  return order && order.OrderSessionID === orderId ? order : null;
}

async function lockBill(tx: Tx, billId: string) {
  await tx.$queryRaw`SELECT "BillID" FROM "Bill" WHERE "BillID" = ${billId} FOR UPDATE`;
  return tx.bill.findUniqueOrThrow({
    where: { BillID: billId },
    select: { BillID: true, FinalAmount: true, PaymentMethod: true, PaymentStatus: true, OrderSessionID: true },
  });
}

const latestAttempt = (tx: Tx | typeof prisma, billId: string) =>
  tx.paymentAttempt.findFirst({
    where: { BillID: billId },
    orderBy: [{ CreatedAt: 'desc' }, { AttemptID: 'desc' }],
  });

// ── 1. Starting a PayHere checkout ──────────────────────────────────────────

/** PayHere needs a first and a last name; a one-word name is used for both. */
function splitName(name: string): [string, string] {
  const parts = name.trim().split(/\s+/);
  const first = parts[0].slice(0, 50);
  return [first, (parts.slice(1).join(' ') || first).slice(0, 50)];
}

/** Restaurant text forwarded to PayHere: no control characters or angle brackets, within PayHere's length. */
const payHereText = (value: string, max: number) => value.replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, max);


export type PayHereCustomer = z.infer<typeof payHereCustomerSchema>;

export type StartPaymentResult =
  | { ok: true; action: string; fields: Record<string, string>; reference: string; reused: boolean }
  | Failure;

export async function startPayHerePayment(input: {
  orderId: string;
  restaurantId: string;
  tokenHash: string;
  customer: PayHereCustomer;
  now?: Date;
}): Promise<StartPaymentResult> {
  const settings = payHereSettings();
  if (!settings) return fail(503, 'Online card payment is unavailable right now. Choose Pay at Table.');
  const now = input.now ?? new Date();

  return prisma.$transaction(async tx => {
    const order = await customerOrder(tx, input.orderId, input.tokenHash);
    if (!order || order.Table.RestaurantID !== input.restaurantId) return fail(404, 'Order not found.');
    if (!order.Bill || order.Bill.PaymentMethod !== 'PAYHERE') return fail(409, 'This order is not set up for card payment.');

    const merchant = await merchantForRestaurant(order.Table.RestaurantID);
    if (!merchant) return fail(503, 'Online card payment is unavailable right now. Choose Pay at Table.');

    // Lock the bill so two "Pay" clicks (or two tabs) cannot both start a checkout.
    const bill = await lockBill(tx, order.Bill.BillID);
    if (bill.PaymentMethod !== 'PAYHERE') return fail(409, 'This order is not set up for card payment.');
    if (bill.PaymentStatus === 'PAID') return fail(409, 'This order is already paid.');
    if (bill.PaymentStatus === 'REFUNDED') return fail(409, 'This order was refunded and cannot be paid again.');
    const session = await tx.orderSession.findUniqueOrThrow({
      where: { OrderSessionID: order.OrderSessionID }, select: { SessionStatus: true },
    });
    if (session.SessionStatus !== 'CHECKOUT_LOCKED') return fail(409, 'This order can no longer be paid online.');

    const amount = formatPayHereAmount(bill.FinalAmount);
    if (Number(amount) <= 0) return fail(409, 'This order has nothing to pay online.');

    const busy = await tx.paymentAttempt.findFirst({
      where: { BillID: bill.BillID, Status: { in: ['PENDING', 'PAID'] } }, select: { Status: true },
    });
    if (busy?.Status === 'PAID') return fail(409, 'This order is already paid.');
    if (busy) return fail(409, 'PayHere is still processing a payment for this order. Please wait a moment and check the order status.');

    // Reuse a recent unfinished attempt (same reference) rather than opening a second checkout.
    const open = await tx.paymentAttempt.findFirst({
      where: {
        BillID: bill.BillID, Status: 'INITIATED', MerchantID: merchant.merchantId,
        CreatedAt: { gt: new Date(now.getTime() - OPEN_ATTEMPT_REUSE_MS) },
      },
      orderBy: { CreatedAt: 'desc' },
    });
    let reference: string;
    let reused = false;
    if (open && formatPayHereAmount(open.Amount) === amount) {
      reference = open.Reference;
      reused = true;
    } else {
      await tx.paymentAttempt.updateMany({
        where: { BillID: bill.BillID, Status: 'INITIATED' }, data: { Status: 'SUPERSEDED' },
      });
      reference = newPaymentReference();
      await tx.paymentAttempt.create({
        data: {
          BillID: bill.BillID, RestaurantID: order.Table.RestaurantID, Provider: 'PAYHERE', Reference: reference,
          MerchantID: merchant.merchantId, Amount: amount, Currency: PAYHERE_CURRENCY, Status: 'INITIATED',
          CreatedAt: now,
        },
      });
    }
    if (bill.PaymentStatus !== 'PENDING') {
      await tx.bill.update({ where: { BillID: bill.BillID }, data: { PaymentStatus: 'PENDING' } });
    }

    const page = `${settings.returnBaseUrl}/${encodeURIComponent(order.Table.RestaurantID)}/payment/card`;
    const query = `order=${encodeURIComponent(order.OrderSessionID)}&ref=${reference}`;
    const c = input.customer;
    const [firstName, lastName] = splitName(c.name);
    const place = order.Table.Restaurant;
    const fields: Record<string, string> = {
      merchant_id: merchant.merchantId,
      return_url: `${page}/result?${query}`,
      cancel_url: `${page}/result?${query}&cancelled=1`,
      notify_url: settings.notifyUrl,
      order_id: reference,
      items: `Q MENU order - ${order.Table.Restaurant.Name} - Table ${order.Table.TableNumber}`.slice(0, 100),
      currency: PAYHERE_CURRENCY,
      amount,
      first_name: firstName,
      last_name: lastName,
      email: c.email,
      phone: c.phone,
      // A dine-in order: the billing address PayHere requires is the restaurant's.
      address: payHereText([place.AddressNumber, place.AddressRoad].map(p => p.trim()).filter(Boolean).join(', ') || place.Name, 100),
      city: payHereText(place.AddressCity, 50) || 'Colombo',
      country: 'Sri Lanka',
      custom_1: order.OrderSessionID,
      hash: payHereRequestHash(merchant, reference, amount, PAYHERE_CURRENCY),
    };
    return { ok: true as const, action: settings.checkoutUrl, fields, reference, reused };
  }, TX);
}

// ── 2. Applying a PayHere notification ──────────────────────────────────────

export type NotificationOutcome =
  | 'APPLIED_PAID' | 'APPLIED_PENDING' | 'APPLIED_FAILED' | 'APPLIED_CANCELLED' | 'APPLIED_CHARGEBACK'
  | 'DUPLICATE' | 'IGNORED_STALE' | 'DUPLICATE_PAYMENT_REFUND_REQUIRED' | 'ORDER_CLOSED_REFUND_REQUIRED'
  | 'UNKNOWN_REFERENCE' | 'REJECTED_MERCHANT' | 'REJECTED_AMOUNT' | 'REJECTED_CURRENCY' | 'PAYMENT_ID_CONFLICT';

export type NotificationResult =
  | { httpStatus: number; outcome: NotificationOutcome | 'INVALID_FIELDS' | 'INVALID_SIGNATURE' | 'UNKNOWN_MERCHANT' };

const statusFor: Record<'-1' | '-2', PaymentAttemptStatus> = { '-1': 'CANCELLED', '-2': 'FAILED' };

function cardLast4(cardNo: string | undefined) {
  const digits = cardNo?.replace(/\D/g, '') ?? '';
  return digits.length >= 4 ? digits.slice(-4) : null;
}

async function logNotification(db: Tx | typeof prisma, data: PayHereNotification, attemptId: string | null, outcome: NotificationOutcome) {
  await db.paymentNotification.create({
    data: {
      AttemptID: attemptId, Provider: 'PAYHERE', Reference: data.order_id, ProviderPaymentID: data.payment_id || null,
      MerchantID: data.merchant_id, StatusCode: Number(data.status_code), Amount: data.payhere_amount,
      Currency: data.payhere_currency, Outcome: outcome,
    },
  });
}

export async function applyPayHereNotification(raw: Record<string, unknown>): Promise<NotificationResult> {
  const parsed = payHereNotificationSchema.safeParse(raw);
  if (!parsed.success) return { httpStatus: 400, outcome: 'INVALID_FIELDS' };
  const data = parsed.data;

  const known = await prisma.paymentAttempt.findUnique({
    where: { Reference: data.order_id },
    select: { AttemptID: true, MerchantID: true, Amount: true, Currency: true },
  });
  // Verify with the secret of the merchant that signed this attempt (or the
  // merchant named in the notification when the reference is unknown).
  const merchant = await merchantById(known?.MerchantID ?? data.merchant_id);
  if (!merchant) return { httpStatus: 400, outcome: 'UNKNOWN_MERCHANT' };
  if (!signaturesMatch(payHereNotificationSignature(merchant, data), data.md5sig)) {
    return { httpStatus: 401, outcome: 'INVALID_SIGNATURE' };
  }

  // From here on the notification is genuinely from PayHere: always log it.
  if (!known) {
    await logNotification(prisma, data, null, 'UNKNOWN_REFERENCE');
    return { httpStatus: 200, outcome: 'UNKNOWN_REFERENCE' };
  }
  const rejection: NotificationOutcome | null =
    data.merchant_id !== known.MerchantID ? 'REJECTED_MERCHANT'
    : data.payhere_currency !== known.Currency.trim() ? 'REJECTED_CURRENCY'
    : data.payhere_amount !== formatPayHereAmount(known.Amount) ? 'REJECTED_AMOUNT'
    : null;
  if (rejection) {
    await logNotification(prisma, data, known.AttemptID, rejection);
    console.warn(`PayHere notification rejected (${rejection}) for reference ${data.order_id}.`);
    return { httpStatus: 400, outcome: rejection };
  }

  try {
    const outcome = await prisma.$transaction(tx => applyVerified(tx, known.AttemptID, data), TX);
    return { httpStatus: 200, outcome };
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && error.code === 'P2002') {
      // The same PayHere payment_id is already attached to another attempt.
      await logNotification(prisma, data, known.AttemptID, 'PAYMENT_ID_CONFLICT');
      console.error(`PayHere payment_id conflict for reference ${data.order_id}.`);
      return { httpStatus: 200, outcome: 'PAYMENT_ID_CONFLICT' };
    }
    throw error;
  }
}

async function applyVerified(tx: Tx, attemptId: string, data: PayHereNotification): Promise<NotificationOutcome> {
  // Lock the attempt, then its bill: simultaneous notifications queue up here.
  await tx.$queryRaw`SELECT "AttemptID" FROM "PaymentAttempt" WHERE "AttemptID" = ${attemptId} FOR UPDATE`;
  const attempt = await tx.paymentAttempt.findUniqueOrThrow({ where: { AttemptID: attemptId } });
  const bill = await lockBill(tx, attempt.BillID);
  const session = await tx.orderSession.findUniqueOrThrow({
    where: { OrderSessionID: bill.OrderSessionID }, select: { SessionStatus: true },
  });
  const now = new Date();
  const code = Number(data.status_code);
  const details = {
    StatusCode: code,
    StatusMessage: data.status_message || null,
    NotifiedAt: now,
    ...(data.method ? { ProviderMethod: data.method } : {}),
  };
  let outcome: NotificationOutcome;

  switch (data.status_code) {
    case '2': {
      if (attempt.Status === 'PAID' || attempt.Status === 'CHARGEDBACK') {
        if (!attempt.ProviderPaymentID || !data.payment_id || attempt.ProviderPaymentID === data.payment_id) {
          outcome = 'DUPLICATE';
        } else {
          // The customer paid twice using the same reference.
          await tx.paymentAttempt.update({ where: { AttemptID: attempt.AttemptID }, data: { RefundRequired: true } });
          outcome = 'DUPLICATE_PAYMENT_REFUND_REQUIRED';
        }
        break;
      }
      const billAlreadyPaid = bill.PaymentStatus === 'PAID';
      const orderClosed = session.SessionStatus === 'CANCELLED' || bill.PaymentStatus === 'REFUNDED';
      await tx.paymentAttempt.update({
        where: { AttemptID: attempt.AttemptID },
        data: {
          ...details, Status: 'PAID', PaidAt: now, ProviderPaymentID: data.payment_id || null,
          CardLast4: cardLast4(data.card_no), RefundRequired: billAlreadyPaid || orderClosed,
        },
      });
      if (billAlreadyPaid) { outcome = 'DUPLICATE_PAYMENT_REFUND_REQUIRED'; break; }
      if (orderClosed) { outcome = 'ORDER_CLOSED_REFUND_REQUIRED'; break; }
      // Money received: the bill is paid by card, even if the customer had
      // switched to "Pay at table" after an earlier failure.
      await tx.bill.update({
        where: { BillID: bill.BillID }, data: { PaymentStatus: 'PAID', PaymentMethod: 'PAYHERE', PaidAt: now },
      });
      if (session.SessionStatus === 'CHECKOUT_LOCKED') {
        // Existing lifecycle: a paid card order is released to the kitchen.
        await tx.orderSession.update({ where: { OrderSessionID: bill.OrderSessionID }, data: { SessionStatus: 'ACTIVE' } });
      }
      await tx.paymentAttempt.updateMany({
        where: { BillID: bill.BillID, Status: 'INITIATED', AttemptID: { not: attempt.AttemptID } },
        data: { Status: 'SUPERSEDED' },
      });
      outcome = 'APPLIED_PAID';
      break;
    }
    case '0': {
      if (attempt.Status === 'INITIATED') {
        await tx.paymentAttempt.update({ where: { AttemptID: attempt.AttemptID }, data: { ...details, Status: 'PENDING' } });
        outcome = 'APPLIED_PENDING';
      } else {
        outcome = attempt.Status === 'PENDING' ? 'DUPLICATE' : 'IGNORED_STALE';
      }
      break;
    }
    case '-1':
    case '-2': {
      const target = statusFor[data.status_code];
      if (attempt.Status === target) { outcome = 'DUPLICATE'; break; }
      // A failure can never undo a verified success.
      if (!['INITIATED', 'PENDING', 'CANCELLED', 'SUPERSEDED'].includes(attempt.Status)) { outcome = 'IGNORED_STALE'; break; }
      await tx.paymentAttempt.update({ where: { AttemptID: attempt.AttemptID }, data: { ...details, Status: target } });
      const latest = await latestAttempt(tx, bill.BillID);
      if (
        latest?.AttemptID === attempt.AttemptID && bill.PaymentMethod === 'PAYHERE' &&
        (['PENDING', 'FAILED', 'CANCELLED'] as PaymentStatus[]).includes(bill.PaymentStatus)
      ) {
        await tx.bill.update({ where: { BillID: bill.BillID }, data: { PaymentStatus: target === 'FAILED' ? 'FAILED' : 'CANCELLED' } });
      }
      outcome = target === 'FAILED' ? 'APPLIED_FAILED' : 'APPLIED_CANCELLED';
      break;
    }
    case '-3': {
      if (attempt.Status === 'CHARGEDBACK') { outcome = 'DUPLICATE'; break; }
      if (attempt.Status !== 'PAID') { outcome = 'IGNORED_STALE'; break; }
      await tx.paymentAttempt.update({ where: { AttemptID: attempt.AttemptID }, data: { ...details, Status: 'CHARGEDBACK' } });
      if (bill.PaymentStatus === 'PAID' && bill.PaymentMethod === 'PAYHERE' && !attempt.RefundRequired) {
        await tx.bill.update({ where: { BillID: bill.BillID }, data: { PaymentStatus: 'REFUNDED' } });
      }
      outcome = 'APPLIED_CHARGEBACK';
      break;
    }
  }
  await logNotification(tx, data, attempt.AttemptID, outcome);
  return outcome;
}

// ── 3. Customer used PayHere's cancel link ──────────────────────────────────
// Unverified, so it can only ever move an unfinished attempt to CANCELLED.
// A verified PayHere success that arrives later still wins.

export async function cancelPayHereAttempt(input: { orderId: string; tokenHash: string; reference: string }) {
  return prisma.$transaction(async tx => {
    const order = await customerOrder(tx, input.orderId, input.tokenHash);
    if (!order?.Bill) return fail(404, 'Order not found.');
    const bill = await lockBill(tx, order.Bill.BillID);
    const attempt = await tx.paymentAttempt.findFirst({ where: { BillID: bill.BillID, Reference: input.reference } });
    if (!attempt) return fail(404, 'Payment not found.');
    if (attempt.Status === 'INITIATED') {
      await tx.paymentAttempt.update({
        where: { AttemptID: attempt.AttemptID },
        data: { Status: 'CANCELLED', StatusMessage: 'Customer returned from PayHere using the cancel link.' },
      });
      const latest = await latestAttempt(tx, bill.BillID);
      if (latest?.AttemptID === attempt.AttemptID && bill.PaymentMethod === 'PAYHERE' && bill.PaymentStatus === 'PENDING') {
        await tx.bill.update({ where: { BillID: bill.BillID }, data: { PaymentStatus: 'CANCELLED' } });
      }
    }
    return { ok: true as const };
  }, TX);
}

// ── 4. "Pay at table instead" after a failed or cancelled card payment ─────
// Turns the bill into a normal Pay at Table (cash) bill. The bill stays
// unpaid; the order then follows the existing Pay at Table workflow, where
// orders go to the kitchen and staff mark the bill paid when the customer pays.

export async function switchToPayAtTable(input: { orderId: string; restaurantId: string; tokenHash: string }) {
  return prisma.$transaction(async tx => {
    const order = await customerOrder(tx, input.orderId, input.tokenHash);
    if (!order?.Bill || order.Table.RestaurantID !== input.restaurantId) return fail(404, 'Order not found.');
    const bill = await lockBill(tx, order.Bill.BillID);
    if (bill.PaymentMethod === 'CASH') return { ok: true as const };
    const session = await tx.orderSession.findUniqueOrThrow({
      where: { OrderSessionID: order.OrderSessionID }, select: { SessionStatus: true },
    });
    if (bill.PaymentMethod !== 'PAYHERE' || session.SessionStatus !== 'CHECKOUT_LOCKED') {
      return fail(409, 'This order can no longer be changed to Pay at Table.');
    }
    if (bill.PaymentStatus !== 'FAILED' && bill.PaymentStatus !== 'CANCELLED') {
      return fail(409, 'Pay at Table is available only after a card payment fails or is cancelled.');
    }
    const busy = await tx.paymentAttempt.count({ where: { BillID: bill.BillID, Status: { in: ['PENDING', 'PAID'] } } });
    if (busy) return fail(409, 'PayHere is still processing a payment for this order. Please check the order status.');
    await tx.paymentAttempt.updateMany({ where: { BillID: bill.BillID, Status: 'INITIATED' }, data: { Status: 'SUPERSEDED' } });
    await tx.bill.update({ where: { BillID: bill.BillID }, data: { PaymentMethod: 'CASH', PaymentStatus: 'PENDING' } });
    await tx.orderSession.update({ where: { OrderSessionID: order.OrderSessionID }, data: { SessionStatus: 'ACTIVE' } });
    return { ok: true as const };
  }, TX);
}

// ── 5. What the customer sees ───────────────────────────────────────────────

export type PaymentView =
  | 'PAID'          // verified by PayHere
  | 'PROCESSING'    // checkout started or PayHere reported pending; no verified result yet
  | 'FAILED'
  | 'CANCELLED'
  | 'NOT_STARTED'
  | 'PAY_AT_TABLE'  // switched to (or chosen as) Pay at Table
  | 'REFUNDED';

export async function paymentStatusForCustomer(input: { orderId: string; tokenHash: string; reference?: string | null }) {
  const order = await customerOrder(prisma, input.orderId, input.tokenHash);
  if (!order?.Bill) return fail(404, 'Order not found.');
  const bill = order.Bill;
  const attempt = input.reference
    ? await prisma.paymentAttempt.findFirst({ where: { BillID: bill.BillID, Reference: input.reference } })
    : await latestAttempt(prisma, bill.BillID);
  const pendingAtPayHere = await prisma.paymentAttempt.count({ where: { BillID: bill.BillID, Status: 'PENDING' } });

  let view: PaymentView;
  if (bill.PaymentStatus === 'PAID') view = 'PAID';
  else if (bill.PaymentStatus === 'REFUNDED') view = 'REFUNDED';
  else if (bill.PaymentMethod !== 'PAYHERE') view = 'PAY_AT_TABLE';
  else if (pendingAtPayHere || attempt?.Status === 'INITIATED' || attempt?.Status === 'PENDING') view = 'PROCESSING';
  else if (bill.PaymentStatus === 'FAILED' || attempt?.Status === 'FAILED') view = 'FAILED';
  else if (bill.PaymentStatus === 'CANCELLED' || attempt?.Status === 'CANCELLED') view = 'CANCELLED';
  else view = 'NOT_STARTED';

  const locked = order.SessionStatus === 'CHECKOUT_LOCKED' && bill.PaymentMethod === 'PAYHERE';
  return {
    ok: true as const,
    orderId: order.OrderSessionID,
    restaurantId: order.Table.RestaurantID,
    restaurantName: order.Table.Restaurant.Name,
    table: order.Table.TableNumber,
    amount: formatPayHereAmount(bill.FinalAmount),
    currency: PAYHERE_CURRENCY,
    testMode: payHereSandbox(),
    method: bill.PaymentMethod,
    view,
    message: view === 'FAILED' ? attempt?.StatusMessage ?? null : null,
    canPay: locked && !pendingAtPayHere && !['PAID', 'REFUNDED'].includes(bill.PaymentStatus),
    canPayAtTable: locked && !pendingAtPayHere && (bill.PaymentStatus === 'FAILED' || bill.PaymentStatus === 'CANCELLED'),
  };
}
