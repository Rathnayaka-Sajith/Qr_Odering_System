import type { PaymentMethod, PaymentStatus } from '@/generated/prisma/enums';

/** Human-readable display labels for each kitchen order status. */
export const orderStatusLabels = {
  PLACED: 'Order placed',
  CONFIRMED: 'Confirmed',
  PREPARING: 'Preparing',
  PREPARED: 'Prepared',
  SERVED: 'Served',
  CANCELLED: 'Cancelled',
} as const;

export type OrderStatus = keyof typeof orderStatusLabels;

/** Valid forward transitions in the admin kitchen workflow. */
export const nextOrderStatus: Partial<Record<OrderStatus, OrderStatus>> = {
  PLACED: 'CONFIRMED',
  CONFIRMED: 'PREPARING',
  PREPARING: 'PREPARED',
  PREPARED: 'SERVED',
};

/** Order summary shape returned by `/api/admin/orders`. */
export type AdminOrder = {
  id: string;
  table: number;
  placedAt: string;
  cancelled: boolean;
  awaitingPayment: boolean;
  items: { id: string; name: string; quantity: number; status: OrderStatus }[];
  bill: { amount: string; method: PaymentMethod; status: PaymentStatus } | null;
};
