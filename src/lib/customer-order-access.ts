import { createHash } from 'node:crypto';

export function checkoutTokenHash(token: string | null | undefined) {
  if (!token || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(token)) return null;
  return createHash('sha256').update(token.toLowerCase()).digest('hex');
}

export function payHereConfig() {
  const merchantId = process.env.NEXT_PUBLIC_PAYHERE_MERCHANT_ID;
  const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET;
  const notifyUrl = process.env.PAYHERE_NOTIFY_URL;
  if (!merchantId || !merchantSecret || !notifyUrl) return null;
  try {
    const url = new URL(notifyUrl);
    if (url.protocol !== 'https:' || ['localhost', '127.0.0.1'].includes(url.hostname)) return null;
  } catch {
    return null;
  }
  return { merchantId, merchantSecret, notifyUrl, sandbox: process.env.PAYHERE_SANDBOX !== 'false' };
}
