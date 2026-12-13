import { createHash } from 'node:crypto';
import { payHereAvailable } from '@/lib/payments/payhere';

export function checkoutTokenHash(token: string | null | undefined) {
  if (!token || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(token)) return null;
  return createHash('sha256').update(token.toLowerCase()).digest('hex');
}

/**
 * Truthy when online card payment is configured. Kept for existing callers
 * (POST /api/orders); the PayHere settings now live in src/lib/payments.
 */
export function payHereConfig() {
  return payHereAvailable() ? { available: true as const } : null;
}
