// PayHere Checkout API helpers: configuration, request signing and
// notification signature checks. Server-only: never import this file from a
// client component, because it reads the merchant secret.
// Docs: https://support.payhere.lk/api-&-mobile-sdk/checkout-api
import { createHash, timingSafeEqual } from 'node:crypto';

export const PAYHERE_CURRENCY = 'LKR';

export type PayHereMerchant = {
  merchantId: string;
  merchantSecret: string;
  sandbox: boolean;
};

export type PayHereSettings = {
  /** Public https origin of this app (notifications and, by default, return links). */
  baseUrl: string;
  /** Origin the customer returns to after PayHere (return_url / cancel_url). */
  returnBaseUrl: string;
  notifyUrl: string;
  sandbox: boolean;
  checkoutUrl: string;
};

function publicHttpsUrl(value: string | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return null;
    return url;
  } catch {
    return null;
  }
}

/** Sandbox unless PAYHERE_SANDBOX is explicitly "false". */
export function payHereSandbox() {
  return process.env.PAYHERE_SANDBOX !== 'false';
}

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

/**
 * Sandbox-only override for where customers return after PayHere, e.g.
 * http://localhost:3000 when "localhost" is the Domain registered in the
 * PayHere Sandbox. Only local addresses are accepted, and never in live mode.
 */
function sandboxReturnBaseUrl(value: string | undefined, sandbox: boolean) {
  if (!value || !sandbox) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && LOCAL_HOSTS.includes(url.hostname) ? url.origin : null;
  } catch {
    return null;
  }
}

export function payHereCheckoutUrl(sandbox: boolean) {
  return sandbox ? 'https://sandbox.payhere.lk/pay/checkout' : 'https://www.payhere.lk/pay/checkout';
}

/**
 * App-wide PayHere settings. Needs a public https address because PayHere
 * cannot reach localhost. APP_BASE_URL is preferred; the origin of
 * PAYHERE_NOTIFY_URL is accepted for older .env files. In Sandbox mode,
 * PAYHERE_RETURN_BASE_URL may point return links at localhost (see above).
 */
export function payHereSettings(): PayHereSettings | null {
  const notifyOverride = publicHttpsUrl(process.env.PAYHERE_NOTIFY_URL);
  const base = publicHttpsUrl(process.env.APP_BASE_URL) ?? (notifyOverride ? new URL(notifyOverride.origin) : null);
  if (!base) return null;
  const baseUrl = base.origin;
  const sandbox = payHereSandbox();
  return {
    baseUrl,
    returnBaseUrl: sandboxReturnBaseUrl(process.env.PAYHERE_RETURN_BASE_URL, sandbox) ?? baseUrl,
    notifyUrl: notifyOverride?.toString() ?? `${baseUrl}/api/payment/payhere-notify`,
    sandbox,
    checkoutUrl: payHereCheckoutUrl(sandbox),
  };
}

/** The single platform-level merchant account (see merchant.ts for per-restaurant accounts). */
export function platformMerchant(): PayHereMerchant | null {
  const merchantId = (process.env.PAYHERE_MERCHANT_ID || process.env.NEXT_PUBLIC_PAYHERE_MERCHANT_ID || '').trim();
  const merchantSecret = (process.env.PAYHERE_MERCHANT_SECRET || '').trim();
  if (!merchantId || !merchantSecret) return null;
  return { merchantId, merchantSecret, sandbox: payHereSandbox() };
}

/** True when online card payment can be offered at all. */
export function payHereAvailable() {
  return Boolean(payHereSettings() && platformMerchant());
}

const md5Upper = (value: string) => createHash('md5').update(value, 'utf8').digest('hex').toUpperCase();

/** PayHere amount format: two decimals, dot separator, no thousands separator. */
export function formatPayHereAmount(amount: { toFixed(digits: number): string }) {
  return amount.toFixed(2);
}

/** hash = UPPER(md5(merchant_id + order_id + amount + currency + UPPER(md5(merchant_secret)))) */
export function payHereRequestHash(merchant: PayHereMerchant, orderId: string, amount: string, currency: string) {
  return md5Upper(merchant.merchantId + orderId + amount + currency + md5Upper(merchant.merchantSecret));
}

/** md5sig = UPPER(md5(merchant_id + order_id + payhere_amount + payhere_currency + status_code + UPPER(md5(merchant_secret)))) */
export function payHereNotificationSignature(
  merchant: PayHereMerchant,
  fields: { merchant_id: string; order_id: string; payhere_amount: string; payhere_currency: string; status_code: string },
) {
  return md5Upper(
    fields.merchant_id + fields.order_id + fields.payhere_amount + fields.payhere_currency + fields.status_code +
    md5Upper(merchant.merchantSecret),
  );
}

/** Constant-time comparison of PayHere's md5sig with the expected value. */
export function signaturesMatch(expected: string, received: string) {
  const a = Buffer.from(expected.toUpperCase(), 'utf8');
  const b = Buffer.from(received.toUpperCase(), 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}
