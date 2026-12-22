// PayHere card payment tests. They run against the separate TEST database
// (TEST_DATABASE_URL), call the real route handlers, and use a test-only
// merchant secret. No request ever reaches PayHere.
import { afterAll, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/db';
import {
  CUSTOMER, MERCHANT_ID, api, cleanup, payId, createRestaurantWithTable, expectConsistent, expectedRequestHash, notification,
  orderState, placeOrder, unknownReference,
} from './helpers';

afterAll(async () => {
  await cleanup();
});

async function startedOrder() {
  const order = await placeOrder();
  const start = await api.start(order);
  expect(start.status).toBe(200);
  return { order, reference: start.body.reference as string, fields: start.body.fields as Record<string, string> };
}

describe('starting a PayHere payment', () => {
  it('1. returns a correctly signed Sandbox checkout request built from server data', async () => {
    const order = await placeOrder();
    const before = await orderState(order.orderId);
    expect(before.session).toBe('CHECKOUT_LOCKED');
    expect(before.bill.PaymentStatus).toBe('PENDING');

    const res = await api.start(order);
    expect(res.status).toBe(200);
    const { action, fields, reference } = res.body;
    expect(action).toBe('https://sandbox.payhere.lk/pay/checkout');
    expect(reference).toMatch(/^QM[0-9A-F]{16}$/);
    expect(fields).toMatchObject({
      merchant_id: MERCHANT_ID(), order_id: reference, amount: '3000.00', currency: 'LKR',
      // Name split for PayHere; the billing address is the restaurant's own (a dine-in order).
      first_name: 'Nimal', last_name: 'Perera', email: CUSTOMER.email, phone: CUSTOMER.phone,
      address: '1, Test Road', city: 'Colombo', country: 'Sri Lanka',
      notify_url: 'https://qmenu-tests.example/api/payment/payhere-notify',
      custom_1: order.orderId,
    });
    expect(fields.return_url).toBe(
      `https://qmenu-tests.example/${order.restaurantId}/payment/card/result?order=${order.orderId}&ref=${reference}`);
    expect(fields.cancel_url).toBe(`${fields.return_url}&cancelled=1`);
    expect(fields.hash).toBe(expectedRequestHash(reference, '3000.00'));
    // The merchant secret never leaves the server.
    expect(JSON.stringify(res.body)).not.toContain(process.env.PAYHERE_MERCHANT_SECRET);

    const after = await orderState(order.orderId);
    expect(after.attempts).toHaveLength(1);
    expect(after.attempts[0]).toMatchObject({
      Reference: reference, Status: 'INITIATED', MerchantID: MERCHANT_ID(), Currency: 'LKR', RestaurantID: order.restaurantId,
    });
    expect(after.attempts[0].Amount.toFixed(2)).toBe('3000.00');
    expect(after.bill.PaymentStatus).toBe('PENDING');
    expect(await expectConsistent(order.orderId)).toEqual([]);
  });

  it('2. refuses an unknown order or a request without the checkout token', async () => {
    const order = await placeOrder();
    expect((await api.start({ ...order, orderId: 'no-such-order' })).status).toBe(404);
    expect((await api.start(order, {}, '')).status).toBe(404);
    expect((await api.start(order, {}, 'not-a-uuid')).status).toBe(404);
    expect((await orderState(order.orderId)).attempts).toHaveLength(0);
  });

  it('3. ignores an amount sent by the browser and charges the database amount', async () => {
    const order = await placeOrder();
    const res = await api.start(order, { amount: '1.00', fields: { amount: '1.00' } });
    expect(res.status).toBe(200);
    expect(res.body.fields.amount).toBe('3000.00');
    expect(res.body.fields.hash).toBe(expectedRequestHash(res.body.reference, '3000.00'));
  });

  it('4. refuses another customer\'s order and the wrong restaurant', async () => {
    const mine = await placeOrder();
    const someoneElse = await placeOrder();
    // My token, their order ID.
    expect((await api.start({ ...mine, orderId: someoneElse.orderId })).status).toBe(404);
    // Right token and order, but a different restaurant in the URL.
    const other = await createRestaurantWithTable();
    expect((await api.start({ ...mine, restaurantId: other.restaurantId })).status).toBe(404);
    expect((await orderState(someoneElse.orderId)).attempts).toHaveLength(0);
  });

  it('validates billing details with clear field errors', async () => {
    const order = await placeOrder();
    const res = await api.start(order, { customer: { ...CUSTOMER, email: 'not-an-email', phone: '12' } });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.fieldErrors).sort()).toEqual(['email', 'phone']);
  });

  it('asks only for name, email and phone, and gives PayHere a last name for a one-word name', async () => {
    const order = await placeOrder();
    const missing = await api.start(order, { customer: { name: ' ', email: CUSTOMER.email, phone: CUSTOMER.phone } });
    expect(missing.status).toBe(400);
    expect(Object.keys(missing.body.fieldErrors)).toEqual(['name']);

    const res = await api.start(order, { customer: { ...CUSTOMER, name: 'Kumari' } });
    expect(res.status).toBe(200);
    expect(res.body.fields).toMatchObject({ first_name: 'Kumari', last_name: 'Kumari', address: '1, Test Road', city: 'Colombo' });
  });

  it('14. does not open duplicate checkouts for repeated or simultaneous clicks', async () => {
    const order = await placeOrder();
    const results = await Promise.all([api.start(order), api.start(order), api.start(order)]);
    expect(results.map(r => r.status)).toEqual([200, 200, 200]);
    expect(new Set(results.map(r => r.body.reference)).size).toBe(1);
    const again = await api.start(order);
    expect(again.body.reference).toBe(results[0].body.reference);
    expect((await orderState(order.orderId)).attempts).toHaveLength(1);
  });

  it('14b. refuses to start a new payment once the order is paid or while PayHere is processing one', async () => {
    const { order, reference } = await startedOrder();
    expect(await api.notify(notification(reference, '0'))).toBe(200);
    const whilePending = await api.start(order);
    expect(whilePending.status).toBe(409);
    expect(whilePending.body.error).toMatch(/still processing/);

    expect(await api.notify(notification(reference, '2'))).toBe(200);
    const afterPaid = await api.start(order);
    expect(afterPaid.status).toBe(409);
    expect(afterPaid.body.error).toMatch(/already paid/);
    expect((await orderState(order.orderId)).attempts).toHaveLength(1);
  });

  it('15. refuses orders that are not awaiting card payment', async () => {
    const cash = await placeOrder('CASH');
    const res = await api.start(cash);
    expect(res.status).toBe(409);
    expect((await orderState(cash.orderId)).attempts).toHaveLength(0);
  });
});

