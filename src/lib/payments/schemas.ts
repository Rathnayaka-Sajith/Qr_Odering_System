import { z } from 'zod';

const text = (label: string, max: number) =>
  z.string().trim().min(1, `Enter your ${label}.`).max(max, `${label[0].toUpperCase()}${label.slice(1)} is too long.`)
    // No control characters or angle brackets in values we forward to PayHere.
    .regex(/^[^\u0000-\u001f<>]*$/, `Enter a valid ${label}.`);

/**
 * What the customer types before PayHere: name, email and phone. They are sent to
 * PayHere only, never stored by Q MENU. PayHere's other required customer fields
 * (address, city, country) are filled in by the server for this dine-in order.
 */
export const payHereCustomerSchema = z.object({
  name: text('name', 100),
  email: z.string().trim().max(100, 'Email is too long.').pipe(z.email('Enter a valid email address.')),
  phone: z.string().trim().regex(/^\+?[0-9][0-9 -]{8,17}$/, 'Enter a valid phone number.'),
});

const orderId = z.string().trim().min(1).max(64);
const restaurantId = z.string().trim().min(1).max(64);

/**
 * Starting a payment. Unknown keys (such as an "amount" sent by the browser)
 * are stripped: the amount always comes from the database.
 */
export const startPaymentSchema = z.object({
  orderId,
  restaurantId,
  customer: payHereCustomerSchema,
});

export const cancelPaymentSchema = z.object({
  orderId,
  reference: z.string().trim().regex(/^QM[A-Z0-9]{8,30}$/),
});

export const payAtTableSchema = z.object({ orderId, restaurantId });

/** Fields of a PayHere server notification (application/x-www-form-urlencoded). */
export const payHereNotificationSchema = z.object({
  merchant_id: z.string().trim().min(1).max(64),
  order_id: z.string().trim().min(1).max(64),
  payment_id: z.string().trim().max(64).regex(/^[0-9A-Za-z-]*$/).optional(),
  payhere_amount: z.string().regex(/^\d{1,8}\.\d{2}$/),
  payhere_currency: z.string().regex(/^[A-Z]{3}$/),
  status_code: z.enum(['2', '0', '-1', '-2', '-3']),
  md5sig: z.string().regex(/^[A-Fa-f0-9]{32}$/),
  method: z.string().trim().max(32).optional(),
  status_message: z.string().trim().transform(value => value.slice(0, 255)).optional(),
  card_no: z.string().trim().max(32).optional(),
});

export type PayHereNotification = z.infer<typeof payHereNotificationSchema>;
