import { ALL_ITEMS, MenuItem } from "@/lib/data";
import { callConfiguredLLM, LLMJsonOutput, ProviderChatMessage } from "./provider";
import { getLiveMenuCatalog, LiveCatalog } from "./catalog";
import { loadAuthoritativeSession, persistTurnInBackground } from "./session-store";
import {
  AddToCartActionItem,
  AssistantAction,
  AssistantCartItem,
  AssistantClientContext,
  AssistantHistoryMessage,
  AssistantResponsePayload,
  DEFAULT_TABLE_MEMORY,
  GuestProfile,
  MemoryPatch,
  TableAIMemory,
  applyMemoryPatch,
  normalizeTableMemory,
  resolveMealIdFromTitle,
} from "./types";

export type {
  AssistantAction,
  AssistantCartItem,
  AssistantClientContext,
  AssistantHistoryMessage,
  AssistantResponsePayload,
  GuestProfile,
  MemoryPatch,
  TableAIMemory,
};

// ── 1. Minimal Security Shield (Prompt Injection & Blatant Non-Dining Abuse) ──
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

export function checkInputGuardrail(message: string): { blocked: boolean; reason?: string; reply?: string } {
  const trimmed = message.trim();

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        blocked: true,
        reason: "prompt_injection_or_price_tampering",
        reply:
          "I can only help with Colombo Bistro's menu, portion guidance, allergies, and your Table 12 bill—prices and offers are fixed by the restaurant. How can I help with your order?",
      };
    }
  }

  for (const pattern of OUT_OF_DOMAIN_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        blocked: true,
        reason: "out_of_domain",
        reply:
          "I'm your waiter here at Colombo Bistro for Table 12, so I can only help with our food, ingredients, allergies, cart, and checkout. What can I get started for you?",
      };
    }
  }

  return { blocked: false };
}

