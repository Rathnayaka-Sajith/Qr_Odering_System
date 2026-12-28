import { ALL_ITEMS, MenuItem } from "@/lib/data";
import { LiveCatalog } from "./catalog";
import { AI_DEFAULTS, MENU_DISH_IDS } from "./config";
import { computeVerifiedBill } from "./guardrails";
import { AssistantClientContext, TableAIMemory } from "./types";

const DISH_KEYWORDS: { id: number; patterns: RegExp[] }[] = [
  { id: MENU_DISH_IDS.KOTTU_ROTI, patterns: [/\bkott?u\b/i, /\broti\b/i, /\bkothu\b/i] },
  { id: MENU_DISH_IDS.STRING_HOPPERS, patterns: [/\bstring\s*hoppers?\b/i, /\bidiyappam\b/i] },
  { id: MENU_DISH_IDS.HOPPERS, patterns: [/\bhoppers?\b/i, /\bappam\b/i, /\begg\s*hopper\b/i] },
  { id: MENU_DISH_IDS.KIRIBATH, patterns: [/\bkiribath\b/i, /\bmilk\s*rice\b/i] },
  { id: MENU_DISH_IDS.LAMPRAIS, patterns: [/\blamprais\b/i, /\blumprais\b/i] },
  { id: MENU_DISH_IDS.WATALAPPAM, patterns: [/\bwatalapp?am\b/i, /\bpudding\b/i, /\bjaggery\s*custard\b/i] },
  { id: MENU_DISH_IDS.POL_SAMBOL, patterns: [/\bpol\s*sambol\b/i, /\bsambol\b/i, /\bcoconut\s*sambol\b/i] },
  { id: MENU_DISH_IDS.CHICKEN_CURRY, patterns: [/\bchicken\s*curry\b/i] },
  { id: MENU_DISH_IDS.DHAL_CURRY, patterns: [/\bdhal\s*curry\b/i, /\bparippu\s*curry\b/i, /\blentil\s*curry\b/i] },
  { id: MENU_DISH_IDS.PARIPPU_VADA, patterns: [/\bparippu\s*vada\b/i, /\bvada\b/i, /\bvadai\b/i, /\bfritters?\b/i] },
  { id: MENU_DISH_IDS.FISH_CURRY, patterns: [/\bfish\s*curry\b/i, /\bambul\s*thiyal\b/i] },
  { id: MENU_DISH_IDS.RICE_AND_CURRY, patterns: [/\brice\s*(and|&)\s*curry\b/i] },
];

/**
 * Resolves which dish the user is currently referring to, skipping allergy/avoidance mentions.
 */
export function resolveFocusedDish(
  message: string,
  context: AssistantClientContext,
  catalogItems: MenuItem[] = ALL_ITEMS,
  memory?: TableAIMemory
): MenuItem | null {
  const activeDishId = context.activeDishId ?? context.selectedMeal?.id ?? context.selectedMealId;
  if (activeDishId) {
    return catalogItems.find((item) => item.id === Number(activeDishId)) || null;
  }

  const isAvoidanceStatement =
    /\b(al+erg\w*|alerj\w*|intoleran\w*|avoid\w*|without|can'?t\s+eat|don'?t\s+eat)\b/i.test(message);

  if (!isAvoidanceStatement) {
    for (const entry of DISH_KEYWORDS) {
      if (entry.patterns.some((pattern) => pattern.test(message))) {
        if (entry.id === MENU_DISH_IDS.HOPPERS && /\bstring\s*hoppers?\b/i.test(message)) continue;
        const matched = catalogItems.find((item) => item.id === entry.id);
        if (matched) return matched;
      }
    }
  }

  const lastIds = memory?.lastSuggestedIds || [];
  if (lastIds.length > 0) {
    if (/\b(first\s+one|1st\s+one)\b/i.test(message)) {
      return catalogItems.find((item) => item.id === lastIds[0]) || null;
    }
    if (/\b(second\s+one|2nd\s+one)\b/i.test(message) && lastIds[1]) {
      return catalogItems.find((item) => item.id === lastIds[1]) || null;
    }
  }

  if (
    context.lastViewedMealId &&
    /\b(this|it|its|that\s+dish|this\s+meal|ingredients?|portion|add\s+this)\b/i.test(message)
  ) {
    return catalogItems.find((item) => item.id === Number(context.lastViewedMealId)) || null;
  }

  return null;
}