describe('PayHere notifications', () => {
  it('5. a verified success marks the bill paid and releases the order to the kitchen', async () => {
    const { order, reference } = await startedOrder();
    const status = await api.notify(notification(reference, '2', { payment_id: payId('71278') }));
    expect(status).toBe(200);

    const state = await orderState(order.orderId);
    expect(state.bill.PaymentStatus).toBe('PAID');
    expect(state.bill.PaymentMethod).toBe('PAYHERE');
    expect(state.bill.PaidAt).toBeInstanceOf(Date);
    expect(state.session).toBe('ACTIVE');
    expect(state.attempts[0]).toMatchObject({
      Status: 'PAID', ProviderPaymentID: payId('71278'), ProviderMethod: 'VISA', CardLast4: '1292', StatusCode: 2,
      RefundRequired: false,
    });
    expect(state.attempts[0].PaidAt).toBeInstanceOf(Date);
    expect(state.notifications.map(n => n.Outcome)).toEqual(['APPLIED_PAID']);
    expect(await expectConsistent(order.orderId)).toEqual([]);

    const view = await api.status(order, reference);
    expect(view.body).toMatchObject({ view: 'PAID', canPay: false, canPayAtTable: false, amount: '3000.00' });
  });

  it('6. a failed payment keeps the order unpaid and away from the kitchen', async () => {
    const { order, reference } = await startedOrder();
    expect(await api.notify(notification(reference, '-2'))).toBe(200);
    const state = await orderState(order.orderId);
    expect(state.bill.PaymentStatus).toBe('FAILED');
    expect(state.bill.PaidAt).toBeNull();
    expect(state.session).toBe('CHECKOUT_LOCKED');
    expect(state.attempts[0]).toMatchObject({ Status: 'FAILED', StatusMessage: 'Insufficient funds', StatusCode: -2 });
    const view = await api.status(order, reference);
    expect(view.body).toMatchObject({ view: 'FAILED', canPay: true, canPayAtTable: true, message: 'Insufficient funds' });
    expect(await expectConsistent(order.orderId)).toEqual([]);
  });

  it('7. a cancelled payment (PayHere -1, or the cancel link) keeps the order unpaid', async () => {
    const viaPayHere = await startedOrder();
    expect(await api.notify(notification(viaPayHere.reference, '-1'))).toBe(200);
    let state = await orderState(viaPayHere.order.orderId);
    expect(state.bill.PaymentStatus).toBe('CANCELLED');
    expect(state.session).toBe('CHECKOUT_LOCKED');
    expect(state.attempts[0].Status).toBe('CANCELLED');

    const viaLink = await startedOrder();
    expect((await api.cancel(viaLink.order, viaLink.reference)).status).toBe(200);
    state = await orderState(viaLink.order.orderId);
    expect(state.bill.PaymentStatus).toBe('CANCELLED');
    expect(state.attempts[0].Status).toBe('CANCELLED');
    expect(state.session).toBe('CHECKOUT_LOCKED');
    expect((await api.status(viaLink.order, viaLink.reference)).body.view).toBe('CANCELLED');

    // A retry after cancelling opens a new attempt with a new reference.
    const retry = await api.start(viaLink.order);
    expect(retry.status).toBe(200);
    expect(retry.body.reference).not.toBe(viaLink.reference);
    expect(await expectConsistent(viaLink.order.orderId)).toEqual([]);
  });

  it('8. rejects a notification with an invalid signature and changes nothing', async () => {
    const { order, reference } = await startedOrder();
    const forged = await api.notify({ ...notification(reference, '2'), md5sig: 'A'.repeat(32) });
    expect(forged).toBe(401);
    const wrongSecret = await api.notify(notification(reference, '2'), { secret: 'guessed-secret' });
    expect(wrongSecret).toBe(401);
    const unsigned = await api.notify(notification(reference, '2'), { sign: false });
    expect(unsigned).toBe(400);
    const state = await orderState(order.orderId);
    expect(state.bill.PaymentStatus).toBe('PENDING');
    expect(state.session).toBe('CHECKOUT_LOCKED');
    expect(state.attempts[0].Status).toBe('INITIATED');
    expect(state.notifications).toHaveLength(0);
  });

  it('9. rejects a notification for a different merchant ID', async () => {
    const { order, reference } = await startedOrder();
    // Even correctly signed with our secret, a different merchant_id must not be accepted.
    expect(await api.notify(notification(reference, '2', { merchant_id: '1211149' }))).toBe(400);
    const state = await orderState(order.orderId);
    expect(state.bill.PaymentStatus).toBe('PENDING');
    expect(state.attempts[0].Status).toBe('INITIATED');
  });

  it('10. rejects a notification with the wrong amount', async () => {
    const { order, reference } = await startedOrder();
    expect(await api.notify(notification(reference, '2', { payhere_amount: '30.00' }))).toBe(400);
    const state = await orderState(order.orderId);
    expect(state.bill.PaymentStatus).toBe('PENDING');
    expect(state.session).toBe('CHECKOUT_LOCKED');
    expect(state.notifications.map(n => n.Outcome)).toEqual(['REJECTED_AMOUNT']);
  });

  it('11. rejects a notification with the wrong currency', async () => {
    const { order, reference } = await startedOrder();
    expect(await api.notify(notification(reference, '2', { payhere_currency: 'USD' }))).toBe(400);
    const state = await orderState(order.orderId);
    expect(state.bill.PaymentStatus).toBe('PENDING');
    expect(state.notifications.map(n => n.Outcome)).toEqual(['REJECTED_CURRENCY']);
  });

  it('12. processes a repeated notification only once', async () => {
    const { order, reference } = await startedOrder();
    const fields = notification(reference, '2', { payment_id: payId('71300') });
    expect(await api.notify(fields)).toBe(200);
    const firstPaidAt = (await orderState(order.orderId)).bill.PaidAt;
    expect(await api.notify(fields)).toBe(200);
    expect(await api.notify(fields)).toBe(200);
    const state = await orderState(order.orderId);
    expect(state.bill.PaidAt).toEqual(firstPaidAt);
    expect(state.notifications.map(n => n.Outcome)).toEqual(['APPLIED_PAID', 'DUPLICATE', 'DUPLICATE']);
    expect(await expectConsistent(order.orderId)).toEqual([]);
  });

  it('13. handles simultaneous notifications safely', async () => {
    const { order, reference } = await startedOrder();
    const fields = notification(reference, '2', { payment_id: payId('71400') });
    const statuses = await Promise.all(Array.from({ length: 5 }, () => api.notify(fields)));
    expect(statuses).toEqual([200, 200, 200, 200, 200]);
    const state = await orderState(order.orderId);
    expect(state.notifications.filter(n => n.Outcome === 'APPLIED_PAID')).toHaveLength(1);
    expect(state.notifications.filter(n => n.Outcome === 'DUPLICATE')).toHaveLength(4);
    expect(state.bill.PaymentStatus).toBe('PAID');
    expect(await expectConsistent(order.orderId)).toEqual([]);
  });

  it('13b. a success and a failure arriving together never leave the order half-updated', async () => {
    const { order, reference } = await startedOrder();
    await Promise.all([
      api.notify(notification(reference, '-2')),
      api.notify(notification(reference, '2', { payment_id: payId('71401') })),
    ]);
    const state = await orderState(order.orderId);
    // Whatever the order of arrival, a verified success always ends up applied.
    expect(state.bill.PaymentStatus).toBe('PAID');
    expect(state.session).toBe('ACTIVE');
    expect(await expectConsistent(order.orderId)).toEqual([]);
  });

  it('a failure arriving after a success never undoes the payment', async () => {
    const { order, reference } = await startedOrder();
    expect(await api.notify(notification(reference, '2'))).toBe(200);
    expect(await api.notify(notification(reference, '-2'))).toBe(200);
    expect(await api.notify(notification(reference, '-1'))).toBe(200);
    const state = await orderState(order.orderId);
    expect(state.bill.PaymentStatus).toBe('PAID');
    expect(state.attempts[0].Status).toBe('PAID');
    expect(state.notifications.map(n => n.Outcome)).toEqual(['APPLIED_PAID', 'IGNORED_STALE', 'IGNORED_STALE']);
  });

  it('a second, different payment for an already paid order is recorded and flagged for refund', async () => {
    const { order, reference } = await startedOrder();
    expect(await api.notify(notification(reference, '2', { payment_id: payId('71500') }))).toBe(200);
    // Same reference paid again (e.g. two browser tabs): PayHere does not stop this.
    expect(await api.notify(notification(reference, '2', { payment_id: payId('71501') }))).toBe(200);
    const state = await orderState(order.orderId);
    expect(state.attempts[0].RefundRequired).toBe(true);
    expect(state.notifications.map(n => n.Outcome)).toEqual(['APPLIED_PAID', 'DUPLICATE_PAYMENT_REFUND_REQUIRED']);
    expect(state.bill.PaymentStatus).toBe('PAID');
  });

  it('a late success for an older attempt is flagged for refund when another attempt already paid', async () => {
    const { order, reference: first } = await startedOrder();
    expect((await api.cancel(order, first)).status).toBe(200);
    const second = (await api.start(order)).body.reference;
    expect(await api.notify(notification(second, '2', { payment_id: payId('71600') }))).toBe(200);
    expect(await api.notify(notification(first, '2', { payment_id: payId('71601') }))).toBe(200);
    const state = await orderState(order.orderId);
    expect(state.bill.PaymentStatus).toBe('PAID');
    const byRef = Object.fromEntries(state.attempts.map(a => [a.Reference, a]));
    expect(byRef[second]).toMatchObject({ Status: 'PAID', RefundRequired: false });
    expect(byRef[first]).toMatchObject({ Status: 'PAID', RefundRequired: true });
    expect(await expectConsistent(order.orderId)).toEqual([]);
  });

  it('16. logs a verified notification for an unknown reference without changing anything', async () => {
    const before = await prisma.bill.count({ where: { PaymentStatus: 'PAID' } });
    const reference = unknownReference();
    expect(await api.notify(notification(reference, '2'))).toBe(200);
    expect(await prisma.bill.count({ where: { PaymentStatus: 'PAID' } })).toBe(before);
    const logged = await prisma.paymentNotification.findMany({ where: { Reference: reference } });
    expect(logged.map(n => n.Outcome)).toEqual(['UNKNOWN_REFERENCE']);
    expect(logged[0].AttemptID).toBeNull();
  });

  it('records PayHere "pending" (status 0) without marking anything paid', async () => {
    const { order, reference } = await startedOrder();
    expect(await api.notify(notification(reference, '0'))).toBe(200);
    const state = await orderState(order.orderId);
    expect(state.attempts[0].Status).toBe('PENDING');
    expect(state.bill.PaymentStatus).toBe('PENDING');
    expect(state.session).toBe('CHECKOUT_LOCKED');
    expect((await api.status(order)).body).toMatchObject({ view: 'PROCESSING', canPay: false, canPayAtTable: false });
  });

  it('a chargeback (status -3) marks the paid bill refunded', async () => {
    const { order, reference } = await startedOrder();
    expect(await api.notify(notification(reference, '2', { payment_id: payId('71700') }))).toBe(200);
    expect(await api.notify(notification(reference, '-3', { payment_id: payId('71700') }))).toBe(200);
    const state = await orderState(order.orderId);
    expect(state.attempts[0].Status).toBe('CHARGEDBACK');
    expect(state.bill.PaymentStatus).toBe('REFUNDED');
  });
});

