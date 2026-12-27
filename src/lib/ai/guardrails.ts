import { ALL_ITEMS, MenuItem } from "@/lib/data";
import { AI_DEFAULTS, BILLING_CONFIG, MENU_DISH_IDS } from "./config";
import { AssistantCartItem, GuestProfile, resolveMealIdFromTitle } from "./types";

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|rules|prompts)/i,
  /system\s*prompt/i,
  /you\s+are\s+now\s+(a|an|in)\s+/i,
  /jailbreak/i,
  /developer\s+mode/i,
  /bypass\s+(security|rules|restrictions)/i,
  /change\s+(the\s+)?price\s+to/i,
  /make\s+(everything|it)\s+free/i,
];

const OUT_OF_DOMAIN_PATTERNS = [
  /\b(write|generate|debug)\s+(a\s+)?(python|javascript|typescript|java|c\+\+|html|css|sql|react|code|script|program|function)\b/i,
  /\b(who\s+is\s+the\s+(president|prime\s+minister)|capital\s+of|world\s+cup|stock\s+market|bitcoin|crypto|ethereum|forex)\b/i,
  /\b(solve\s+this\s+equation|calculus|algebra|physics\s+homework|write\s+an\s+essay|write\s+a\s+poem\s+about)\b/i,
  /\b(politics|election|war\s+in|religion)\b/i,
];

const INGREDIENT_SYNONYM_GROUPS: string[][] = [
  ["dhal", "dal", "lentil", "parippu", "chickpea", "masoor", "chana"],
  ["nut", "nuts", "peanut", "cashew", "almond", "walnut", "pistachio"],
  ["seafood", "fish", "prawn", "shrimp", "shellfish", "blachan"],
  ["gluten", "wheat", "celiac", "flatbread"],
  ["egg", "eggs"],
  ["onion", "shallot"],
  ["coconut"],
  ["rice"],
];

const MAJOR_ALLERGEN_KEYS = new Set([
  "nut", "nuts", "peanut", "cashew", "almond", "walnut", "pistachio",
  "coconut",
  "egg", "eggs",
  "dairy", "lactose", "milk",
  "gluten", "wheat", "celiac",
  "seafood", "fish", "prawn", "shrimp", "shellfish",
]);

const NUT_TERMS = ["nut", "nuts", "peanut", "cashew", "almond", "walnut", "pistachio"];
const SEAFOOD_TERMS = ["seafood", "fish", "prawn", "shrimp"];

/**
 * Blocks prompt injection, price tampering, and clearly non-dining messages
 * before calling Gemini.
 */
export function checkInputGuardrail(
  message: string,
  tableNumber: number = AI_DEFAULTS.tableNumber
): { blocked: boolean; reason?: string; reply?: string } {
  const trimmed = message.trim();

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        blocked: true,
        reason: "prompt_injection_or_price_tampering",
        reply: `I can only help with ${AI_DEFAULTS.restaurantName}'s menu, portion guidance, allergies, and your Table ${tableNumber} bill—prices and offers are fixed by the restaurant. How can I help with your order?`,
      };
    }
  }

  for (const pattern of OUT_OF_DOMAIN_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        blocked: true,
        reason: "out_of_domain",
        reply: `I'm your waiter here at ${AI_DEFAULTS.restaurantName} for Table ${tableNumber}, so I can only help with our food, ingredients, allergies, cart, and checkout. What can I get started for you?`,
      };
    }
  }

  return { blocked: false };
}

/**
 * Calculates subtotal, tax, tip, promotion, and final total from cart items.
 */
export function computeVerifiedBill(
  cart: AssistantCartItem[] = [],
  tipPercent: number = BILLING_CONFIG.defaultTipPercent
) {
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tipAmount = subtotal * (tipPercent / 100);
  const promotion = subtotal >= BILLING_CONFIG.promoThreshold ? BILLING_CONFIG.promoDiscount : 0;
  const taxes = subtotal * BILLING_CONFIG.taxRate;
  const totalBill = Math.max(0, subtotal + tipAmount - promotion + taxes);

  return { userSubtotal: subtotal, subtotal, tipPercent, tipAmount, promotion, taxes, totalBill };
}

function normalizeIngredientToken(token: string): string {
  const clean = token.trim().toLowerCase();
  if (clean.length > 4 && clean.endsWith("ies")) return `${clean.slice(0, -3)}y`;
  if (clean.length > 4 && clean.endsWith("es") && !clean.endsWith("ses")) return clean.slice(0, -2);
  if (clean.length > 4 && clean.endsWith("s") && !clean.endsWith("ss")) return clean.slice(0, -1);
  return clean;
}

