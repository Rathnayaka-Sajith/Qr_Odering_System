import { describe, expect, it } from "vitest";
import {
  DEFAULT_TAX_RATE,
  calculateOfferDiscount,
  computeBillBreakdown,
  evaluateOffers,
  parseMinSpend,
  round2,
  type OfferRecord,
} from "@/lib/billing";

describe("round2", () => {
  it("rounds floating-point edge values accurately to 2 decimals", () => {
    expect(round2(1.005)).toBe(1.01);
    expect(round2(1234.567)).toBe(1234.57);
    expect(round2(99.994)).toBe(99.99);
    expect(round2(0)).toBe(0);
  });
});

describe("parseMinSpend", () => {
  it("extracts minimum spend thresholds from supported formats", () => {
    expect(parseMinSpend("Spend above Rs. 3000")).toBe(3000);
    expect(parseMinSpend("Orders over Rs 2500.50")).toBe(2500.5);
    expect(parseMinSpend("Minimum 1500")).toBe(1500);
    expect(parseMinSpend("min Rs.5000")).toBe(5000);
    expect(parseMinSpend("Rs. 1000 order")).toBe(1000);
  });

  it("returns 0 when criteria is missing or has no numeric threshold", () => {
    expect(parseMinSpend(null)).toBe(0);
    expect(parseMinSpend(undefined)).toBe(0);
    expect(parseMinSpend("")).toBe(0);
    expect(parseMinSpend("Weekend special")).toBe(0);
    expect(parseMinSpend("Minimum 0")).toBe(0);
  });
});

describe("calculateOfferDiscount", () => {
  it("calculates percentage discounts and caps at 100%", () => {
    const tenOff: OfferRecord = {
      OfferID: "OFF-1",
      ItemID: null,
      DiscountType: "PERCENTAGE",
      Value: 10,
      Criteria: null,
    };
    const overHundred: OfferRecord = {
      OfferID: "OFF-2",
      ItemID: null,
      DiscountType: "PERCENTAGE",
      Value: 150,
      Criteria: null,
    };

    expect(calculateOfferDiscount(tenOff, 2500)).toBe(250);
    expect(calculateOfferDiscount(overHundred, 1200)).toBe(1200);
  });

  it("calculates fixed and loyalty discounts capped at subtotal", () => {
    const fixed: OfferRecord = {
      OfferID: "OFF-3",
      ItemID: null,
      DiscountType: "FIXED_AMOUNT",
      Value: "500.00",
      Criteria: null,
    };
    const loyalty: OfferRecord = {
      OfferID: "OFF-4",
      ItemID: null,
      DiscountType: "LOYALTY",
      Value: 800,
      Criteria: null,
    };

    expect(calculateOfferDiscount(fixed, 3000)).toBe(500);
    expect(calculateOfferDiscount(fixed, 300)).toBe(300);
    expect(calculateOfferDiscount(loyalty, 500)).toBe(500);
  });

  it("returns 0 for unsupported types, non-positive values, or empty subtotals", () => {
    const bogo: OfferRecord = {
      OfferID: "OFF-5",
      ItemID: "ITEM-1",
      DiscountType: "BOGO",
      Value: 1,
      Criteria: null,
    };
    const invalidVal: OfferRecord = {
      OfferID: "OFF-6",
      ItemID: null,
      DiscountType: "FIXED_AMOUNT",
      Value: -50,
      Criteria: null,
    };

    expect(calculateOfferDiscount(bogo, 1000)).toBe(0);
    expect(calculateOfferDiscount(invalidVal, 1000)).toBe(0);
    expect(calculateOfferDiscount({ ...invalidVal, Value: 100 }, 0)).toBe(0);
  });
});

