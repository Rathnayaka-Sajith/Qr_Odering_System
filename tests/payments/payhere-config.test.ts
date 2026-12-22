// PayHere settings: the Sandbox-only localhost return address.
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { payHereSettings } from '@/lib/payments/payhere';
import { api, cleanup, placeOrder } from './helpers';

afterAll(async () => { await cleanup(); });

const saved = { ...process.env };
afterEach(() => {
  for (const key of ['PAYHERE_RETURN_BASE_URL', 'PAYHERE_SANDBOX']) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
});

describe('PAYHERE_RETURN_BASE_URL (Sandbox only)', () => {
  it('sends customers back to localhost in Sandbox while notifications keep using the public address', async () => {
    process.env.PAYHERE_RETURN_BASE_URL = 'http://localhost:3000';
    const order = await placeOrder();
    const res = await api.start(order);
    expect(res.status).toBe(200);
    const { fields, reference } = res.body;
    expect(fields.return_url).toBe(`http://localhost:3000/${encodeURIComponent(order.restaurantId)}/payment/card/result?order=${encodeURIComponent(order.orderId)}&ref=${reference}`);
    expect(fields.cancel_url).toBe(`${fields.return_url}&cancelled=1`);
    expect(fields.notify_url).toBe('https://qmenu-tests.example/api/payment/payhere-notify');
  });

  it('is ignored in live mode and for non-local addresses', () => {
    process.env.PAYHERE_RETURN_BASE_URL = 'http://localhost:3000';
    process.env.PAYHERE_SANDBOX = 'false';
    expect(payHereSettings()?.returnBaseUrl).toBe('https://qmenu-tests.example');

    delete process.env.PAYHERE_SANDBOX;
    process.env.PAYHERE_RETURN_BASE_URL = 'http://evil.example';
    expect(payHereSettings()?.returnBaseUrl).toBe('https://qmenu-tests.example');

    process.env.PAYHERE_RETURN_BASE_URL = 'http://127.0.0.1:3000/some/path';
    expect(payHereSettings()?.returnBaseUrl).toBe('http://127.0.0.1:3000');
  });
});