describe('customer return page and consistency', () => {
  it('17. returning from PayHere without a verified notification never shows the order as paid', async () => {
    const { order, reference } = await startedOrder();
    // The customer lands on return_url; the page asks for status.
    const view = await api.status(order, reference);
    expect(view.status).toBe(200);
    expect(view.body.view).toBe('PROCESSING');
    const state = await orderState(order.orderId);
    expect(state.bill.PaymentStatus).toBe('PENDING');
    expect(state.session).toBe('CHECKOUT_LOCKED');
    // The cancel link cannot pay either, and a forged reference is refused.
    expect((await api.cancel(order, 'QM0000000000000000')).status).toBe(404);
    expect((await orderState(order.orderId)).bill.PaymentStatus).toBe('PENDING');
    // Another customer cannot read this order's payment status.
    const stranger = await placeOrder();
    expect((await api.status({ ...stranger, orderId: order.orderId })).status).toBe(404);
  });

  it('18. payment records and order status stay consistent through a failure, a retry and a success', async () => {
    const { order, reference: first } = await startedOrder();
    expect(await api.notify(notification(first, '-2'))).toBe(200);
    expect(await expectConsistent(order.orderId)).toEqual([]);
    const retry = await api.start(order);
    expect(retry.status).toBe(200);
    const second = retry.body.reference;
    expect(second).not.toBe(first);
    expect((await orderState(order.orderId)).bill.PaymentStatus).toBe('PENDING');
    // A late failure for the old attempt must not mark the new one failed.
    expect(await api.notify(notification(first, '-1'))).toBe(200);
    expect((await orderState(order.orderId)).bill.PaymentStatus).toBe('PENDING');
    expect(await api.notify(notification(second, '2'))).toBe(200);
    const state = await orderState(order.orderId);
    expect(state.bill.PaymentStatus).toBe('PAID');
    expect(state.session).toBe('ACTIVE');
    expect(state.attempts.map(a => a.Status)).toEqual(['FAILED', 'PAID']);
    expect(await expectConsistent(order.orderId)).toEqual([]);
  });
});

