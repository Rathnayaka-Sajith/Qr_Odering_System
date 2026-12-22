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
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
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
export function savedBillingDetails(): Partial<BillingDetails> {
  try {
    return JSON.parse(sessionStorage.getItem(DETAILS_KEY) || '{}');
  } catch {
    return {};
  }
}

export function rememberBillingDetails(details: BillingDetails) {
  try {
    sessionStorage.setItem(DETAILS_KEY, JSON.stringify(details));
  } catch {
    // Storage may be unavailable (private mode); retyping is acceptable.
  }
}
