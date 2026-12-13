// PayHere server-to-server payment notification (notify_url).
// This is the ONLY place a card payment can become PAID. It verifies the
// md5sig signature, merchant, amount and currency, and applies the result
// exactly once (see src/lib/payments/payment-service.ts).
import { applyPayHereNotification } from '@/lib/payments/payment-service';

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  if (!form) return new Response(null, { status: 400 });
  const fields: Record<string, string> = {};
  for (const [key, value] of form.entries()) if (typeof value === 'string') fields[key] = value;

  try {
    const result = await applyPayHereNotification(fields);
    if (result.httpStatus >= 400) console.warn(`PayHere notification not applied: ${result.outcome}`);
    return new Response(null, { status: result.httpStatus });
  } catch (error) {
    console.error('Could not record PayHere notification:', error);
    // 500 lets PayHere try again later; nothing was half-applied (one transaction).
    return new Response(null, { status: 500 });
  }
}