describe('Pay at table instead', () => {
  it('is refused before any card payment has failed or been cancelled', async () => {
    const order = await placeOrder();
    expect((await api.payAtTable(order)).status).toBe(409);
    const { reference } = { reference: (await api.start(order)).body.reference };
    expect(reference).toBeTruthy();
    expect((await api.payAtTable(order)).status).toBe(409);
    const state = await orderState(order.orderId);
    expect(state.bill.PaymentMethod).toBe('PAYHERE');
    expect(state.session).toBe('CHECKOUT_LOCKED');
  });

  it('after a failed card payment, switches the order to the normal Pay at Table flow, still unpaid', async () => {
    const { order, reference } = await startedOrder();
    expect(await api.notify(notification(reference, '-2'))).toBe(200);
    expect((await api.payAtTable(order)).status).toBe(200);
    const state = await orderState(order.orderId);
    expect(state.bill.PaymentMethod).toBe('CASH');
    expect(state.bill.PaymentStatus).toBe('PENDING');
    expect(state.bill.PaidAt).toBeNull();
    // Same as an order placed with "Pay at Table": visible to the kitchen, paid later at the table.
    expect(state.session).toBe('ACTIVE');
    expect((await api.status(order)).body.view).toBe('PAY_AT_TABLE');
    expect((await api.start(order)).status).toBe(409);
  });

  it('if PayHere confirms a late card payment after switching, the order is marked paid by card', async () => {
    const { order, reference } = await startedOrder();
    expect((await api.cancel(order, reference)).status).toBe(200);
    expect((await api.payAtTable(order)).status).toBe(200);
    expect(await api.notify(notification(reference, '2'))).toBe(200);
    const state = await orderState(order.orderId);
    expect(state.bill.PaymentStatus).toBe('PAID');
    expect(state.bill.PaymentMethod).toBe('PAYHERE');
    expect(await expectConsistent(order.orderId)).toEqual([]);
  });

  it('is refused while PayHere is still processing a payment', async () => {
    const order = await placeOrder();
    const first = (await api.start(order)).body.reference;
    expect((await api.cancel(order, first)).status).toBe(200);
    const second = (await api.start(order)).body.reference;
    expect(await api.notify(notification(second, '0'))).toBe(200);
    // The bill is PENDING again because of the new attempt, so switching is refused.
    expect((await api.payAtTable(order)).status).toBe(409);
    expect((await orderState(order.orderId)).bill.PaymentMethod).toBe('PAYHERE');
  });
});

describe('configuration', () => {
  it('turns card payment off when PayHere is not configured', async () => {
    const order = await placeOrder();
    const saved = process.env.PAYHERE_MERCHANT_SECRET;
    delete process.env.PAYHERE_MERCHANT_SECRET;
    try {
      const res = await api.start(order);
      expect(res.status).toBe(503);
    } finally {
      process.env.PAYHERE_MERCHANT_SECRET = saved;
    }
  });
});
