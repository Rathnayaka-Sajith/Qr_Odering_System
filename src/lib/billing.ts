import { MAX_TIP_PERCENT } from "@/lib/customer-config";

/** Default tax rate applied when `applyTax` is enabled during checkout (10%). */
export const DEFAULT_TAX_RATE = 0.1;

export interface OfferRecord {
  OfferID: string;
  ItemID: string | null;
  DiscountType: "PERCENTAGE" | "FIXED_AMOUNT" | "BOGO" | "LOYALTY";
  Value: { toString(): string } | number;
  Criteria: string | null;
}

export interface EvaluatedOffer {
  offerId: string;
  discountType: string;
  value: number;
  criteria: string | null;
  discountAmount: number;
}

export interface NextOfferHint {
  offerId: string;
  criteria: string | null;
  minSpend: number;
  remaining: number;
  value: number;
  discountType: string;
}

/** Rounds a numeric amount to two decimal places using epsilon-safe rounding. */
export function round2(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Extracts a numeric minimum spend threshold from an offer's criteria text
 * (e.g., `"Spend above Rs. 3000"` -> `3000`). Returns `0` when absent/invalid.
 */
export function parseMinSpend(criteria: string | null | undefined): number {
  if (!criteria) return 0;
  const match = criteria.match(/(?:above|over|min(?:imum)?|Rs\.?)\s*(?:Rs\.?\s*)?(\d+(?:\.\d+)?)/i);
  if (!match) return 0;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/**
 * Calculates the discount amount for an offer against the given subtotal.
 * Caps percentage discounts at 100% and fixed/loyalty discounts at `subtotal`.
 */
export function calculateOfferDiscount(
  offer: OfferRecord,
  subtotal: number
): number {
  const val = Number(offer.Value);
  if (!Number.isFinite(val) || val <= 0 || subtotal <= 0) return 0;

  if (offer.DiscountType === "PERCENTAGE") {
    return round2(Math.min(subtotal, subtotal * (Math.min(100, val) / 100)));
  }
  if (offer.DiscountType === "FIXED_AMOUNT" || offer.DiscountType === "LOYALTY") {
    return round2(Math.min(subtotal, val));
  }
  return 0;
}

/**
 * Evaluates available offers for a cart subtotal and item list.
 * Returns the highest-value eligible offer or the closest threshold hint.
 */
export function evaluateOffers(
  offers: OfferRecord[],
  subtotal: number,
  itemIds: string[]
): { eligibleOffer: EvaluatedOffer | null; nextOffer: NextOfferHint | null } {
  let best: EvaluatedOffer | null = null;
  let nextHint: NextOfferHint | null = null;
  const itemSet = new Set(itemIds);

  for (const offer of offers) {
    const minSpend = parseMinSpend(offer.Criteria);
    // If the offer has a minSpend threshold, treat it as an order-level threshold promo;
    // otherwise if ItemID is set, require that item to be in the cart.
    const itemSatisfied = !offer.ItemID || minSpend > 0 || itemSet.has(offer.ItemID);

    if (itemSatisfied && subtotal >= minSpend && subtotal > 0) {
      const discountAmount = calculateOfferDiscount(offer, subtotal);
      if (discountAmount > 0 && (!best || discountAmount > best.discountAmount)) {
        best = {
          offerId: offer.OfferID,
          discountType: offer.DiscountType,
          value: Number(offer.Value),
          criteria: offer.Criteria,
          discountAmount,
        };
      }
    } else if (minSpend > subtotal && subtotal > 0) {
      const remaining = round2(minSpend - subtotal);
      if (!nextHint || remaining < nextHint.remaining) {
        nextHint = {
          offerId: offer.OfferID,
          criteria: offer.Criteria,
          minSpend,
          remaining,
          value: Number(offer.Value),
          discountType: offer.DiscountType,
        };
      }
    }
  }

  return { eligibleOffer: best, nextOffer: best ? null : nextHint };
}

/**
 * Computes the complete bill breakdown (tip, tax, clamped discount, and final total).
 * Invalid or out-of-range tip percentages safely fall back to `0`.
 */
export function computeBillBreakdown(input: {
  subtotal: number;
  tipPercent: number;
  applyTax: boolean;
  discountAmount: number;
}) {
  const subtotal = round2(Math.max(0, input.subtotal));
  const safeTipPercent =
    Number.isInteger(input.tipPercent) &&
    input.tipPercent >= 0 &&
    input.tipPercent <= MAX_TIP_PERCENT
      ? input.tipPercent
      : 0;
  const tipAmount = round2(subtotal * (safeTipPercent / 100));
  const taxAmount = input.applyTax ? round2(subtotal * DEFAULT_TAX_RATE) : 0;
  const discountAmount = round2(Math.min(subtotal, Math.max(0, input.discountAmount)));
  const finalAmount = round2(Math.max(0, subtotal + tipAmount + taxAmount - discountAmount));

  return {
    subtotal,
    tipPercent: safeTipPercent,
    tipAmount,
    taxAmount,
    discountAmount,
    finalAmount,
  };
}
