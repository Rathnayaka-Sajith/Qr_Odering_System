/**
 * Zod validation schemas and input sanitizers for customer ordering APIs.
 */

import { z } from "zod";
import { CART_LIMITS, MAX_TIP_PERCENT } from "@/lib/customer-config";

/**
 * Normalizes a guest display name by collapsing whitespace and enforcing max length.
 * Returns `null` when the input is not a non-empty string.
 */
export function sanitizeDisplayName(name: unknown): string | null {
  if (typeof name !== "string") return null;
  const trimmed = name
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, CART_LIMITS.MAX_GUEST_NAME_LENGTH);
  return trimmed.length > 0 ? trimmed : null;
}

/** Validates a restaurant identifier string. */
export const restaurantIdSchema = z
  .string()
  .trim()
  .min(1, "restaurantId is required")
  .max(CART_LIMITS.MAX_RESTAURANT_ID_LENGTH);

/** Validates a single line item submitted in an explicit order payload. */
export const orderLineItemSchema = z.object({
  id: z.string().min(1).max(CART_LIMITS.MAX_RESTAURANT_ID_LENGTH),
  quantity: z
    .number()
    .int()
    .min(CART_LIMITS.MIN_QUANTITY)
    .max(CART_LIMITS.MAX_QUANTITY),
});

/**
 * Validates the request body for `POST /api/orders`.
 * Optional fields default cleanly to stay compatible with legacy/minimal callers.
 */
export const createOrderPayloadSchema = z
  .object({
    restaurantId: z.string().min(1).max(CART_LIMITS.MAX_RESTAURANT_ID_LENGTH),
    table: z.number().int().min(1).max(CART_LIMITS.MAX_INT32),
    qr: z
      .string()
      .max(CART_LIMITS.MAX_QR_TOKEN_LENGTH)
      .nullable()
      .optional()
      .default(null),
    method: z.enum(["CASH", "PAYHERE"]),
    expectedAmount: z.string().regex(/^\d{1,8}\.\d{2}$/),
    tipPercent: z
      .number()
      .int()
      .min(0)
      .max(MAX_TIP_PERCENT)
      .optional()
      .default(0),
    applyTax: z.boolean().optional().default(false),
    offerId: z
      .string()
      .max(CART_LIMITS.MAX_RESTAURANT_ID_LENGTH)
      .nullable()
      .optional()
      .default(null),
    includeTableCart: z.boolean().optional().default(false),
    guestToken: z.string().nullable().optional().default(null),
    guestName: z.string().nullable().optional().default(null),
    items: z
      .array(orderLineItemSchema)
      .max(CART_LIMITS.MAX_ORDER_ITEMS)
      .optional(),
  })
  .superRefine((data, ctx) => {
    const items = data.items;
    if (items && items.length > 0) {
      const seen = new Set<string>();
      for (const item of items) {
        if (seen.has(item.id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["items"],
            message: "The cart contains an invalid item or quantity.",
          });
          return;
        }
        seen.add(item.id);
      }
    } else if (!data.includeTableCart) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["items"],
        message: "Add menu items before placing an order.",
      });
    }
  });

const positiveTableNumberSchema = z.coerce
  .number()
  .int()
  .min(1)
  .max(CART_LIMITS.MAX_INT32);

/** Validates query parameters for `GET /api/table-cart`. */
export const tableCartGetQuerySchema = z.object({
  restaurantId: restaurantIdSchema,
  table: positiveTableNumberSchema,
  guestToken: z.string().trim().max(CART_LIMITS.MAX_GUEST_TOKEN_LENGTH).optional(),
});

/** Validates the request body for `POST /api/table-cart`. */
export const tableCartAddSchema = z.object({
  restaurantId: restaurantIdSchema,
  table: positiveTableNumberSchema,
  guestToken: z.string().optional(),
  guestName: z.string().optional(),
  itemId: z.string().trim().min(1).max(CART_LIMITS.MAX_RESTAURANT_ID_LENGTH),
  deltaQuantity: z
    .number()
    .int()
    .min(-CART_LIMITS.MAX_QUANTITY)
    .max(CART_LIMITS.MAX_QUANTITY)
    .optional()
    .default(1),
});

/** Validates the request body for `PATCH /api/table-cart`. */
export const tableCartPatchSchema = z.object({
  restaurantId: restaurantIdSchema,
  table: positiveTableNumberSchema,
  guestToken: z.string().trim().min(1).max(CART_LIMITS.MAX_GUEST_TOKEN_LENGTH),
  itemId: z.string().trim().min(1).max(CART_LIMITS.MAX_RESTAURANT_ID_LENGTH),
  quantity: z.coerce.number().int().min(0).max(CART_LIMITS.MAX_QUANTITY),
});

/** Validates query parameters for `DELETE /api/table-cart`. */
export const tableCartDeleteQuerySchema = z.object({
  restaurantId: restaurantIdSchema,
  table: positiveTableNumberSchema,
  guestToken: z.string().trim().min(1).max(CART_LIMITS.MAX_GUEST_TOKEN_LENGTH),
  itemId: z
    .string()
    .trim()
    .min(1)
    .max(CART_LIMITS.MAX_RESTAURANT_ID_LENGTH)
    .optional(),
});

/** Validates the request body for `POST /api/customers/guest`. */
export const guestSessionSchema = z.object({
  guestToken: z.string().optional(),
  displayName: z.string().optional(),
  deviceInfo: z.string().optional(),
});

/** Validates query parameters for `GET /api/menu`. */
export const menuQuerySchema = z.object({
  restaurantId: restaurantIdSchema,
  search: z.string().trim().max(CART_LIMITS.MAX_SEARCH_LENGTH).default(""),
  tag: z.string().trim().max(CART_LIMITS.MAX_RESTAURANT_ID_LENGTH).default(""),
  category: z.string().trim().max(CART_LIMITS.MAX_RESTAURANT_ID_LENGTH).default(""),
  includeSoldOut: z.boolean().default(true),
});

export type CreateOrderPayload = z.infer<typeof createOrderPayloadSchema>;
export type TableCartAddPayload = z.infer<typeof tableCartAddSchema>;
export type TableCartPatchPayload = z.infer<typeof tableCartPatchSchema>;
export type MenuQueryParams = z.infer<typeof menuQuerySchema>;