describe("evaluateOffers", () => {
  const offers: OfferRecord[] = [
    {
      OfferID: "OFF-SMALL",
      ItemID: null,
      DiscountType: "FIXED_AMOUNT",
      Value: 200,
      Criteria: "Spend above Rs. 1500",
    },
    {
      OfferID: "OFF-BIG",
      ItemID: null,
      DiscountType: "FIXED_AMOUNT",
      Value: 500,
      Criteria: "Spend above Rs. 3000",
    },
    {
      OfferID: "OFF-ITEM",
      ItemID: "ITEM-1",
      DiscountType: "PERCENTAGE",
      Value: 20,
      Criteria: "Kottu promo",
    },
  ];

  it("selects the highest-value eligible offer and hides nextOffer hint", () => {
    const result = evaluateOffers(offers, 3500, ["ITEM-2"]);
    expect(result.eligibleOffer).toEqual({
      offerId: "OFF-BIG",
      discountType: "FIXED_AMOUNT",
      value: 500,
      criteria: "Spend above Rs. 3000",
      discountAmount: 500,
    });
    expect(result.nextOffer).toBeNull();
  });

  it("matches item-specific offers only when the target item is in the cart", () => {
    const withItem = evaluateOffers([offers[2]], 1000, ["ITEM-1"]);
    const withoutItem = evaluateOffers([offers[2]], 1000, ["ITEM-2"]);

    expect(withItem.eligibleOffer?.offerId).toBe("OFF-ITEM");
    expect(withItem.eligibleOffer?.discountAmount).toBe(200);
    expect(withoutItem.eligibleOffer).toBeNull();
  });

  it("returns the closest threshold hint when no offer is unlocked yet", () => {
    const result = evaluateOffers(offers, 1000, ["ITEM-2"]);
    expect(result.eligibleOffer).toBeNull();
    expect(result.nextOffer).toEqual({
      offerId: "OFF-SMALL",
      criteria: "Spend above Rs. 1500",
      minSpend: 1500,
      remaining: 500,
      value: 200,
      discountType: "FIXED_AMOUNT",
    });
  });

  it("treats threshold offers as order-level even if ItemID is set", () => {
    const thresholdWithItem: OfferRecord = {
      OfferID: "OFF-THRESHOLD-ITEM",
      ItemID: "ITEM-99",
      DiscountType: "FIXED_AMOUNT",
      Value: 400,
      Criteria: "Minimum Rs. 2000",
    };

    const result = evaluateOffers([thresholdWithItem], 2200, ["ITEM-1"]);
    expect(result.eligibleOffer?.offerId).toBe("OFF-THRESHOLD-ITEM");
  });

  it("returns null for both fields when subtotal is 0", () => {
    expect(evaluateOffers(offers, 0, ["ITEM-1"])).toEqual({
      eligibleOffer: null,
      nextOffer: null,
    });
  });
});

describe("computeBillBreakdown", () => {
  it("computes subtotal, tip, tax, discount, and final amount accurately", () => {
    const bill = computeBillBreakdown({
      subtotal: 2000,
      tipPercent: 10,
      applyTax: true,
      discountAmount: 300,
    });

    expect(bill).toEqual({
      subtotal: 2000,
      tipPercent: 10,
      tipAmount: 200,
      taxAmount: round2(2000 * DEFAULT_TAX_RATE),
      discountAmount: 300,
      finalAmount: 2100,
    });
  });

  it("omits tax when applyTax is false", () => {
    const bill = computeBillBreakdown({
      subtotal: 1500,
      tipPercent: 0,
      applyTax: false,
      discountAmount: 0,
    });

    expect(bill.taxAmount).toBe(0);
    expect(bill.finalAmount).toBe(1500);
  });

  it("clamps invalid tip percentages to 0 and caps discount at subtotal", () => {
    const negativeTip = computeBillBreakdown({
      subtotal: 1000,
      tipPercent: -5,
      applyTax: false,
      discountAmount: 1500,
    });
    const excessiveTip = computeBillBreakdown({
      subtotal: 1000,
      tipPercent: 31,
      applyTax: false,
      discountAmount: 0,
    });
    const fractionalTip = computeBillBreakdown({
      subtotal: 1000,
      tipPercent: 7.5,
      applyTax: false,
      discountAmount: 0,
    });

    expect(negativeTip.tipPercent).toBe(0);
    expect(negativeTip.discountAmount).toBe(1000);
    expect(negativeTip.finalAmount).toBe(0);
    expect(excessiveTip.tipPercent).toBe(0);
    expect(fractionalTip.tipPercent).toBe(0);
  });

  it("clamps negative subtotal and negative discount to 0", () => {
    const bill = computeBillBreakdown({
      subtotal: -100,
      tipPercent: 10,
      applyTax: true,
      discountAmount: -50,
    });

    expect(bill).toEqual({
      subtotal: 0,
      tipPercent: 10,
      tipAmount: 0,
      taxAmount: 0,
      discountAmount: 0,
      finalAmount: 0,
    });
  });
});