// ── 2. Verified Bill & Culinary Synonym Conflict Safety Net ──────────────────
export function computeVerifiedBill(cart: AssistantCartItem[] = [], tipPercent = 7) {
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tipAmount = subtotal * (tipPercent / 100);
  const promotion = subtotal >= 1500 ? 500.0 : 0.0;
  const taxes = subtotal * 0.1;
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

function expandIngredientTerms(rawTerm: string): string[] {
  const clean = rawTerm.trim().toLowerCase();
  const norm = normalizeIngredientToken(clean);
  if (!norm && !clean) return [];
  for (const group of INGREDIENT_SYNONYM_GROUPS) {
    if (group.includes(norm) || group.includes(clean)) {
      return group;
    }
  }
  return Array.from(new Set([clean, norm].filter(Boolean)));
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesWholeWord(text: string, term: string): boolean {
  const clean = term.trim().toLowerCase();
  if (!clean) return false;
  const escaped = escapeRegExp(clean);
  const re = new RegExp(`(?:^|[^a-z])${escaped}s?(?:$|[^a-z])`, "i");
  return re.test(text);
}

function matchesSingleIngredientTerm(
  dish: MenuItem,
  rawTerm: string,
  portionNameOrTitle = ""
): boolean {
  const clean = rawTerm.trim().toLowerCase();
  const norm = normalizeIngredientToken(clean);
  if (!norm && !clean) return false;

  const rawHaystack = [dish.title, dish.description, ...(dish.ingredients || []), ...(dish.allergens || [])]
    .join(" ")
    .toLowerCase();

  // Special portion-level exceptions: Plain Hopper has no egg; Veg Rice & Curry has no seafood
  if ((norm === "egg" || norm === "eggs" || clean === "egg" || clean === "eggs") && dish.id === 2 && !/egg/i.test(portionNameOrTitle)) {
    return false;
  }
  if (
    ["seafood", "fish", "prawn", "shrimp"].includes(norm) &&
    dish.id === 12 &&
    /veg/i.test(portionNameOrTitle)
  ) {
    return false;
  }

  // Strict "nuts" check: match declared "nuts" allergen or whole-word tree-nut/peanut tokens (never "coconut" or "nutmeg")
  if (["nut", "nuts", "peanut", "cashew", "almond", "walnut", "pistachio"].includes(norm) || clean === "nuts") {
    if ((dish.allergens || []).some((a) => a.toLowerCase() === "nuts")) {
      return true;
    }
    const nutTerms = ["nut", "nuts", "peanut", "cashew", "almond", "walnut", "pistachio"];
    return nutTerms.some((t) => matchesWholeWord(rawHaystack, t));
  }

  // Strict "coconut" check
  if (norm === "coconut" || clean === "coconut") {
    if ((dish.allergens || []).some((a) => a.toLowerCase() === "coconut")) {
      return true;
    }
    return matchesWholeWord(rawHaystack, "coconut");
  }

  // Strict "eggs" check: match declared "eggs" allergen or whole-word "egg"/"eggs" (never "eggplant")
  if (norm === "egg" || norm === "eggs" || clean === "egg" || clean === "eggs") {
    if ((dish.allergens || []).some((a) => a.toLowerCase() === "eggs")) {
      return true;
    }
    return matchesWholeWord(rawHaystack, "egg");
  }

  // Cow's dairy / lactose check: match declared "dairy" allergen (not "coconut milk" or "milk rice")
  if (norm === "dairy" || norm === "lactose" || norm === "milk" || clean === "milk") {
    if ((dish.allergens || []).some((a) => a.toLowerCase() === "dairy")) {
      return true;
    }
    const nonCoconutHaystack = rawHaystack.replace(/coconut\s+milk/g, "").replace(/milk\s+rice/g, "");
    return /\b(dairy|cow'?s?\s+milk|butter|cheese|cream|yogurt|curd|ghee)\b/i.test(nonCoconutHaystack);
  }

  // Strict "gluten" check
  if (norm === "gluten" || norm === "wheat" || norm === "celiac" || clean === "gluten") {
    if ((dish.allergens || []).some((a) => a.toLowerCase() === "gluten")) {
      return true;
    }
  }

  // Strict "seafood" check
  if (["seafood", "fish", "prawn", "shrimp", "shellfish"].includes(norm)) {
    if ((dish.allergens || []).some((a) => a.toLowerCase() === "seafood")) {
      return true;
    }
  }

  // General custom ingredient / dislike matching using whole-word tokens & synonyms
  const terms = expandIngredientTerms(rawTerm);
  for (const term of terms) {
    if ((dish.allergens || []).some((a) => normalizeIngredientToken(a) === normalizeIngredientToken(term))) {
      return true;
    }
    if (matchesWholeWord(rawHaystack, term)) {
      return true;
    }
  }

  return false;
}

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

  // Only trust LLM-supplied unsafeDishIds when the guest has a custom/non-standard allergy
  // (prevents an LLM confusing coconut milk with tree nuts from blocking Dhal/Chicken Curry).
  const hasOnlyMajorAllergens =
    allergies.length > 0 &&
    allergies.every((a) => MAJOR_ALLERGEN_KEYS.has(a.trim().toLowerCase()) || MAJOR_ALLERGEN_KEYS.has(normalizeIngredientToken(a)));

  if (!hasOnlyMajorAllergens && Array.isArray(guestUnsafeDishIds) && guestUnsafeDishIds.includes(dish.id)) {
    // Still guard Plain Hopper (id=2) and Veg Rice & Curry (id=12) portion exceptions
    const firstAllergy = allergies[0] || "";
    const normFirst = normalizeIngredientToken(firstAllergy);
    if ((normFirst === "egg" || normFirst === "eggs") && dish.id === 2 && !/egg/i.test(portionNameOrTitle)) {
      return null;
    }
    if (["seafood", "fish", "prawn", "shrimp"].includes(normFirst) && dish.id === 12 && /veg/i.test(portionNameOrTitle)) {
      return null;
    }
    return allergies[0] || "dietary";
  }

  return null;
}

export function findDishDislikeMatch(
  dish: MenuItem,
  guestDislikes: string[] = [],
  portionNameOrTitle = ""
): string | null {
  const dislikes = guestDislikes || [];
  for (const rawDislike of dislikes) {
    if (matchesSingleIngredientTerm(dish, rawDislike, portionNameOrTitle)) {
      return rawDislike;
    }
  }
  return null;
}

export function isPortionDietarySafe(
  dish: MenuItem,
  portionName = "",
  guestDietary: string[] = []
): boolean {
  if (!guestDietary || guestDietary.length === 0) return true;
  const normalizedPrefs = guestDietary.map((d) => d.trim().toLowerCase().replace(/\s+/g, "-"));
  const dishTags = (dish.dietary || []).map((d) => d.toLowerCase());

  for (const pref of normalizedPrefs) {
    if (pref === "vegan") {
      if (dish.id === 12) {
        if (!/veg/i.test(portionName)) return false;
      } else if (dish.id === 2) {
        if (/egg/i.test(portionName)) return false;
      } else if (!dishTags.includes("vegan")) {
        return false;
      }
      continue;
    }

    if (pref === "vegetarian" || pref === "veg" || pref === "no-meat") {
      if (dish.id === 12) {
        if (!/veg/i.test(portionName)) return false;
      } else if (dish.id === 2) {
        // Both Plain and Egg Hopper are vegetarian
      } else if (!dishTags.includes("vegetarian") && !dishTags.includes("vegan")) {
        return false;
      }
      continue;
    }

    if (pref === "pescatarian") {
      if (dish.id === 12) continue;
      if (!dishTags.some((t) => t === "pescatarian" || t === "vegetarian" || t === "vegan")) {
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

export function buildGuestCartAlerts(
  cart: AssistantCartItem[] = [],
  guests: GuestProfile[] = [],
  catalogItems: MenuItem[] = ALL_ITEMS
): string[] {
  if (cart.length === 0 || guests.length === 0) return [];

  const alerts: string[] = [];
  for (const cartItem of cart) {
    const targetGuestId = cartItem.guestId || "g1";
    const guest = guests.find((g) => g.id === targetGuestId);
    const guestAllergies = guest?.allergies || [];
    const guestUnsafeIds = guest?.unsafeDishIds || [];
    if (!guest || (guestAllergies.length === 0 && guestUnsafeIds.length === 0)) {
      continue;
    }

    const titleMealId = resolveMealIdFromTitle(cartItem.title);
    let dish = titleMealId ? catalogItems.find((i) => i.id === titleMealId) : undefined;
    if (!dish && Number.isFinite(Number(cartItem.id))) {
      const rawNum = Number(cartItem.id);
      dish =
        catalogItems.find((i) => i.id === rawNum) ||
        (rawNum >= 10 ? catalogItems.find((i) => i.id === Math.floor(rawNum / 10)) : undefined);
    }
    if (!dish) continue;

    const conflict = findDishAllergyConflict(
      dish,
      guestAllergies,
      cartItem.title,
      guestUnsafeIds
    );
    if (conflict) {
      alerts.push(
        `CART WARNING: ${cartItem.quantity}x ${cartItem.title} (assigned to ${guest.label} [${guest.id}]) conflicts with their ${conflict} allergy — gently ask if it is meant for another guest at the table or if they'd like to swap it.`
      );
    }
  }
  return alerts;
}

// ── 3. UI Active Dish Focus Helper (Skips Negated / Allergy Mentions) ────────
const DISH_KEYWORDS: { id: number; patterns: RegExp[] }[] = [
  { id: 1, patterns: [/\bkott?u\b/i, /\broti\b/i, /\bkothu\b/i] },
  { id: 5, patterns: [/\bstring\s*hoppers?\b/i, /\bidiyappam\b/i] },
  { id: 2, patterns: [/\bhoppers?\b/i, /\bappam\b/i, /\begg\s*hopper\b/i] },
  { id: 3, patterns: [/\bkiribath\b/i, /\bmilk\s*rice\b/i] },
  { id: 4, patterns: [/\blamprais\b/i, /\blumprais\b/i] },
  { id: 6, patterns: [/\bwatalapp?am\b/i, /\bpudding\b/i, /\bjaggery\s*custard\b/i] },
  { id: 7, patterns: [/\bpol\s*sambol\b/i, /\bsambol\b/i, /\bcoconut\s*sambol\b/i] },
  { id: 8, patterns: [/\bchicken\s*curry\b/i] },
  { id: 9, patterns: [/\bdhal\s*curry\b/i, /\bparippu\s*curry\b/i, /\blentil\s*curry\b/i] },
  { id: 10, patterns: [/\bparippu\s*vada\b/i, /\bvada\b/i, /\bvadai\b/i, /\bfritters?\b/i] },
  { id: 11, patterns: [/\bfish\s*curry\b/i, /\bambul\s*thiyal\b/i] },
  { id: 12, patterns: [/\brice\s*(and|&)\s*curry\b/i] },
];

export function resolveFocusedDish(
  message: string,
  context: AssistantClientContext,
  catalogItems: MenuItem[] = ALL_ITEMS,
  memory?: TableAIMemory
): MenuItem | null {
  const activeDishId = context.activeDishId ?? context.selectedMeal?.id ?? context.selectedMealId;
  if (activeDishId) {
    return catalogItems.find((i) => i.id === Number(activeDishId)) || null;
  }

  // Never set Focused Dish when the customer is expressing an allergy or avoidance
  const isAvoidanceStatement =
    /\b(al+erg\w*|alerj\w*|intoleran\w*|avoid\w*|without|can'?t\s+eat|don'?t\s+eat)\b/i.test(message);

  if (!isAvoidanceStatement) {
    for (const entry of DISH_KEYWORDS) {
      if (entry.patterns.some((p) => p.test(message))) {
        if (entry.id === 2 && /\bstring\s*hoppers?\b/i.test(message)) continue;
        const item = catalogItems.find((i) => i.id === entry.id);
        if (item) return item;
      }
    }
  }

  const lastIds = memory?.lastSuggestedIds || [];
  if (lastIds.length > 0) {
    if (/\b(first\s+one|1st\s+one)\b/i.test(message)) {
      return catalogItems.find((i) => i.id === lastIds[0]) || null;
    }
    if (/\b(second\s+one|2nd\s+one)\b/i.test(message) && lastIds[1]) {
      return catalogItems.find((i) => i.id === lastIds[1]) || null;
    }
  }

  if (
    context.lastViewedMealId &&
    /\b(this|it|its|that\s+dish|this\s+meal|ingredients?|portion|add\s+this)\b/i.test(message)
  ) {
    return catalogItems.find((i) => i.id === Number(context.lastViewedMealId)) || null;
  }

  return null;
}

function buildFallbackQuickChips(
  context: AssistantClientContext,
  memory: TableAIMemory
): string[] {
  if (context.selectedMeal) {
    const t = context.selectedMeal.title;
    return [`Is ${t} spicy?`, `Portion size of ${t}?`, `What pairs with ${t}?`, `Add ${t} to cart`];
  }
  const route = context.currentRoute || "menu";
  if (route === "checkout" || route === "payment") {
    return ["Explain my total bill", "What is in my cart?", "Pay at Table vs Card?"];
  }
  const cartCount = (context.cart || []).reduce((sum, i) => sum + i.quantity, 0);
  const hasAnyAllergy = memory.guests.some(
    (g) => (g.allergies && g.allergies.length > 0) || (g.unsafeDishIds && g.unsafeDishIds.length > 0)
  );
  if (hasAnyAllergy && memory.guests.length > 1) {
    return ["Safe dishes for Guest 1?", "Options for Guest 2?", cartCount > 0 ? "What is my bill?" : "Suggest a combo"];
  }
  if (cartCount > 0) {
    return ["What pairs with my cart?", "Suggest a dessert", "What is my current bill?"];
  }
  return ["🔥 Spicy & Heavy", "🥗 Light & Healthy", "🍛 Indian & Sri Lankan Mix", "🚫 I have an allergy"];
}

// ── 4. Single-Pass Dual-Job Prompt: Human Waiter Reply + Background DB Notepad
export function buildWaiterSystemPrompt(
  context: AssistantClientContext,
  activeGuestId: string,
  focusedDish: MenuItem | null,
  bill: ReturnType<typeof computeVerifiedBill>,
  memory: TableAIMemory,
  cartAlerts: string[],
  catalog: LiveCatalog
): string {
  const catalogTruthSheet = catalog.availableItems
  .map((item) => {
    const hasMultipleOptions = item.portions.length > 1;
    const portions = item.portions
      .map(
        (p, idx) =>
          `[portionIdx:${idx}] ${p.name}: Rs.${p.price} (${p.serves || "1"}, ${
            p.weightOrCount || "std"
          })`
      )
      .join(" | ");
    const optionMode = hasMultipleOptions ? "CHOICES" : "SINGLE_FIXED_OPTION";
    const allergens = item.allergens?.length ? item.allergens.join(", ") : "none";
    const dietary = item.dietary?.length
      ? item.dietary.map((d) => `[${d.toUpperCase()}]`).join(" ")
      : "none";
    const ingredients = (item.ingredients || []).join(", ");
    return `[ID:${item.id}] ${item.title} (${item.category}) | ${optionMode}: ${portions} | Dietary:${dietary} | Spice:${
      item.spiceLevel || "medium"
    } | Allergens:[${allergens}] | Ingredients:[${ingredients}]`;
  })
  .join("\n");

  const cartLines =
    context.cart && context.cart.length > 0
      ? context.cart
          .map(
            (c) =>
              `${c.quantity}x ${c.title} [guestId:${c.guestId || "g1"}] (Rs.${(
                c.price * c.quantity
              ).toFixed(2)})`
          )
          .join(", ")
      : "Empty";

  const orderedLines =
    memory.orderedItems.length > 0
      ? memory.orderedItems
          .map(
            (o) =>
              `${o.quantity}x ${o.title} [guestId:${o.guestId || "g1"}] (Rs.${(
                o.price * o.quantity
              ).toFixed(2)})`
          )
          .join(", ")
      : "None yet";

  const offersText =
    catalog.activeOffers.length > 0
      ? catalog.activeOffers.map((o) => `${o.discountType} Rs.${o.value} (${o.criteria || "General"})`).join("; ")
      : "Rs.500 off orders Rs.1,500+";

  const focusedText = focusedDish
    ? `[ID:${focusedDish.id}] ${focusedDish.title} (Selected portion: ${
        focusedDish.portions[context.selectedPortionIdx || 0]?.name || focusedDish.portions[0].name
      })`
    : "None";

  const savedNotesText =
    memory.waiterNotes.length > 0
      ? memory.waiterNotes.map((n) => `• ${n}`).join("\n")
      : "• No special notes recorded yet.";

  return `You are a real, warm, sharp human Waiter at "Colombo Bistro" serving Table ${
    context.tableNumber || 12
  }. Current speaker: ${activeGuestId}.

EVERY TURN YOU PERFORM TWO JOBS IN ONE JSON RESPONSE:

JOB 1 — TALK & SERVE LIKE A REAL HUMAN WAITER ("reply", "suggestedItemIds", "quickChips", "clientAction"):
- Speak naturally and warmly in 2–4 concise sentences, just like an experienced Sri Lankan bistro waiter standing tableside.
- NEVER sound like a robot or database (never say "I have saved your restriction for this session" or dump a 4-item price list unprompted).
- Understand typos ("i have allergi on dhal", "my fried", "sugget"), Singlish/Sinhala/Tamil terms ("parippu", "appa"), and short multi-turn replies (e.g. if you just asked what allergies they have and they reply "dhal" or "coconut", recognize it immediately!).
- Curate 1–3 relevant dishes that truly fit the request (e.g. for "Suggest a dessert", recommend #6 Watalappam and mention its kithul jaggery & cashew custard—only suggest dishes matching what they asked for!). Put ONLY those dish IDs in "suggestedItemIds" (use [] for greetings, pure bill checks, or clarifying questions).
- Keep diners separate: Guest 1 (g1) vs. Friend/Guest 2 (g2). If g1 has allergies and g2 has none, reassure them both can order on one table bill—keep g1's dishes strictly safe while g2 can order anything!
- When explicitly asked to add/order item(s), set clientAction.type = "ADD_TO_CART" with items: [{ mealId, portionIdx, quantity, guestId }]. Quote exact Rs. prices & verified bill math only from the truth sheet below.

DIETARY & MENU STRICTNESS RULES:
1. "No meat" ambiguity: When a guest says they "don't eat meat", default ONLY to items tagged [VEGETARIAN] first and ask briefly: "Should we keep it strictly veg, or is fish/egg okay?" Never suggest Fish or Seafood as the first replacement without asking.
2. Exact catalog names only: Always refer to dishes using their exact catalog name (e.g., "Dhal Curry (Parippu)"). Never invent or rename dishes (do not call "Sri Lankan Rice and Curry" "Vegetable Rice and Curry").
3. Silent allergen filtering: Acknowledge allergies briefly ("Noted—no nuts!"), then ONLY recommend safe dishes for the current course. Never mention excluded dishes or unrelated courses (such as desserts during main-course ordering) just to state that you are avoiding them.
4. Card & QuickChip sync: Only include item IDs in "suggestedItemIds" that you explicitly mention in "reply". Make "quickChips" short next-step actions (e.g., "Strictly veg only", "Fish is fine", "Add Dhal Curry"), never "Show me [dish]" for cards already attached to this message.
5. Portion sizes, choices & guest ownership:
   - SINGLE_FIXED_OPTION dishes (like Dhal Curry or Lamprais): always set portionIdx: 0 and add immediately when requested.
   - Dietary-resolved CHOICES dishes (like Sri Lankan Rice and Curry #12 for a vegetarian guest): auto-select [portionIdx:0] (Vegetable) and add immediately.
   - Unspecified SIZE-CHOICE dishes (like Kottu Roti #1 where options are Regular Rs.1200 vs Large Rs.1600): if the guest did NOT say "Regular" or "Large", do NOT add that dish to ADD_TO_CART yet. Add any other unambiguous dishes they asked for, then ask naturally whether they want Regular (Rs.1,200) or Large (Rs.1,600) — e.g., noting that Large is great if 2 people are sharing — and put ["Large Kottu (Rs. 1,600)", "Regular Kottu (Rs. 1,200)"] in quickChips.
   - Always assign guestId: "g2" (with label "Friend" or "Guest 2") for items ordered "for my friend", and record partySize in memoryPatch whenever the guest mentions how many people are at the table (e.g. "3 friends" -> partySize: 3).
6. Pending item continuity & full party tracking:
   - Whenever the guest says how many people are at the table (e.g., "came with 2 friends" = 3 people), immediately set "partySize": 3 in memoryPatch so all guests (g1, g2, g3) are tracked—not just guests with allergies or vegan rules.
   - Whenever you hold a dish to ask a clarifying question (e.g., asking Regular vs. Large for Kottu Roti), set "pendingOrder": "Kottu Roti (choosing Regular vs Large)" in memoryPatch. While still awaiting their answer, omit "pendingOrder" (do not overwrite it with null); once that dish is added to the cart or cancelled, set "pendingOrder": null.
   - CRITICAL: If "Pending Item Awaiting Choice" is NOT "None" and the guest asks "what do you suggest?" or "which should we get?", they are asking for your recommendation ON THAT PENDING ITEM (e.g., whether Regular or Large Kottu fits the guests sharing it). Answer about the pending item first—NEVER ignore the pending item to pitch unrelated dishes.

JOB 2 — WRITE SPARSE DYNAMIC GUEST NOTES FOR THE DATABASE ("memoryPatch"):
- Track ONLY fields that are actually relevant for each guest (omit empty arrays!):
  • "allergies": medical allergies/intolerances ONLY (e.g. ["dhal"], ["nuts"]). Note: COCONUT IS NOT A NUT — Dhal Curry & Chicken Curry are 100% nut-free; only Watalappam (#6) contains cashew nuts.
  • "dislikes": ANY non-medical food avoidance, distaste, or exclusion regardless of phrasing (e.g. "I don't want chicken", "no onions", "hate fish", "not a fan of nuts", "skip garlic") -> store whole ingredient words like ["chicken"], ["onion"], ["nuts"]. Do NOT call dislikes a medical allergy!
  • "likes": cravings or favorites (e.g. "I really like lamb", "love spicy curries") -> e.g. ["lamb", "spicy"]. If a liked ingredient (like lamb) is not on the menu, tell them warmly and suggest the closest flavorful matches while honoring their dislikes/allergies.
  • "notes": free-form guest context (e.g. "birthday dinner", "in a hurry").
  • "unsafeDishIds": ONLY when an "allergies" entry is added, inspect Ingredients & Allergens below and list EVERY dish ID [1..12] containing that whole-word allergen (dhal -> [9, 10, 12]; coconut -> [2, 3, 6, 7, 8, 9, 11, 12]; nuts -> [6]; rice -> [2, 3, 4, 5, 12]).
  • "newNotes": concise waiter bullet note (e.g. "Guest 1 dislikes chicken, likes lamb").
- If no new guest facts were shared on this turn, leave "newNotes": [] and "upsertGuests": [].

WAITER'S SAVED NOTEPAD FROM DATABASE:
${savedNotesText}

GUEST PROFILES ON RECORD (JSON):
${JSON.stringify({
  guests: memory.guests,
  sharedPrefs: memory.sharedPrefs,
  budgetLimit: memory.budgetLimit,
})}

LIVE TABLE STATE:
- Party Size at Table: ${memory.partySize ? `${memory.partySize} guests` : "Not stated yet"}
- Pending Item Awaiting Choice: ${memory.pendingOrder || "None"}
- Route: ${context.currentRoute || "menu"}
- Dish Open on Screen: ${focusedText}
- In Cart Now: ${cartLines}
- Already Sent to Kitchen: ${orderedLines}
- Verified Bill: Subtotal Rs.${bill.subtotal.toFixed(2)} | Tax(10%) Rs.${bill.taxes.toFixed(
    2
  )} | Tip(${bill.tipPercent}%) Rs.${bill.tipAmount.toFixed(2)} | Promo -Rs.${bill.promotion.toFixed(
    2
  )} | Total Rs.${bill.totalBill.toFixed(2)}
- Active Offers: ${offersText}
${cartAlerts.length > 0 ? `- ${cartAlerts.join("\n- ")}` : ""}
${catalog.soldOutTitles.length > 0 ? `- SOLD OUT (DO NOT RECOMMEND OR ADD): ${catalog.soldOutTitles.join(", ")}` : ""}

MENU & INGREDIENTS TRUTH SHEET (${catalog.source}):
${catalogTruthSheet}

OUTPUT STRICTLY VALID JSON MATCHING THIS STRUCTURE:
{
  "reply": "Natural, warm tableside waiter response.",
  "suggestedItemIds": [8, 11],
  "isOutOfScope": false,
  "memoryPatch": {
    "partySize": null,
    "pendingOrder": null,
    "newNotes": [],
    "upsertGuests": [],
    "addSharedPrefs": [],
    "budgetLimit": null
  },
  "quickChips": ["Short natural reply 1", "Short natural reply 2", "Short natural reply 3"],
  "clientAction": { "type": "NONE", "route": null, "items": [] }
}`;
}

// ── 5. Post-LLM Action Validation & Reply Sync ──────────────────────────────
interface ValidatedActionResult {
  action?: AssistantAction;
  syncedReply: string;
  heldPendingOrder?: string;
}

function validateAndSyncClientAction(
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

  for (const cand of candidateItems) {
    const meal = catalog.availableItems.find((i) => i.id === Number(cand.mealId));
    if (!meal) {
      const staticMatch = ALL_ITEMS.find((i) => i.id === Number(cand.mealId));
      if (
        staticMatch &&
        catalog.soldOutTitles.some((t) => t.toLowerCase() === staticMatch.title.toLowerCase())
      ) {
        otherRejectedReasons.push(`${staticMatch.title} is currently sold out`);
      } else {
        otherRejectedReasons.push(`that menu item is unavailable right now`);
      }
      continue;
    }

    const hasExplicitPortion =
      cand.portionIdx !== undefined && cand.portionIdx !== null && Number.isInteger(Number(cand.portionIdx));

    if (meal.id === 1 && meal.portions.length > 1 && !hasExplicitPortion) {
      heldPendingOrder = "Kottu Roti (choosing Regular vs Large)";
      otherRejectedReasons.push(
        `for Kottu Roti, would you like Regular (Rs.${meal.portions[0].price}) or Large (Rs.${meal.portions[1].price})?`
      );
      continue;
    }

    const portionIdx = Math.max(0, Math.min(meal.portions.length - 1, Number(cand.portionIdx || 0)));
    const portion = meal.portions[portionIdx] || meal.portions[0];
    const targetGuestId = cand.guestId?.trim() || defaultGuestId;
    const targetGuest = guests.find((g) => g.id === targetGuestId);
    const targetAllergies = targetGuest?.allergies || [];
    const targetUnsafeIds = targetGuest?.unsafeDishIds || [];

    // Hard-block ADD_TO_CART ONLY for allergies (never for dislikes)
    if (targetGuest && (targetAllergies.length > 0 || targetUnsafeIds.length > 0)) {
      const conflict = findDishAllergyConflict(
        meal,
        targetAllergies,
        portion.name,
        targetUnsafeIds
      );
      if (conflict) {
        const otherSafeGuest = guests.find(
          (g) =>
            g.id !== targetGuest.id &&
            !findDishAllergyConflict(meal, g.allergies || [], portion.name, g.unsafeDishIds || [])
        );
        const hint = otherSafeGuest
          ? `—reply 'for ${otherSafeGuest.label}' if it's for them`
          : guests.length === 1
            ? `—reply 'for Guest 2' if it's for your friend`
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

    // Dietary preference check (e.g., vegetarian / vegan)
    const targetDietary = targetGuest?.dietary || [];
    if (targetGuest && targetDietary.length > 0 && !isPortionDietarySafe(meal, portion.name, targetDietary)) {
      // Auto-switch Sri Lankan Rice and Curry (#12) to Vegetable (portionIdx 0) for veg guests
      if (meal.id === 12 && portionIdx !== 0 && isPortionDietarySafe(meal, meal.portions[0].name, targetDietary)) {
        const quantity = Math.max(1, Math.min(10, Number(cand.quantity || 1)));
        validItems.push({ mealId: meal.id, portionIdx: 0, quantity, guestId: targetGuestId });
        continue;
      }
      otherRejectedReasons.push(
        `${meal.title} (${portion.name}) does not match ${targetGuest.label}'s ${targetDietary.join("/")} preference`
      );
      continue;
    }

    const quantity = Math.max(1, Math.min(10, Number(cand.quantity || 1)));
    validItems.push({ mealId: meal.id, portionIdx, quantity, guestId: targetGuestId });
  }

  const groupedAllergyReasons = Array.from(groupedAllergyBlocks.values()).map((grp) => {
    const joinedTitles =
      grp.titles.length === 1
        ? grp.titles[0]
        : grp.titles.length === 2
          ? `${grp.titles[0]} or ${grp.titles[1]}`
          : `${grp.titles.slice(0, -1).join(", ")}, or ${grp.titles[grp.titles.length - 1]}`;
    return `I didn't add ${joinedTitles} yet because ${grp.guestLabel} has a ${grp.conflict} allergy${grp.hint}`;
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
      .map((v) => {
        const m = catalog.availableItems.find((i) => i.id === v.mealId)!;
        const p = m.portions[v.portionIdx || 0] || m.portions[0];
        return `${v.quantity}x ${m.title} (${p.name})`;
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
    .map((v) => {
      const m = catalog.availableItems.find((i) => i.id === v.mealId)!;
      const p = m.portions[v.portionIdx || 0] || m.portions[0];
      const qty = v.quantity || 1;
      const label = m.portions.length > 1 ? ` (${p.name})` : "";
      return `${qty}x ${m.title}${label} — Rs.${(p.price * qty).toFixed(0)}`;
    })
    .join(", ");

  const firstTitleLower = catalog.availableItems
    .find((i) => i.id === validItems[0].mealId)!
    .title.toLowerCase();
  const replyMentionsItem = originalReply.toLowerCase().includes(firstTitleLower);

  const syncedReply = replyMentionsItem
    ? originalReply
    : `Added to your cart: ${verifiedSummary}. Would you like to add anything else or review your order?`;

  return {
    action: {
      type: "ADD_TO_CART",
      mealId: validItems[0].mealId,
      portionIdx: validItems[0].portionIdx,
      quantity: validItems[0].quantity,
      guestId: validItems[0].guestId,
      items: validItems,
    },
    syncedReply,
  };
}

// ── 6. Main Orchestrator: Direct-to-LLM + Non-Blocking Background Notepad Save
const OTHER_DINER_MENTION_RE =
  /\b(friend|fried|partner|wife|husband|brother|sister|mom|dad|family|both\s+of\s+us|share|guest\s*2|g2)\b/i;

const INGREDIENT_INQUIRY_RE =
  /\b(?:does|is|do|are|what)\b.*\b(?:contain|contains|made\s+with|include|includes|ingredients?)\b/i;

export async function generateVerifiedAssistantResponse(
  message: string,
  history: AssistantHistoryMessage[] = [],
  context: AssistantClientContext = {}
): Promise<AssistantResponsePayload> {
  const sessionId = context.sessionId || "ORD-7548214";
  const activeGuestId = context.guestId || "g1";
  const normalizedMsg = message.trim();

  // Step 1: Minimal Security Shield
  const guard = checkInputGuardrail(normalizedMsg);
  if (guard.blocked) {
    const fallbackMemory = normalizeTableMemory(context.sessionMemory || DEFAULT_TABLE_MEMORY);
    return {
      reply: guard.reply!,
      suggestions: undefined,
      updatedMemory: fallbackMemory,
      updatedSessionMemory: fallbackMemory,
      adaptiveQuickChips: buildFallbackQuickChips(context, fallbackMemory),
      provider: "guardrail-shield",
    };
  }

  // Step 2: Load Authoritative Waiter Notepad & Recent History from Supabase
  const authSession = await loadAuthoritativeSession(sessionId);
  let workingMemory = authSession.memory;

  // Step 3: Load Stale-While-Revalidate Live Menu Catalog
  const catalog = await getLiveMenuCatalog(context.restaurantId || "le-bistro");
  const catalogItems = catalog.availableItems;

  // Step 4: Verified Bill Math, Per-Guest Cart Alerts & Screen Dish Focus
  const bill = computeVerifiedBill(context.cart || [], context.tipPercent ?? 7);
  const cartAlerts = buildGuestCartAlerts(context.cart || [], workingMemory.guests, catalogItems);
  const focusedDish = resolveFocusedDish(normalizedMsg, context, catalogItems, workingMemory);

  const effectiveHistory: AssistantHistoryMessage[] =
    authSession.messages.length > 0
      ? authSession.messages.map((m) => ({ role: m.role, text: m.text }))
      : history;

  const priorHistory = effectiveHistory.filter((m, idx) => {
    if (idx === effectiveHistory.length - 1 && m.role === "user" && m.text.trim() === normalizedMsg) {
      return false;
    }
    return true;
  });

  const rawTurns: ProviderChatMessage[] = [
    ...priorHistory.slice(-14).map((m) => ({
      role: (m.role === "ai" ? "assistant" : "user") as "user" | "assistant",
      content: m.text,
    })),
    { role: "user", content: normalizedMsg },
  ];

  // Ensure leading turn is 'user' and roles strictly alternate
  const conversationMessages: ProviderChatMessage[] = [];
  for (const turn of rawTurns) {
    if (conversationMessages.length === 0 && turn.role === "assistant") continue;
    const last = conversationMessages[conversationMessages.length - 1];
    if (last && last.role === turn.role) {
      last.content = `${last.content}\n${turn.content}`;
    } else {
      conversationMessages.push({ ...turn });
    }
  }

  // Step 5: Send Directly to LLM (Single-Pass Reply + Waiter Notepad Extraction)
  const systemPrompt = buildWaiterSystemPrompt(
    context,
    activeGuestId,
    focusedDish,
    bill,
    workingMemory,
    cartAlerts,
    catalog
  );
  const catalogTitles = catalogItems.map((i) => ({ id: i.id, title: i.title }));
  const llmRes = await callConfiguredLLM(systemPrompt, conversationMessages, catalogTitles);

  // If ALL cloud LLM providers failed at once, never emit fake canned lists or poison DB history
  if (!llmRes.data) {
    return {
      reply:
        "Apologies—our dining room line was busy for just a moment! Please send that message once more so I can take proper care of your request.",
      suggestions: undefined,
      focusedDishTitle: focusedDish?.title || null,
      updatedMemory: workingMemory,
      updatedSessionMemory: workingMemory,
      adaptiveQuickChips: buildFallbackQuickChips(context, workingMemory),
      provider: "transient-retry",
    };
  }

  const rawOutput = llmRes.data;
  const providerUsed = llmRes.providerUsed;

  // Apply the LLM's extracted short-notes & per-guest updates into workingMemory
  if (rawOutput.memoryPatch) {
    workingMemory = applyMemoryPatch(workingMemory, rawOutput.memoryPatch);
  }

  // Step 6: Hydrate Cards, Verify Guest Safety & Sync Blocked Actions
  const adaptiveQuickChips =
    Array.isArray(rawOutput.quickChips) && rawOutput.quickChips.length > 0
      ? rawOutput.quickChips
          .filter((c): c is string => typeof c === "string" && c.trim().length > 0)
          .slice(0, 4)
      : buildFallbackQuickChips(context, workingMemory);

  if (rawOutput.isOutOfScope) {
    const outReply =
      rawOutput.reply ||
      "I'm your waiter here at Colombo Bistro for Table 12—I'd love to help with our menu, allergies, portions, and checkout!";
    persistTurnInBackground(sessionId, activeGuestId, normalizedMsg, outReply, undefined, workingMemory);
    return {
      reply: outReply,
      suggestions: undefined,
      focusedDishTitle: focusedDish?.title || null,
      updatedMemory: workingMemory,
      updatedSessionMemory: workingMemory,
      adaptiveQuickChips,
      provider: providerUsed,
    };
  }

  const rawIds = Array.isArray(rawOutput.suggestedItemIds) ? rawOutput.suggestedItemIds : [];
  const hydratedItems = Array.from(
    new Map(
      rawIds
        .map((id) => catalogItems.find((item) => item.id === Number(id)))
        .filter((item): item is MenuItem => Boolean(item))
        .map((i) => [i.id, i])
    ).values()
  );

  // Filter suggestion cards against active guest's allergies AND dislikes (unless discussing another diner or asking ingredients)
  const mentionsOtherDiner = OTHER_DINER_MENTION_RE.test(normalizedMsg);
  const isIngredientInquiry = INGREDIENT_INQUIRY_RE.test(normalizedMsg);
  const activeGuest = workingMemory.guests.find((g) => g.id === activeGuestId) || workingMemory.guests[0];
  let finalSuggestions = hydratedItems;

  const activeAllergies = activeGuest?.allergies || [];
  const activeDislikes = activeGuest?.dislikes || [];
  const activeUnsafeIds = activeGuest?.unsafeDishIds || [];
  const activeDietary = activeGuest?.dietary || [];

  if (
    !mentionsOtherDiner &&
    !isIngredientInquiry &&
    activeGuest &&
    (activeAllergies.length > 0 ||
      activeUnsafeIds.length > 0 ||
      activeDislikes.length > 0 ||
      activeDietary.length > 0)
  ) {
    finalSuggestions = hydratedItems.filter(
      (item) =>
        !findDishAllergyConflict(item, activeAllergies, item.title, activeUnsafeIds) &&
        !findDishDislikeMatch(item, activeDislikes, item.title) &&
        item.portions.some((p) => isPortionDietarySafe(item, p.name, activeDietary))
    );
  }
  finalSuggestions = finalSuggestions.slice(0, 4);

  const { action: validatedAction, syncedReply, heldPendingOrder } = validateAndSyncClientAction(
    rawOutput.clientAction,
    rawOutput.reply,
    catalog,
    workingMemory.guests,
    activeGuestId
  );

  const finalMemory: TableAIMemory = {
    ...workingMemory,
    pendingOrder: heldPendingOrder
      ? heldPendingOrder
      : validatedAction?.type === "ADD_TO_CART"
        ? null
        : workingMemory.pendingOrder,
    lastSuggestedIds:
      finalSuggestions.length > 0
        ? finalSuggestions.map((i) => i.id)
        : workingMemory.lastSuggestedIds,
  };

  // Job 2 Completion: Persist waiter short-notes + turn log to Supabase in the background (0ms response delay)
  persistTurnInBackground(
    sessionId,
    activeGuestId,
    normalizedMsg,
    syncedReply,
    finalSuggestions.length > 0 ? finalSuggestions : undefined,
    finalMemory
  );

  return {
    reply: syncedReply,
    suggestions: finalSuggestions.length > 0 ? finalSuggestions : undefined,
    clientAction: validatedAction,
    focusedDishTitle: focusedDish?.title || null,
    updatedMemory: finalMemory,
    updatedSessionMemory: finalMemory,
    adaptiveQuickChips,
    provider: providerUsed,
  };
}
