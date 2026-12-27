import { ALL_ITEMS } from "@/lib/data";
import { LiveCatalog } from "./catalog";
import { AI_DEFAULTS, AI_LIMITS, MENU_DISH_IDS } from "./config";
import { findDishAllergyConflict, isPortionDietarySafe } from "./guardrails";
import { LLMJsonOutput } from "./provider";
import { AddToCartActionItem, AssistantAction, GuestProfile } from "./types";

export interface ValidatedActionResult {
  action?: AssistantAction;
  syncedReply: string;
  heldPendingOrder?: string;
}

/**
 * Validates LLM cart/navigation actions against live stock, portions, allergies,
 * and dietary rules, rewriting the reply whenever items are blocked or added silently.
 */
export function validateAndSyncClientAction(
  rawAction: LLMJsonOutput["clientAction"],
  originalReply: string,
  catalog: LiveCatalog,
  guests: GuestProfile[],
  defaultGuestId: string
): ValidatedActionResult {
  if (!rawAction || !rawAction.type || rawAction.type === "NONE") {
    return { action: undefined, syncedReply: originalReply };
  }

  if (rawAction.type === "NAVIGATE" && rawAction.route) {
    return {
      action: { type: "NAVIGATE", route: rawAction.route },
      syncedReply: originalReply,
    };
  }

  if (rawAction.type !== "ADD_TO_CART") {
    return { action: undefined, syncedReply: originalReply };
  }

  const candidateItems: AddToCartActionItem[] =
    Array.isArray(rawAction.items) && rawAction.items.length > 0
      ? rawAction.items
      : rawAction.mealId
        ? [
            {
              mealId: Number(rawAction.mealId),
              portionIdx: rawAction.portionIdx,
              quantity: rawAction.quantity,
              guestId: rawAction.guestId,
            },
          ]
        : [];

  const validItems: AddToCartActionItem[] = [];
  const otherRejectedReasons: string[] = [];
  let heldPendingOrder: string | undefined;
  const groupedAllergyBlocks = new Map<
    string,
    { titles: string[]; guestLabel: string; conflict: string; hint: string }
  >();

  for (const candidate of candidateItems) {
    const meal = catalog.availableItems.find((item) => item.id === Number(candidate.mealId));
    if (!meal) {
      const staticMatch = ALL_ITEMS.find((item) => item.id === Number(candidate.mealId));
      const isSoldOut =
        staticMatch &&
        catalog.soldOutTitles.some((title) => title.toLowerCase() === staticMatch.title.toLowerCase());
      otherRejectedReasons.push(
        isSoldOut ? `${staticMatch.title} is currently sold out` : "that menu item is unavailable right now"
      );
      continue;
    }

    const hasExplicitPortion =
      candidate.portionIdx !== undefined &&
      candidate.portionIdx !== null &&
      Number.isInteger(Number(candidate.portionIdx));

    // Hold size-choice Kottu Roti until the guest chooses Regular or Large.
    if (meal.id === MENU_DISH_IDS.KOTTU_ROTI && meal.portions.length > 1 && !hasExplicitPortion) {
      heldPendingOrder = `${meal.title} (choosing Regular vs Large)`;
      otherRejectedReasons.push(
        `for ${meal.title}, would you like ${meal.portions[0].name} (Rs.${meal.portions[0].price}) or ${meal.portions[1].name} (Rs.${meal.portions[1].price})?`
      );
      continue;
    }

    const portionIdx = Math.max(0, Math.min(meal.portions.length - 1, Number(candidate.portionIdx || 0)));
    const portion = meal.portions[portionIdx] || meal.portions[0];
    const targetGuestId = candidate.guestId?.trim() || defaultGuestId;
    const targetGuest = guests.find((guest) => guest.id === targetGuestId);
    const targetAllergies = targetGuest?.allergies || [];
    const targetUnsafeIds = targetGuest?.unsafeDishIds || [];

    // Hard-block ADD_TO_CART only for allergies (dislikes remain soft suggestions).
    if (targetGuest && (targetAllergies.length > 0 || targetUnsafeIds.length > 0)) {
      const conflict = findDishAllergyConflict(meal, targetAllergies, portion.name, targetUnsafeIds);
      if (conflict) {
        const otherSafeGuest = guests.find(
          (guest) =>
            guest.id !== targetGuest.id &&
            !findDishAllergyConflict(meal, guest.allergies || [], portion.name, guest.unsafeDishIds || [])
        );
        const hint = otherSafeGuest
          ? `—reply 'for ${otherSafeGuest.label}' if it's for them`
          : guests.length === 1
            ? `—reply 'for ${AI_DEFAULTS.secondaryGuestLabel}' if it's for your friend`
            : "";

        const groupKey = `${targetGuest.id}::${conflict}::${hint}`;
        const existingGroup = groupedAllergyBlocks.get(groupKey);
        if (existingGroup) {
          if (!existingGroup.titles.includes(meal.title)) {
            existingGroup.titles.push(meal.title);
          }
        } else {
          groupedAllergyBlocks.set(groupKey, {
            titles: [meal.title],
            guestLabel: targetGuest.label,
            conflict,
            hint,
          });
        }
        continue;
      }
    }

    const targetDietary = targetGuest?.dietary || [];
    if (targetGuest && targetDietary.length > 0 && !isPortionDietarySafe(meal, portion.name, targetDietary)) {
      // Auto-switch Rice and Curry to Vegetable (portion 0) for vegetarian/vegan guests.
      if (
        meal.id === MENU_DISH_IDS.RICE_AND_CURRY &&
        portionIdx !== 0 &&
        isPortionDietarySafe(meal, meal.portions[0].name, targetDietary)
      ) {
        const quantity = Math.max(1, Math.min(AI_LIMITS.maxCartItemQuantity, Number(candidate.quantity || 1)));
        validItems.push({ mealId: meal.id, portionIdx: 0, quantity, guestId: targetGuestId });
        continue;
      }
      otherRejectedReasons.push(
        `${meal.title} (${portion.name}) does not match ${targetGuest.label}'s ${targetDietary.join("/")} preference`
      );
      continue;
    }

    const quantity = Math.max(1, Math.min(AI_LIMITS.maxCartItemQuantity, Number(candidate.quantity || 1)));
    validItems.push({ mealId: meal.id, portionIdx, quantity, guestId: targetGuestId });
  }

  const groupedAllergyReasons = Array.from(groupedAllergyBlocks.values()).map((group) => {
    const joinedTitles =
      group.titles.length === 1
        ? group.titles[0]
        : group.titles.length === 2
          ? `${group.titles[0]} or ${group.titles[1]}`
          : `${group.titles.slice(0, -1).join(", ")}, or ${group.titles[group.titles.length - 1]}`;
    return `I didn't add ${joinedTitles} yet because ${group.guestLabel} has a ${group.conflict} allergy${group.hint}`;
  });

  const rejectedReasons = [...groupedAllergyReasons, ...otherRejectedReasons];

  if (rejectedReasons.length > 0) {
    if (validItems.length === 0) {
      const joined = rejectedReasons.join(". ");
      return {
        action: undefined,
        syncedReply: /[.?!]$/.test(joined) ? joined : `${joined}.`,
        heldPendingOrder,
      };
    }

    const addedNames = validItems
      .map((item) => {
        const meal = catalog.availableItems.find((entry) => entry.id === item.mealId)!;
        const portion = meal.portions[item.portionIdx || 0] || meal.portions[0];
        return `${item.quantity}x ${meal.title} (${portion.name})`;
      })
      .join(" and ");
    const joined = rejectedReasons.join("; ");
    const suffix = /[.?!]$/.test(joined) ? joined : `${joined}.`;

    return {
      action: {
        type: "ADD_TO_CART",
        mealId: validItems[0].mealId,
        portionIdx: validItems[0].portionIdx,
        quantity: validItems[0].quantity,
        guestId: validItems[0].guestId,
        items: validItems,
      },
      syncedReply: `I added ${addedNames} to your cart, however ${suffix}`,
      heldPendingOrder,
    };
  }

  if (validItems.length === 0) {
    return { action: undefined, syncedReply: originalReply };
  }

  const verifiedSummary = validItems
    .map((item) => {
      const meal = catalog.availableItems.find((entry) => entry.id === item.mealId)!;
      const portion = meal.portions[item.portionIdx || 0] || meal.portions[0];
      const quantity = item.quantity || 1;
      const portionLabel = meal.portions.length > 1 ? ` (${portion.name})` : "";
      return `${quantity}x ${meal.title}${portionLabel} — Rs.${(portion.price * quantity).toFixed(0)}`;
    })
    .join(", ");

  const firstTitleLower = catalog.availableItems
    .find((item) => item.id === validItems[0].mealId)!
    .title.toLowerCase();
  const replyMentionsItem = originalReply.toLowerCase().includes(firstTitleLower);

  return {
    action: {
      type: "ADD_TO_CART",
      mealId: validItems[0].mealId,
      portionIdx: validItems[0].portionIdx,
      quantity: validItems[0].quantity,
      guestId: validItems[0].guestId,
      items: validItems,
    },
    syncedReply: replyMentionsItem
      ? originalReply
      : `Added to your cart: ${verifiedSummary}. Would you like to add anything else or review your order?`,
  };
}