export function buildFallbackQuickChips(
  context: AssistantClientContext,
  memory: TableAIMemory
): string[] {
  if (context.selectedMeal) {
    const title = context.selectedMeal.title;
    return [`Is ${title} spicy?`, `Portion size of ${title}?`, `What pairs with ${title}?`, `Add ${title} to cart`];
  }

  const route = context.currentRoute || "menu";
  if (route === "checkout" || route === "payment") {
    return ["Explain my total bill", "What is in my cart?", "Pay at Table vs Card?"];
  }

  const cartCount = (context.cart || []).reduce((sum, item) => sum + item.quantity, 0);
  const hasAnyAllergy = memory.guests.some(
    (guest) =>
      (guest.allergies && guest.allergies.length > 0) ||
      (guest.unsafeDishIds && guest.unsafeDishIds.length > 0)
  );

  if (hasAnyAllergy && memory.guests.length > 1) {
    return [
      "Safe dishes for Guest 1?",
      "Options for Guest 2?",
      cartCount > 0 ? "What is my bill?" : "Suggest a combo",
    ];
  }
  if (cartCount > 0) {
    return ["What pairs with my cart?", "Suggest a dessert", "What is my current bill?"];
  }
  return ["🔥 Spicy & Heavy", "🥗 Light & Healthy", "🍛 Indian & Sri Lankan Mix", "🚫 I have an allergy"];
}

/**
 * Builds the system prompt with the live menu truth sheet, guest memory, and waiter rules.
 */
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
          (portion, idx) =>
            `[portionIdx:${idx}] ${portion.name}: Rs.${portion.price} (${portion.serves || "1"}, ${
              portion.weightOrCount || "std"
            })`
        )
        .join(" | ");
      const optionMode = hasMultipleOptions ? "CHOICES" : "SINGLE_FIXED_OPTION";
      const allergens = item.allergens?.length ? item.allergens.join(", ") : "none";
      const dietary = item.dietary?.length
        ? item.dietary.map((tag) => `[${tag.toUpperCase()}]`).join(" ")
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
            (cartItem) =>
              `${cartItem.quantity}x ${cartItem.title} [guestId:${
                cartItem.guestId || AI_DEFAULTS.primaryGuestId
              }] (Rs.${(cartItem.price * cartItem.quantity).toFixed(2)})`
          )
          .join(", ")
      : "Empty";

  const orderedLines =
    memory.orderedItems.length > 0
      ? memory.orderedItems
          .map(
            (orderItem) =>
              `${orderItem.quantity}x ${orderItem.title} [guestId:${
                orderItem.guestId || AI_DEFAULTS.primaryGuestId
              }] (Rs.${(orderItem.price * orderItem.quantity).toFixed(2)})`
          )
          .join(", ")
      : "None yet";

  const offersText =
    catalog.activeOffers.length > 0
      ? catalog.activeOffers
          .map((offer) => `${offer.discountType} Rs.${offer.value} (${offer.criteria || "General"})`)
          .join("; ")
      : "Rs.500 off orders Rs.1,500+";

  const focusedText = focusedDish
    ? `[ID:${focusedDish.id}] ${focusedDish.title} (Selected portion: ${
        focusedDish.portions[context.selectedPortionIdx || 0]?.name || focusedDish.portions[0].name
      })`
    : "None";

  const savedNotesText =
    memory.waiterNotes.length > 0
      ? memory.waiterNotes.map((note) => `• ${note}`).join("\n")
      : "• No special notes recorded yet.";

  const tableNumber = context.tableNumber || AI_DEFAULTS.tableNumber;

  return `You are a real, warm, sharp human Waiter at "${AI_DEFAULTS.restaurantName}" serving Table ${tableNumber}. Current speaker: ${activeGuestId}.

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
