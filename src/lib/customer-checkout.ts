import type { PaymentMethod, PaymentStatus } from '@/generated/prisma/enums';
import type { OrderStatus } from '@/lib/admin-orders';
import { safeParseJson } from '@/lib/customer-config';

export type CustomerMenuItem = {
  id: string;
  title: string;
  description: string;
  category: string;
  price: number;
  image: string;
};

export type CustomerOrder = {
  id: string;
  restaurantId: string;
  table: number;
  bill: {
    subtotal: string;
    tipPercent: number;
    tipAmount: string;
    taxAmount: string;
    discountAmount: string;
    amount: string;
    method: PaymentMethod;
    status: PaymentStatus;
  } | null;
  items: {
    id: string;
    name: string;
    quantity: number;
    status: OrderStatus;
    subtotal: string;
    addedByName?: string | null;
  }[];
};

/**
 * Builds a query string preserving only `table` and `t` QR verification parameters.
 */
export function tableSearch(params: { get(name: string): string | null }) {
  const result = new URLSearchParams();
  for (const key of ['table', 't']) {
    const value = params.get(key);
    if (value) result.set(key, value);
  }
  return result.size ? `?${result}` : '';
}

/** Reads the checkout token stored in `sessionStorage` for a placed order. */
export function orderToken(orderId: string) {
  return sessionStorage.getItem(`qmenu-order:${orderId}`);
}

/**
 * Fetches a customer order using the checkout token persisted in the placing tab.
 */
export async function loadCustomerOrder(orderId: string, signal?: AbortSignal): Promise<CustomerOrder> {
  const token = orderToken(orderId);
  if (!token) throw new Error('Open this order in the tab where you placed it.');
  const response = await fetch(`/api/orders?id=${encodeURIComponent(orderId)}`, {
    headers: { 'x-checkout-token': token }, signal,
  });
  const data = await safeParseJson<CustomerOrder & { error?: string }>(response);
  if (!response.ok || !data) throw new Error(data?.error || 'Could not load the order.');
  return data;
}
