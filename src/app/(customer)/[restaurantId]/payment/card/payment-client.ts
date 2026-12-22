// Browser-side helpers for the card payment pages. Safe for client components:
// talks to our API only, never to PayHere's secret-bearing logic.
import { orderToken } from '@/lib/customer-checkout';

export type PaymentView = 'PAID' | 'PROCESSING' | 'FAILED' | 'CANCELLED' | 'NOT_STARTED' | 'PAY_AT_TABLE' | 'REFUNDED';

export type PaymentStatus = {
  orderId: string;
  restaurantId: string;
  restaurantName: string;
  table: number;
  amount: string;
  currency: string;
  testMode: boolean;
  method: string;
  view: PaymentView;
  message: string | null;
  canPay: boolean;
  canPayAtTable: boolean;
};

export type BillingDetails = {
  name: string;
  email: string;
  phone: string;
};

export class PaymentRequestError extends Error {
  constructor(message: string, public status: number, public fieldErrors: Record<string, string> = {}) {
    super(message);
  }
}

function tokenFor(orderId: string) {
  const token = orderToken(orderId);
  if (!token) {
    throw new PaymentRequestError(
      'Open this page in the browser tab where you placed your order. Any payment you made is still recorded.', 401,
    );
  }
  return token;
}

async function request<T>(url: string, orderId: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', 'x-checkout-token': tokenFor(orderId), ...init.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new PaymentRequestError(data.error || 'Something went wrong. Try again.', response.status, data.fieldErrors);
  return data as T;
}

export function loadPaymentStatus(orderId: string, reference?: string | null, signal?: AbortSignal) {
  const query = new URLSearchParams({ order: orderId });
  if (reference) query.set('ref', reference);
  return request<PaymentStatus>(`/api/payment/payhere-status?${query}`, orderId, { signal });
}

export function startCardPayment(orderId: string, restaurantId: string, customer: BillingDetails) {
  return request<{ action: string; fields: Record<string, string>; reference: string }>(
    '/api/payment/payhere-hash', orderId,
    { method: 'POST', body: JSON.stringify({ orderId, restaurantId, customer }) },
  );
}

export function recordCancelledPayment(orderId: string, reference: string) {
  return request<{ ok: true }>('/api/payment/payhere-cancel', orderId, {
    method: 'POST', body: JSON.stringify({ orderId, reference }),
  });
}

export function payAtTableInstead(orderId: string, restaurantId: string) {
  return request<{ ok: true }>('/api/payment/pay-at-table', orderId, {
    method: 'POST', body: JSON.stringify({ orderId, restaurantId }),
  });
}

/** Sends the browser to PayHere's hosted checkout with a normal form POST. */
export function redirectToPayHere(action: string, fields: Record<string, string>) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = action;
  form.style.display = 'none';
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}

const DETAILS_KEY = 'qmenu-billing-details';

/** Remembered in this tab only, so a retry does not need retyping. */
/** Details saved on this device by an earlier card payment, so a returning customer need not retype them. */
export function savedBillingDetails(): Partial<BillingDetails> {
  try {
    const saved = JSON.parse(localStorage.getItem(DETAILS_KEY) || '{}');
    const text = (value: unknown) => (typeof value === 'string' ? value : '');
    // Details saved by the earlier form had a separate first and last name.
    const name = text(saved.name) || [text(saved.firstName), text(saved.lastName)].filter(Boolean).join(' ');
    return { name, email: text(saved.email), phone: text(saved.phone) };
  } catch {
    return {};
  }
}

export function rememberBillingDetails(details: BillingDetails) {
  try {
    localStorage.setItem(DETAILS_KEY, JSON.stringify({ name: details.name, email: details.email, phone: details.phone }));
  } catch {
    // Storage may be unavailable (private mode); retyping is acceptable.
  }
}