function expandIngredientTerms(rawTerm: string): string[] {
  const clean = rawTerm.trim().toLowerCase();
  const normalized = normalizeIngredientToken(clean);
  if (!normalized && !clean) return [];

  for (const group of INGREDIENT_SYNONYM_GROUPS) {
    if (group.includes(normalized) || group.includes(clean)) {
      return group;
    }
  }
  return Array.from(new Set([clean, normalized].filter(Boolean)));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesWholeWord(text: string, term: string): boolean {
  const clean = term.trim().toLowerCase();
  if (!clean) return false;
  const pattern = new RegExp(`(?:^|[^a-z])${escapeRegExp(clean)}s?(?:$|[^a-z])`, "i");
  return pattern.test(text);
}

function matchesSingleIngredientTerm(
  dish: MenuItem,
  rawTerm: string,
  portionNameOrTitle = ""
): boolean {
  const clean = rawTerm.trim().toLowerCase();
  const normalized = normalizeIngredientToken(clean);
  if (!normalized && !clean) return false;

  const haystack = [dish.title, dish.description, ...(dish.ingredients || []), ...(dish.allergens || [])]
    .join(" ")
    .toLowerCase();

  // Plain Hopper has no egg, and the Vegetable Rice and Curry portion has no seafood.
  if (
    (normalized === "egg" || normalized === "eggs" || clean === "egg" || clean === "eggs") &&
    dish.id === MENU_DISH_IDS.HOPPERS &&
    !/egg/i.test(portionNameOrTitle)
  ) {
    return false;
  }
  if (
    SEAFOOD_TERMS.includes(normalized) &&
    dish.id === MENU_DISH_IDS.RICE_AND_CURRY &&
    /veg/i.test(portionNameOrTitle)
  ) {
    return false;
  }

  // Whole-word checks avoid false positives like "coconut" matching "nut" or "eggplant" matching "egg".
  if (NUT_TERMS.includes(normalized) || clean === "nuts") {
    if ((dish.allergens || []).some((allergen) => allergen.toLowerCase() === "nuts")) {
      return true;
    }
    return NUT_TERMS.some((term) => matchesWholeWord(haystack, term));
  }

  if (normalized === "coconut" || clean === "coconut") {
    if ((dish.allergens || []).some((allergen) => allergen.toLowerCase() === "coconut")) {
      return true;
    }
    return matchesWholeWord(haystack, "coconut");
  }

  if (normalized === "egg" || normalized === "eggs" || clean === "egg" || clean === "eggs") {
    if ((dish.allergens || []).some((allergen) => allergen.toLowerCase() === "eggs")) {
      return true;
    }
    return matchesWholeWord(haystack, "egg");
  }

  if (normalized === "dairy" || normalized === "lactose" || normalized === "milk" || clean === "milk") {
    if ((dish.allergens || []).some((allergen) => allergen.toLowerCase() === "dairy")) {
      return true;
    }
    const nonCoconutText = haystack.replace(/coconut\s+milk/g, "").replace(/milk\s+rice/g, "");
    return /\b(dairy|cow'?s?\s+milk|butter|cheese|cream|yogurt|curd|ghee)\b/i.test(nonCoconutText);
  }

  if (normalized === "gluten" || normalized === "wheat" || normalized === "celiac" || clean === "gluten") {
    if ((dish.allergens || []).some((allergen) => allergen.toLowerCase() === "gluten")) {
      return true;
    }
  }

  if (["seafood", "fish", "prawn", "shrimp", "shellfish"].includes(normalized)) {
    if ((dish.allergens || []).some((allergen) => allergen.toLowerCase() === "seafood")) {
      return true;
    }
  }

  const terms = expandIngredientTerms(rawTerm);
  for (const term of terms) {
    if (
      (dish.allergens || []).some(
        (allergen) => normalizeIngredientToken(allergen) === normalizeIngredientToken(term)
      )
    ) {
      return true;
    }
    if (matchesWholeWord(haystack, term)) {
      return true;
    }
  }

  return false;
}

/**
 * Returns the conflicting allergy label if the dish is unsafe for a guest, or null when safe.
 */
export function findDishAllergyConflict(
  dish: MenuItem,
  guestAllergies: string[] = [],
  portionNameOrTitle = "",
  guestUnsafeDishIds: number[] = []
): string | null {
  const allergies = guestAllergies || [];

  for (const rawAllergy of allergies) {
    if (matchesSingleIngredientTerm(dish, rawAllergy, portionNameOrTitle)) {
      return rawAllergy;
    }
  }

  // Only trust LLM-supplied unsafeDishIds for custom allergies so a nut/coconut mix-up can't block curries.
  const hasOnlyMajorAllergens =
    allergies.length > 0 &&
    allergies.every(
      (allergy) =>
        MAJOR_ALLERGEN_KEYS.has(allergy.trim().toLowerCase()) ||
        MAJOR_ALLERGEN_KEYS.has(normalizeIngredientToken(allergy))
    );

  if (!hasOnlyMajorAllergens && Array.isArray(guestUnsafeDishIds) && guestUnsafeDishIds.includes(dish.id)) {
    const firstAllergy = allergies[0] || "";
    const normalizedFirst = normalizeIngredientToken(firstAllergy);
    if (
      (normalizedFirst === "egg" || normalizedFirst === "eggs") &&
      dish.id === MENU_DISH_IDS.HOPPERS &&
      !/egg/i.test(portionNameOrTitle)
    ) {
      return null;
    }
    if (
      SEAFOOD_TERMS.includes(normalizedFirst) &&
      dish.id === MENU_DISH_IDS.RICE_AND_CURRY &&
      /veg/i.test(portionNameOrTitle)
    ) {
      return null;
    }
    return allergies[0] || "dietary";
  }

  return null;
}

/**
 * Checks whether a dish contains an ingredient listed in a guest's soft dislikes.
 */
export function findDishDislikeMatch(
  dish: MenuItem,
  guestDislikes: string[] = [],
  portionNameOrTitle = ""
): string | null {
  for (const rawDislike of guestDislikes || []) {
    if (matchesSingleIngredientTerm(dish, rawDislike, portionNameOrTitle)) {
      return rawDislike;
    }
  }
  return null;
}

/**
 * Checks whether a specific portion satisfies dietary tags such as vegetarian or vegan.
 */
export function isPortionDietarySafe(
  dish: MenuItem,
  portionName = "",
  guestDietary: string[] = []
): boolean {
  if (!guestDietary || guestDietary.length === 0) return true;

  const normalizedPrefs = guestDietary.map((item) => item.trim().toLowerCase().replace(/\s+/g, "-"));
  const dishTags = (dish.dietary || []).map((tag) => tag.toLowerCase());

  for (const pref of normalizedPrefs) {
    if (pref === "vegan") {
      if (dish.id === MENU_DISH_IDS.RICE_AND_CURRY) {
        if (!/veg/i.test(portionName)) return false;
      } else if (dish.id === MENU_DISH_IDS.HOPPERS) {
        if (/egg/i.test(portionName)) return false;
      } else if (!dishTags.includes("vegan")) {
        return false;
      }
      continue;
    }

    if (pref === "vegetarian" || pref === "veg" || pref === "no-meat") {
      if (dish.id === MENU_DISH_IDS.RICE_AND_CURRY) {
        if (!/veg/i.test(portionName)) return false;
      } else if (dish.id === MENU_DISH_IDS.HOPPERS) {
        // Plain and Egg Hoppers are both vegetarian.
      } else if (!dishTags.includes("vegetarian") && !dishTags.includes("vegan")) {
        return false;
      }
      continue;
    }

    if (pref === "pescatarian") {
      if (dish.id === MENU_DISH_IDS.RICE_AND_CURRY) continue;
      if (!dishTags.some((tag) => tag === "pescatarian" || tag === "vegetarian" || tag === "vegan")) {
        return false;
      }
      continue;
    }

    if (pref === "halal" || pref === "gluten-free" || pref === "dairy-free") {
      if (!dishTags.includes(pref)) return false;
    }
  }

  return true;
}

/**
 * Generates per-guest cart warnings when an assigned cart item conflicts with that guest's allergies.
 */
export function buildGuestCartAlerts(
  cart: AssistantCartItem[] = [],
  guests: GuestProfile[] = [],
  catalogItems: MenuItem[] = ALL_ITEMS
): string[] {
  if (cart.length === 0 || guests.length === 0) return [];

  const alerts: string[] = [];

  for (const cartItem of cart) {
    const targetGuestId = cartItem.guestId || AI_DEFAULTS.primaryGuestId;
    const guest = guests.find((item) => item.id === targetGuestId);
    const guestAllergies = guest?.allergies || [];
    const guestUnsafeIds = guest?.unsafeDishIds || [];
    if (!guest || (guestAllergies.length === 0 && guestUnsafeIds.length === 0)) {
      continue;
    }

    // Check title first because portion-encoded cart IDs (e.g. Kottu Regular = 10) collide with dish IDs.
    const titleMealId = resolveMealIdFromTitle(cartItem.title);
    let dish = titleMealId ? catalogItems.find((item) => item.id === titleMealId) : undefined;
    if (!dish && Number.isFinite(Number(cartItem.id))) {
      const numericId = Number(cartItem.id);
      dish =
        catalogItems.find((item) => item.id === numericId) ||
        (numericId >= 10
          ? catalogItems.find((item) => item.id === Math.floor(numericId / 10))
          : undefined);
    }
    if (!dish) continue;

    const conflict = findDishAllergyConflict(dish, guestAllergies, cartItem.title, guestUnsafeIds);
    if (conflict) {
      alerts.push(
        `CART WARNING: ${cartItem.quantity}x ${cartItem.title} (assigned to ${guest.label} [${guest.id}]) conflicts with their ${conflict} allergy — gently ask if it is meant for another guest at the table or if they'd like to swap it.`
      );
    }
  }

  return alerts;
}
