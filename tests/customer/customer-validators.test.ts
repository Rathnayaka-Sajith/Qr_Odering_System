import { describe, expect, it } from "vitest";
import {
  createOrderPayloadSchema,
  guestSessionSchema,
  menuQuerySchema,
  sanitizeDisplayName,
  tableCartAddSchema,
  tableCartDeleteQuerySchema,
  tableCartGetQuerySchema,
  tableCartPatchSchema,
} from "@/lib/customer-validators";

describe("sanitizeDisplayName", () => {
  it("trims, collapses whitespace, and caps length at 60 characters", () => {
    expect(sanitizeDisplayName("  Amal   Perera  ")).toBe("Amal Perera");
    expect(sanitizeDisplayName("A".repeat(80))).toHaveLength(60);
  });

  it("returns null for non-string or blank input", () => {
    expect(sanitizeDisplayName("   ")).toBeNull();
    expect(sanitizeDisplayName(123)).toBeNull();
    expect(sanitizeDisplayName(null)).toBeNull();
  });
});

describe("createOrderPayloadSchema", () => {
  it("accepts minimal explicit-items payload matching payment integration tests", () => {
    const parsed = createOrderPayloadSchema.safeParse({
      restaurantId: "rest_1",
      table: 7,
      qr: "qr-token-1",
      method: "PAYHERE",
      expectedAmount: "3000.00",
      items: [{ id: "ITEM-1", quantity: 2 }],
      guestToken: "guest-token-1234",
      guestName: "Nimal",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.tipPercent).toBe(0);
      expect(parsed.data.applyTax).toBe(false);
      expect(parsed.data.offerId).toBeNull();
      expect(parsed.data.includeTableCart).toBe(false);
    }
  });

  it("accepts shared table cart payload without explicit items", () => {
    const parsed = createOrderPayloadSchema.safeParse({
      restaurantId: "le-bistro",
      table: 3,
      method: "CASH",
      expectedAmount: "1200.00",
      includeTableCart: true,
      tipPercent: 10,
      applyTax: true,
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects empty items when includeTableCart is false", () => {
    const parsed = createOrderPayloadSchema.safeParse({
      restaurantId: "le-bistro",
      table: 3,
      method: "CASH",
      expectedAmount: "0.00",
      items: [],
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects duplicate item IDs, invalid amounts, and out-of-range tip/quantity", () => {
    const duplicateItems = createOrderPayloadSchema.safeParse({
      restaurantId: "le-bistro",
      table: 1,
      method: "CASH",
      expectedAmount: "100.00",
      items: [
        { id: "ITEM-1", quantity: 1 },
        { id: "ITEM-1", quantity: 2 },
      ],
    });
    const badAmount = createOrderPayloadSchema.safeParse({
      restaurantId: "le-bistro",
      table: 1,
      method: "CASH",
      expectedAmount: "100",
      items: [{ id: "ITEM-1", quantity: 1 }],
    });
    const badTip = createOrderPayloadSchema.safeParse({
      restaurantId: "le-bistro",
      table: 1,
      method: "CASH",
      expectedAmount: "100.00",
      tipPercent: 35,
      items: [{ id: "ITEM-1", quantity: 1 }],
    });
    const badQty = createOrderPayloadSchema.safeParse({
      restaurantId: "le-bistro",
      table: 1,
      method: "CASH",
      expectedAmount: "100.00",
      items: [{ id: "ITEM-1", quantity: 51 }],
    });

    expect(duplicateItems.success).toBe(false);
    expect(badAmount.success).toBe(false);
    expect(badTip.success).toBe(false);
    expect(badQty.success).toBe(false);
  });
});

describe("tableCart schemas", () => {
  it("validates GET query parameters and coerces table numbers", () => {
    const valid = tableCartGetQuerySchema.safeParse({
      restaurantId: "le-bistro",
      table: "4",
      guestToken: "guest-12345",
    });
    const invalid = tableCartGetQuerySchema.safeParse({
      restaurantId: "le-bistro",
      table: "0",
    });

    expect(valid.success).toBe(true);
    if (valid.success) expect(valid.data.table).toBe(4);
    expect(invalid.success).toBe(false);
  });

  it("validates POST add payload with default deltaQuantity of 1", () => {
    const parsed = tableCartAddSchema.safeParse({
      restaurantId: "le-bistro",
      table: 2,
      itemId: "ITEM-5",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.deltaQuantity).toBe(1);
  });

  it("validates PATCH quantity bounds (0 removes item, max 50)", () => {
    expect(
      tableCartPatchSchema.safeParse({
        restaurantId: "le-bistro",
        table: 2,
        guestToken: "tok-12345",
        itemId: "ITEM-5",
        quantity: 0,
      }).success
    ).toBe(true);

    expect(
      tableCartPatchSchema.safeParse({
        restaurantId: "le-bistro",
        table: 2,
        guestToken: "tok-12345",
        itemId: "ITEM-5",
        quantity: 55,
      }).success
    ).toBe(false);
  });

  it("requires guestToken for DELETE table cart queries", () => {
    expect(
      tableCartDeleteQuerySchema.safeParse({
        restaurantId: "le-bistro",
        table: "2",
        guestToken: "",
      }).success
    ).toBe(false);
    expect(
      tableCartDeleteQuerySchema.safeParse({
        restaurantId: "le-bistro",
        table: "2",
        guestToken: "tok-12345",
        itemId: "ITEM-1",
      }).success
    ).toBe(true);
  });
});

describe("guestSessionSchema & menuQuerySchema", () => {
  it("accepts optional guest session metadata", () => {
    expect(guestSessionSchema.safeParse({}).success).toBe(true);
    expect(
      guestSessionSchema.safeParse({
        guestToken: "tok-12345678",
        displayName: "Kasun",
      }).success
    ).toBe(true);
  });

  it("validates menu query params and rejects missing restaurantId", () => {
    const valid = menuQuerySchema.safeParse({
      restaurantId: " le-bistro ",
      search: "kottu",
      includeSoldOut: true,
    });
    const invalid = menuQuerySchema.safeParse({ restaurantId: "   " });

    expect(valid.success).toBe(true);
    if (valid.success) expect(valid.data.restaurantId).toBe("le-bistro");
    expect(invalid.success).toBe(false);
  });
});
