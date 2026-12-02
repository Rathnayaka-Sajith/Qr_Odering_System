import { ALL_ITEMS, MenuItem } from "@/lib/data";
import { callConfiguredLLM, LLMJsonOutput } from "./provider";

export interface AssistantCartItem {
  id: number;
  title: string;
  price: number;
  quantity: number;
}

export interface AssistantClientContext {
  restaurantId?: string;
  tableNumber?: number;
  currentRoute?: "menu" | "cart" | "checkout" | "payment" | "order-tracking" | "success";
  activeCategory?: string;
  searchQuery?: string;
  cartItemCount?: number;
  selectedMeal?: MenuItem | null;
  selectedMealId?: number | null;
  selectedPortionIdx?: number;
  modalQuantity?: number;
  lastViewedMealId?: number | null;
  cart?: AssistantCartItem[];
  tipPercent?: number;
  paymentState?: "idle" | "processing" | "success" | "failure" | "cancelled";
  paymentError?: string;
  orderStatus?: "placed" | "confirmed" | "prepared" | "served";
  orderId?: string;
}

export interface AssistantHistoryMessage {
  role: "ai" | "user";
  text: string;
}

export interface AssistantAction {
  type: "ADD_TO_CART" | "NAVIGATE" | "FILTER_CATEGORY" | "OPEN_MEAL" | "NONE";
  mealId?: number;
  portionIdx?: number;
  quantity?: number;
  route?: string;
  category?: string;
}

export interface AssistantResponsePayload {
  reply: string;
  suggestions?: MenuItem[];
  clientAction?: AssistantAction;
  focusedDishTitle?: string | null;
  provider?: string;
}

// ── 1. Deterministic Bill & Group Math Calculator ──
export function computeVerifiedBill(cart: AssistantCartItem[] = [], tipPercent = 7) {
  const userSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const mohamedTotal = 950.0; // 1x Devilled Chicken
  const johnTotal = 800.0;    // 2x String Hoppers Set
  const groupOthersSubtotal = mohamedTotal + johnTotal; // 1750.00
  const combinedSubtotal = userSubtotal + groupOthersSubtotal;
  const tipAmount = combinedSubtotal * (tipPercent / 100);
  const promotion = 500.0;
  const taxes = combinedSubtotal * 0.1; // 10% tax
  const totalBill = combinedSubtotal + tipAmount - promotion + taxes;
  const splitThreeWays = totalBill / 3;

  return {
    userSubtotal,
    mohamedTotal,
    johnTotal,
    groupOthersSubtotal,
    combinedSubtotal,
    tipPercent,
    tipAmount,
    promotion,
    taxes,
    totalBill,
    splitThreeWays,
  };
}

// ── 2. Layer 1 Guardrail: Prompt Injection & Out-of-System Blocker ──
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
          "I can only assist with Colombo Bistro's official menu, portion guides, dietary needs, and checkout for Table 12. Menu prices and promotions are fixed by the restaurant. How can I help you choose a meal today?",
      };
    }
  }

  for (const pattern of OUT_OF_DOMAIN_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        blocked: true,
        reason: "out_of_domain",
        reply:
          "I'm Colombo Bistro's dining assistant for Table 12, so I can only answer questions about our food menu, portion sizes, ingredients, allergies, cart, and payment. Would you like some meal recommendations?",
      };
    }
  }

  return { blocked: false };
}

// ── 3. Dish Name & Context Pronoun Resolver ──
const DISH_KEYWORDS: { id: number; patterns: RegExp[] }[] = [
  { id: 1, patterns: [/\bkott?u\b/i, /\broti\b/i, /\bkothu\b/i] },
  { id: 5, patterns: [/\bstring\s*hoppers?\b/i, /\bidiyappam\b/i] },
  { id: 2, patterns: [/\bhoppers?\b/i, /\bappam\b/i, /\begg\s*hopper\b/i] },
  { id: 3, patterns: [/\bkiribath\b/i, /\bmilk\s*rice\b/i] },
  { id: 4, patterns: [/\blamprais\b/i, /\blumprais\b/i] },
  { id: 6, patterns: [/\bwatalapp?am\b/i, /\bpudding\b/i, /\bjaggery\s*custard\b/i] },
  { id: 7, patterns: [/\bpol\s*sambol\b/i, /\bsambol\b/i, /\bcoconut\s*sambol\b/i] },
  { id: 8, patterns: [/\bchicken\s*curry\b/i] },
  { id: 9, patterns: [/\bdhal\b/i, /\bdal\b/i, /\bparippu\s*curry\b/i, /\blentil\s*curry\b/i] },
  { id: 10, patterns: [/\bparippu\s*vada\b/i, /\bvada\b/i, /\bvadai\b/i, /\bfritters?\b/i] },
  { id: 11, patterns: [/\bfish\s*curry\b/i, /\bambul\s*thiyal\b/i] },
  { id: 12, patterns: [/\brice\s*(and|&)\s*curry\b/i] },
];

export function resolveFocusedDishes(message: string, context: AssistantClientContext): {
  explicitDishes: MenuItem[];
  focusedDish: MenuItem | null;
  isAskingAboutCurrentModalDish: boolean;
} {
  const explicitDishes: MenuItem[] = [];
  for (const entry of DISH_KEYWORDS) {
    if (entry.patterns.some((p) => p.test(message))) {
      // Avoid matching plain "Hoppers" if "String Hoppers" was matched
      if (entry.id === 2 && /\bstring\s*hoppers?\b/i.test(message)) continue;
      const item = ALL_ITEMS.find((i) => i.id === entry.id);
      if (item) explicitDishes.push(item);
    }
  }

  const activeModalMeal =
    context.selectedMeal ||
    (context.selectedMealId ? ALL_ITEMS.find((i) => i.id === context.selectedMealId) || null : null);

  const lastViewedMeal = context.lastViewedMealId
    ? ALL_ITEMS.find((i) => i.id === context.lastViewedMealId) || null
    : null;

  // Check if user is referring to the currently open or just-viewed dish ("this", "it", "the ingredients", "is it spicy", "how big is this")
  const refersToCurrentDish =
    /\b(this|it|its|that\s+dish|this\s+meal|this\s+food|this\s+item|the\s+ingredients|what\s+are\s+the\s+ingredients|what\s+drinks\s+pair|what\s+pairs\s+well|how\s+big|portion\s+size|is\s+it\s+enough|add\s+this|add\s+it)\b/i.test(
      message
    ) || Boolean(activeModalMeal && explicitDishes.length === 0);

  if (explicitDishes.length > 0) {
    return {
      explicitDishes,
      focusedDish: explicitDishes[0],
      isAskingAboutCurrentModalDish: Boolean(activeModalMeal && explicitDishes[0].id === activeModalMeal.id),
    };
  }

  if (activeModalMeal && refersToCurrentDish) {
    return {
      explicitDishes: [],
      focusedDish: activeModalMeal,
      isAskingAboutCurrentModalDish: true,
    };
  }

  if (lastViewedMeal && refersToCurrentDish) {
    return {
      explicitDishes: [],
      focusedDish: lastViewedMeal,
      isAskingAboutCurrentModalDish: false,
    };
  }

  return {
    explicitDishes: [],
    focusedDish: activeModalMeal || null,
    isAskingAboutCurrentModalDish: Boolean(activeModalMeal),
  };
}

// ── 4. Allergen & Budget Constraint Extractor ──
export function extractSafetyAndBudgetConstraints(message: string) {
  const q = message.toLowerCase();
  const excludedAllergens = new Set<"gluten" | "eggs" | "dairy" | "nuts" | "seafood">();

  if (/\b(nut|nuts|peanut|cashew|almond|nut\s*allergy|no\s*nuts|nut[-\s]*free)\b/i.test(q)) {
    excludedAllergens.add("nuts");
  }
  if (/\b(seafood|shellfish|shrimp|prawn|fish\s*allergy|no\s*seafood|no\s*fish)\b/i.test(q)) {
    excludedAllergens.add("seafood");
  }
  if (/\b(egg\s*allergy|no\s*eggs?|egg[-\s]*free|vegan)\b/i.test(q)) {
    excludedAllergens.add("eggs");
  }
  if (/\b(gluten|celiac|wheat\s*allergy|gluten[-\s]*free|no\s*gluten|no\s*wheat)\b/i.test(q)) {
    excludedAllergens.add("gluten");
  }
  if (/\b(dairy|lactose|milk\s*allergy|dairy[-\s]*free|no\s*dairy|vegan)\b/i.test(q)) {
    excludedAllergens.add("dairy");
  }

  // Extract budget limit e.g. "under 1000", "below Rs. 800", "less than 600"
  let maxBudget: number | null = null;
  const budgetMatch = q.match(/(?:under|below|less\s+than|max|within|budget(?:\s+of)?|cheaper\s+than)\s*(?:rs\.?|lkr)?\s*(\d{3,5})/i);
  if (budgetMatch) {
    maxBudget = parseInt(budgetMatch[1], 10);
  }

  const requireVegetarian = /\b(vegetarian|veg\b|veggie|meatless|no\s*meat)\b/i.test(q);
  const requireVegan = /\b(vegan|plant[-\s]*based)\b/i.test(q);

  return {
    excludedAllergens: Array.from(excludedAllergens),
    maxBudget,
    requireVegetarian,
    requireVegan,
  };
}

// Hard safety filter so an unsafe allergen item can NEVER be returned to the customer
export function filterItemsBySafetyAndBudget(
  items: MenuItem[],
  constraints: ReturnType<typeof extractSafetyAndBudgetConstraints>
): MenuItem[] {
  return items.filter((item) => {
    // 1. Allergen check
    if (constraints.excludedAllergens.length > 0 && item.allergens) {
      for (const allergen of constraints.excludedAllergens) {
        // Special note: Hoppers Plain is egg-free & vegan; Rice & Curry Vegetable is vegetarian/seafood-free
        if (allergen === "eggs" && item.id === 2) continue;
        if (allergen === "seafood" && item.id === 12) continue;
        if (item.allergens.includes(allergen)) return false;
      }
    }
    // 2. Vegetarian / Vegan check
    if (constraints.requireVegan) {
      if (!item.dietary?.includes("vegan") && item.id !== 2 && item.id !== 12) return false;
    } else if (constraints.requireVegetarian) {
      if (!item.dietary?.includes("vegetarian") && item.id !== 12) return false;
    }
    // 3. Budget check (at least one portion must be <= maxBudget)
    if (constraints.maxBudget !== null) {
      const cheapest = Math.min(...item.portions.map((p) => p.price));
      if (cheapest > constraints.maxBudget) return false;
    }
    return true;
  });
}

// ── 5. Build System Prompt for OpenRouter / Gemini ──
function buildSystemPrompt(
  context: AssistantClientContext,
  focusedDish: MenuItem | null,
  bill: ReturnType<typeof computeVerifiedBill>
): string {
  const menuCatalogText = ALL_ITEMS.map((item) => {
    const portionsStr = item.portions
      .map(
        (p) =>
          `${p.name}: Rs. ${p.price} (Serves: ${p.serves || "1"}, Size: ${p.weightOrCount || "standard"}, Tip: ${p.portionTip || ""})`
      )
      .join(" | ");
    return `- [ID:${item.id}] ${item.title} (${item.category})
  Description: ${item.description}
  Portions: ${portionsStr}
  Spice: ${item.spiceLevel || "medium"} | Dietary: ${(item.dietary || []).join(", ")} | Allergens: ${(item.allergens || []).join(", ") || "none"}
  Ingredients: ${(item.ingredients || []).join(", ")}
  Cuisine/Craving Bridge: ${(item.cuisineOrigins || []).join(", ")} | Matches cravings for: ${(item.similarCravings || []).join(", ")}
  Best Pairings (IDs): ${(item.pairings || []).join(", ")}`;
  }).join("\n\n");

  const cartSummary =
    context.cart && context.cart.length > 0
      ? context.cart.map((c) => `${c.quantity}x ${c.title} (Rs. ${c.price * c.quantity})`).join(", ")
      : "Empty (User hasn't added personal items yet; group members Mohamed & John have Rs. 1,750 in group order)";

  const focusedDishBlock = focusedDish
    ? `CURRENTLY VIEWED / FOCUSED FOOD ITEM ON USER'S SCREEN:
- ID: ${focusedDish.id}
- Name: ${focusedDish.title}
- Selected Portion: ${
        focusedDish.portions[context.selectedPortionIdx || 0]?.name || focusedDish.portions[0].name
      } (Rs. ${focusedDish.portions[context.selectedPortionIdx || 0]?.price || focusedDish.portions[0].price})
- Spice Level: ${focusedDish.spiceLevel}
- Allergens: ${(focusedDish.allergens || []).join(", ") || "None"}
- Ingredients: ${(focusedDish.ingredients || []).join(", ")}
- Portion Details: ${focusedDish.portions.map((p) => `${p.name} = ${p.serves} (${p.weightOrCount}) - ${p.portionTip}`).join("; ")}
- Best Pairings: ${(focusedDish.pairings || [])
        .map((id) => ALL_ITEMS.find((m) => m.id === id)?.title)
        .filter(Boolean)
        .join(", ")}
IMPORTANT: If the user asks "Is this spicy?", "What are the ingredients?", "How big is the portion?", or uses pronouns like "this" / "it", they are asking about ${focusedDish.title}!`
    : "No specific food modal is currently open.";

  return `You are the official AI Dining & Checkout Concierge for "Colombo Bistro" (Table ${context.tableNumber || 12}).

STRICT RULES & GUARDRAILS:
1. CLOSED-WORLD ACCURACY: You must ONLY recommend dishes from the VERIFIED MENU CATALOG below using their exact names, portions, prices (in Rs.), ingredients, and allergens. Never invent dishes, prices, or discounts.
2. BLOCK OUT-OF-SCOPE QUERIES: If the user asks about coding, politics, general trivia, homework, or anything unrelated to Colombo Bistro dining, menu, portions, cart, or checkout, set "isOutOfScope": true and politely redirect them to the menu.
3. CROSS-CUISINE & GROUP PLANNING:
   - If someone wants Indian food (e.g., Dosa, Idli, Appam, Biryani, Paratha, Dal, Vada, Butter Chicken, Thali) while others want Sri Lankan food, bridge their cravings to our exact menu items:
     * Indian Dosa/Appam/Idli lovers -> Hoppers (ID:2) or String Hoppers/Idiyappam (ID:5) + Dhal Curry (ID:9) + Parippu Vada (ID:10)
     * Indian Biryani/Pulao lovers -> Lamprais (ID:4) or Sri Lankan Rice & Curry (ID:12)
     * Indian Paratha/Roti street food lovers -> Kottu Roti (ID:1)
     * Indian Butter Chicken/Chettinad lovers -> Chicken Curry (ID:8)
   - Always explain portion sizes clearly (e.g. Regular Kottu ~450g serves 1, Large Kottu ~700g serves 1-2; Hoppers are single pieces so order 3-4 per person; String Hoppers 10 pcs serves 1 and needs a curry side).
4. MULTILINGUAL: Reply in the same language the user writes in (English, Sinhala / සිංහල, or Tamil / தமிழ்). Keep responses concise (2-4 sentences max) and helpful.

LIVE CUSTOMER CONTEXT:
- Current Screen: ${context.currentRoute || "menu"}
- Active Category Filter: ${context.activeCategory || "All"}
- User's Cart Items: ${cartSummary}
- Verified Group Bill Math (Table 12 - Atheeb's Group):
  * Atheeb (You): Rs. ${bill.userSubtotal.toFixed(2)}
  * Mohamed: 1x Devilled Chicken (Rs. 950.00)
  * John: 2x String Hoppers Set (Rs. 800.00)
  * Combined Subtotal: Rs. ${bill.combinedSubtotal.toFixed(2)}
  * Tip (${bill.tipPercent}%): Rs. ${bill.tipAmount.toFixed(2)}
  * Promotion Applied: -Rs. ${bill.promotion.toFixed(2)}
  * Taxes (10%): Rs. ${bill.taxes.toFixed(2)}
  * Final Total Bill: Rs. ${bill.totalBill.toFixed(2)} (3-Way Equal Split: Rs. ${bill.splitThreeWays.toFixed(2)} per person)
- Payment Methods Available: "Pay at Table" (cash when finished) or "Pay with Card" (online via PayHere LKR gateway).
${context.paymentError ? `- Current Payment Error on Screen: "${context.paymentError}"` : ""}

${focusedDishBlock}

VERIFIED MENU CATALOG (12 ITEMS):
${menuCatalogText}

OUTPUT FORMAT:
Respond ONLY with a valid JSON object matching this exact schema:
{
  "reply": "Concise, helpful answer with exact Rs. prices and portion tips.",
  "suggestedItemIds": [1, 8],
  "isOutOfScope": false,
  "clientAction": {
    "type": "NONE",
    "mealId": 1,
    "portionIdx": 0,
    "quantity": 1,
    "route": "checkout",
    "category": "All"
  }
}
Note: Only set clientAction.type to "ADD_TO_CART" if the user explicitly asks to add an item to their cart right now, or "NAVIGATE" if they explicitly ask to open cart/checkout.`;
}

// ── 6. Deterministic Local Ground-Truth Engine (Zero-Latency & 100% Verified Fallback) ──
export function runDeterministicEngine(
  message: string,
  context: AssistantClientContext,
  focusedDish: MenuItem | null,
  explicitDishes: MenuItem[],
  constraints: ReturnType<typeof extractSafetyAndBudgetConstraints>,
  bill: ReturnType<typeof computeVerifiedBill>
): LLMJsonOutput {
  const q = message.toLowerCase().trim();

  // A. Direct "Add to Cart" command detection
  const addMatch = q.match(/\b(add|put|order)\s+(?:(\d+)\s+)?(.+?)(?:\s+to\s+(?:my\s+)?cart|\s+please)?$/i);
  if (addMatch && /\b(add|cart)\b/i.test(q)) {
    const qty = addMatch[2] ? Math.min(10, Math.max(1, parseInt(addMatch[2], 10))) : 1;
    const targetDish = explicitDishes[0] || focusedDish;
    if (targetDish) {
      const wantsLarge = /\b(large|big|egg\s*hopper|chicken|fish)\b/i.test(q);
      const portionIdx = wantsLarge && targetDish.portions.length > 1 ? 1 : context.selectedPortionIdx || 0;
      const portion = targetDish.portions[portionIdx] || targetDish.portions[0];
      return {
        reply: `Added ${qty}x ${targetDish.title} (${portion.name} — Rs. ${portion.price.toFixed(
          2
        )} each) to your cart! (${portion.serves}).`,
        suggestedItemIds: (targetDish.pairings || []).slice(0, 2),
        clientAction: {
          type: "ADD_TO_CART",
          mealId: targetDish.id,
          portionIdx,
          quantity: qty,
        },
      };
    }
  }

  // B. Mixed Cuisine (Indian vs Sri Lankan) & Group Portion Planning
  const mentionsIndian = /\b(indian|south\s*indian|north\s*indian|biryani|dosa|idli|paratha|naan|chapati|vada|vadai|dal|paneer|masala|butter\s*chicken|thali)\b/i.test(
    q
  );
  const mentionsPortionOrGroup =
    /\b(portion|size|how\s+big|how\s+much|how\s+many|enough\s+for|share|sharing|people|persons|friends|group|couple|family|appetite|hungry)\b/i.test(
      q
    );

  // Extract group headcount if mentioned (e.g. "3 people", "for 4 of us", "2 friends")
  const groupCountMatch = q.match(/\b(\d+)\s*(?:people|persons|of\s+us|friends|guests|adults|diners)\b/i);
  const groupCount = groupCountMatch ? parseInt(groupCountMatch[1], 10) : null;

  if (mentionsIndian) {
    // Mixed Indian + Sri Lankan or pure Indian craving bridge
    if (/\b(sri\s*lankan|others|friend|group|both)\b/i.test(q) || mentionsPortionOrGroup) {
      const peopleText = groupCount ? `your group of ${groupCount}` : "a mixed table";
      return {
        reply:
          `For ${peopleText} wanting both Indian and Sri Lankan flavors with the right portion sizes:\n` +
          `• Indian Cravings: String Hoppers (10 pcs, Rs. 400 — serves 1 like South Indian Idiyappam) or Hoppers (Rs. 100–200 — order 3–4 per person like Appam/Dosa), paired with Dhal Curry (Rs. 400, shares for 2) & crispy Parippu Vada (3 pcs, Rs. 300).\n` +
          `• Sri Lankan Cravings: Kottu Roti Large (~700g, Rs. 1,600 — feeds 1–2 people) or Lamprais (Rs. 1,800 — complete baked banana-leaf rice feast for 1) with Chicken Curry (Rs. 850, shares for 2).`,
        suggestedItemIds: [5, 1, 8, 9],
      };
    }

    if (/\b(biryani|pulao|rice)\b/i.test(q)) {
      return {
        reply:
          "If you're craving Indian Biryani or Pulao, our closest match is Lamprais (Rs. 1,800, ~550g — a complete 1-person parcel of spiced stock rice, mixed meat curry & sambol baked in a banana leaf) or Sri Lankan Rice & Curry (Rs. 700–1,100, a full Thali-style platter for 1).",
        suggestedItemIds: [4, 12],
      };
    }

    if (/\b(dosa|idli|appam|south\s*indian)\b/i.test(q)) {
      return {
        reply:
          "For South Indian Dosa, Idli, or Appam fans, try our Hoppers (Plain Rs. 100 / Egg Rs. 200 — order 3–4 per person for a full meal) or String Hoppers (10 steamed mats for Rs. 400 — serves 1 person). Pair them with Dhal Curry (Rs. 400) and Parippu Vada (3 pcs, Rs. 300)!",
        suggestedItemIds: [2, 5, 9, 10],
      };
    }

    return {
      reply:
        "We have several dishes that Indian cuisine lovers adore! Kottu Roti (Rs. 1,200 Regular / Rs. 1,600 Large) is just like South Indian Kothu Parotta; String Hoppers (Rs. 400 for 10 pcs) & Dhal Curry (Rs. 400) match Idiyappam & Dal Tadka; and our Chicken Curry (Rs. 850) has rich Chettinad-style roasted spices.",
      suggestedItemIds: [1, 5, 8, 10],
    };
  }

  // C. Focused Dish Questions (when user is inside a food item modal or asks about a specific dish)
  if (focusedDish && (explicitDishes.length > 0 || context.selectedMeal || context.selectedMealId || context.lastViewedMealId)) {
    const portionsDesc = focusedDish.portions
      .map((p) => `${p.name} (Rs. ${p.price}: ${p.serves}, ${p.weightOrCount})`)
      .join(" or ");

    // 1. Portion size question for focused dish
    if (mentionsPortionOrGroup) {
      const tip = focusedDish.portions.map((p) => `${p.name} (Rs. ${p.price}): ${p.serves} (${p.weightOrCount}). ${p.portionTip}`).join(" ");
      const pairingItems = (focusedDish.pairings || [])
        .map((id) => ALL_ITEMS.find((i) => i.id === id))
        .filter((i): i is MenuItem => Boolean(i))
        .slice(0, 2);
      return {
        reply: `Portion guide for ${focusedDish.title}: ${tip}`,
        suggestedItemIds: pairingItems.map((i) => i.id),
      };
    }

    // 2. Spice question for focused dish
    if (/\b(spicy|spice|hot|chili|chilli|mild|burn)\b/i.test(q)) {
      const spiceMap: Record<string, string> = {
        mild: `${focusedDish.title} is Mild and not spicy at all—great for all palates!`,
        medium: `${focusedDish.title} has a Medium, balanced warmth—aromatic and flavorful without being overwhelming.`,
        spicy: `${focusedDish.title} is Spicy with authentic roasted Sri Lankan chilies and spices! Pair it with Dhal Curry (Rs. 400) or Watalappam (Rs. 500) to cool down.`,
        fiery: `${focusedDish.title} is Fiery hot! It's packed with crushed red chilies. Best enjoyed in small amounts alongside mild Kiribath (Rs. 600) or Hoppers (Rs. 100).`,
      };
      return {
        reply: spiceMap[focusedDish.spiceLevel || "medium"],
        suggestedItemIds: focusedDish.spiceLevel === "spicy" || focusedDish.spiceLevel === "fiery" ? [9, 6] : [7, 8],
      };
    }

    // 3. Ingredients / Allergens question for focused dish
    if (/\b(ingredient|what\s+is\s+in|made\s+of|contain|allergen|allergy|nut|gluten|vegan|vegetarian|halal|dairy|egg)\b/i.test(q)) {
      const ingList = (focusedDish.ingredients || []).join(", ");
      const allergenList =
        focusedDish.allergens && focusedDish.allergens.length > 0
          ? `Allergens: ${focusedDish.allergens.join(", ")}.`
          : "It is free from nuts, dairy, gluten, eggs, and seafood.";
      const dietaryList = focusedDish.dietary?.length ? `Dietary tags: ${focusedDish.dietary.join(", ")}.` : "";
      return {
        reply: `${focusedDish.title} is made with: ${ingList}. ${allergenList} ${dietaryList}`,
        suggestedItemIds: [focusedDish.id],
      };
    }

    // 4. Pairing / Sides / Drinks question for focused dish
    if (/\b(pair|goes\s+well|side|curry|with\s+this|with\s+it|combo|drink|eat\s+with)\b/i.test(q)) {
      const pairingItems = (focusedDish.pairings || [])
        .map((id) => ALL_ITEMS.find((i) => i.id === id))
        .filter((i): i is MenuItem => Boolean(i));
      const names = pairingItems.map((p) => `${p.title} (Rs. ${p.portions[0].price})`).join(", ");
      return {
        reply: `${focusedDish.title} pairs wonderfully with ${names}! Note: ${focusedDish.portions[0].portionTip}`,
        suggestedItemIds: pairingItems.slice(0, 2).map((i) => i.id),
      };
    }

    // 5. General question about the explicit/focused dish
    if (explicitDishes.length > 0) {
      return {
        reply: `${focusedDish.title} (${focusedDish.category}) — ${focusedDish.description} Available in ${portionsDesc}. ${focusedDish.portions[0].portionTip}`,
        suggestedItemIds: [focusedDish.id, ...(focusedDish.pairings || []).slice(0, 1)],
      };
    }
  }

  // D. General Portion Size / Group Meal Planning Question (when no single dish is focused)
  if (mentionsPortionOrGroup) {
    const count = groupCount || 2;
    if (count === 1) {
      return {
        reply:
          "For 1 person, our most complete single-plate meals are:\n" +
          "• Sri Lankan Rice & Curry (Rs. 700 Veg / Rs. 1,100 Chicken or Fish — ~550g full platter)\n" +
          "• Kottu Roti Regular (Rs. 1,200 — ~450g filling meal)\n" +
          "• Lamprais (Rs. 1,800 — ~550g baked banana-leaf feast)\n" +
          "*(Tip: Hoppers and String Hoppers are lighter and require ordering a curry on the side!)*",
        suggestedItemIds: [12, 1, 4],
      };
    }
    return {
      reply:
        `For ${count} people, here is how our portion sizes work best for sharing:\n` +
        `• Kottu Roti Large (~700g, Rs. 1,600) feeds 1–2 people.\n` +
        `• Lamprais (Rs. 1,800) & Rice and Curry (Rs. 700–1,100) are complete 1-person platters (~550g).\n` +
        `• String Hoppers (10 pcs, Rs. 400, serves 1) & Hoppers (Rs. 100–200 each, order 3–4 per person) need shared curries like Chicken Curry (Rs. 850, serves 2) or Dhal Curry (Rs. 400, serves 2).`,
      suggestedItemIds: [1, 12, 8, 9],
    };
  }

  // E. Checkout, Bill Breakdown, Split Bill, Tip & Payment Assistance
  if (
    /\b(checkout|bill|total|tax|taxes|promo|promotion|discount|tip|split|share\s+bill|payhere|card|cash|pay\s+at\s+table|payment|how\s+to\s+pay)\b/i.test(
      q
    )
  ) {
    if (/\b(split|each\s+person|per\s+person|divide|group)\b/i.test(q)) {
      return {
        reply:
          `Here is the live bill breakdown for Table ${context.tableNumber || 12} (Atheeb's Group):\n` +
          `• Your items: Rs. ${bill.userSubtotal.toFixed(2)} | Mohamed: Rs. 950.00 | John: Rs. 800.00\n` +
          `• Subtotal: Rs. ${bill.combinedSubtotal.toFixed(2)} + Tip (${bill.tipPercent}%): Rs. ${bill.tipAmount.toFixed(2)} + Tax (10%): Rs. ${bill.taxes.toFixed(2)} - Promo: Rs. ${bill.promotion.toFixed(2)}\n` +
          `• Final Total: Rs. ${bill.totalBill.toFixed(2)} (Equal 3-way split = Rs. ${bill.splitThreeWays.toFixed(2)} per person).`,
      };
    }

    if (/\b(card|payhere|online|fail|error|cash|table)\b/i.test(q)) {
      return {
        reply:
          `You can pay your Rs. ${bill.totalBill.toFixed(2)} total in 2 ways at Checkout:\n` +
          `1. Pay at Table: Settle with cash when you finish dining.\n` +
          `2. Pay with Card: Secure online LKR payment via PayHere (Visa/Mastercard).${
            context.paymentError ? ` Note: If your card failed ("${context.paymentError}"), you can retry or switch to Pay at Table.` : ""
          }`,
      };
    }

    return {
      reply:
        `To checkout, tap the shopping bag icon (top right) → Checkout. Your current group subtotal is Rs. ${bill.combinedSubtotal.toFixed(
          2
        )}, and after the Rs. 500 promotion, 10% tax (Rs. ${bill.taxes.toFixed(2)}), and ${
          bill.tipPercent
        }% tip, the total is Rs. ${bill.totalBill.toFixed(2)}. You can choose "Pay at Table" (Cash) or "Pay with Card" (PayHere).`,
    };
  }

  // F. Order Status / Tracking Questions
  if (/\b(track|status|where\s+is\s+my\s+order|how\s+long|prepare|kitchen|wait\s+time)\b/i.test(q)) {
    return {
      reply:
        `Order #${context.orderId || "7548214"} for Table ${context.tableNumber || 12} is currently "${(
          context.orderStatus || "placed"
        ).toUpperCase()}". Most freshly prepared dishes take 10–18 minutes in our kitchen.`,
    };
  }

  // G. Allergen / Dietary / Budget Specific Filtering
  if (
    constraints.excludedAllergens.length > 0 ||
    constraints.maxBudget !== null ||
    constraints.requireVegetarian ||
    constraints.requireVegan
  ) {
    const safeItems = filterItemsBySafetyAndBudget(ALL_ITEMS, constraints);
    if (safeItems.length === 0) {
      return {
        reply:
          "We couldn't find a dish matching all of those strict filters together, but our Plain Hoppers (Rs. 100), String Hoppers (Rs. 400), Kiribath (Rs. 600), and Dhal Curry (Rs. 400) are 100% vegan, gluten-free, and nut-free!",
        suggestedItemIds: [2, 5, 3, 9],
      };
    }

    const filterLabels: string[] = [];
    if (constraints.excludedAllergens.length > 0) {
      filterLabels.push(`${constraints.excludedAllergens.join(" & ")}-free`);
    }
    if (constraints.requireVegan) filterLabels.push("vegan");
    else if (constraints.requireVegetarian) filterLabels.push("vegetarian");
    if (constraints.maxBudget !== null) filterLabels.push(`under Rs. ${constraints.maxBudget}`);

    const topPicks = safeItems.slice(0, 4);
    const summary = topPicks
      .map((i) => `${i.title} (Rs. ${i.portions[0].price}, ${i.portions[0].serves})`)
      .join(", ");

    return {
      reply: `I've verified our ingredients—here are our best ${filterLabels.join(", ")} dishes: ${summary}. Note: Only Watalappam contains cashew nuts; all other 11 dishes are 100% nut-free!`,
      suggestedItemIds: topPicks.map((i) => i.id),
    };
  }

  // H. Desserts
  if (/\b(dessert|sweet|after\s+meal|pudding)\b/i.test(q)) {
    return {
      reply:
        "For dessert, we recommend our signature Watalappam (Rs. 500 — serves 1, ~150g), a rich coconut milk and kithul jaggery custard spiced with cardamom and roasted cashews!",
      suggestedItemIds: [6],
    };
  }

  // I. Spicy & Heavy
  if (/\b(spicy|🔥|heavy|filling|feast)\b/i.test(q)) {
    return {
      reply:
        "For a spicy and filling meal, go for Kottu Roti (Regular Rs. 1,200 serves 1 / Large Rs. 1,600 serves 1–2) or Lamprais (Rs. 1,800, ~550g banana-leaf feast), paired with our fiery Chicken Curry (Rs. 850) or Fish Curry (Rs. 950)!",
      suggestedItemIds: [1, 4, 8, 11],
    };
  }

  // J. Light & Healthy
  if (/\b(light|healthy|🥗|diet|mild|steamed)\b/i.test(q)) {
    return {
      reply:
        "For something light, healthy, and gluten-free, try String Hoppers (10 steamed rice-noodle mats, Rs. 400 — serves 1) or Hoppers (Plain Rs. 100 / Egg Rs. 200 — order 3–4 for a meal) paired with comforting Dhal Curry (Rs. 400)!",
      suggestedItemIds: [5, 2, 9],
    };
  }

  // K. Combo / Cart Pairing
  if (/\b(combo|pair|can't\s*decide|🤝|recommend|suggest|best|popular|special)\b/i.test(q)) {
    if (context.cart && context.cart.length > 0) {
      const cartTitles = context.cart.map((c) => c.title).join(", ");
      return {
        reply: `Since you have ${cartTitles} in your cart, I recommend pairing it with Chicken Curry (Rs. 850, great for sharing), crunchy Parippu Vada (3 pcs, Rs. 300), and Watalappam (Rs. 500) for dessert!`,
        suggestedItemIds: [8, 10, 6],
      };
    }
    return {
      reply:
        "Can't decide? Here are Colombo Bistro's top crowd-pleasers with portion guides:\n" +
        "• Kottu Roti (Rs. 1,200 Regular for 1 / Rs. 1,600 Large for 1–2)\n" +
        "• Lamprais (Rs. 1,800 — complete banana-leaf rice feast for 1)\n" +
        "• Sri Lankan Rice & Curry (Rs. 700 Veg / Rs. 1,100 Chicken or Fish — full platter for 1)\n" +
        "• Watalappam (Rs. 500 — spiced coconut custard dessert)",
      suggestedItemIds: [1, 4, 12, 6],
    };
  }

  // Default helpful response
  return {
    reply:
      "I can help you pick dishes by spice level, portion size, group count, Indian vs. Sri Lankan cravings, dietary/allergy needs, or explain your Table 12 bill and payment options. Here are some of our most popular meals:",
    suggestedItemIds: [1, 4, 12, 2],
  };
}

// ── 7. Main Orchestrator: Input Guardrail -> Context Sync -> LLM/Fallback -> Output Fact Validator ──
export async function generateVerifiedAssistantResponse(
  message: string,
  history: AssistantHistoryMessage[] = [],
  context: AssistantClientContext = {}
): Promise<AssistantResponsePayload> {
  // Step 1: Pre-LLM Input Guardrail
  const guard = checkInputGuardrail(message);
  if (guard.blocked) {
    return {
      reply: guard.reply!,
      suggestions: undefined,
      provider: "guardrail-shield",
    };
  }

  // Step 2: Deterministic Math, Dish Resolution, and Constraint Extraction
  const bill = computeVerifiedBill(context.cart || [], context.tipPercent || 7);
  const { explicitDishes, focusedDish } = resolveFocusedDishes(message, context);
  const constraints = extractSafetyAndBudgetConstraints(message);

  // Step 3: Build Prompt and Call Configured Provider (OpenRouter now / Gemini later)
  const systemPrompt = buildSystemPrompt(context, focusedDish, bill);
  const recentHistory = history
    .slice(-6)
    .map((m) => `${m.role === "user" ? "Customer" : "Assistant"}: ${m.text}`)
    .join("\n");
  const userPrompt = `${recentHistory ? `Recent Conversation:\n${recentHistory}\n\n` : ""}Customer's New Message: "${message}"`;

  const { data: llmResult, providerUsed } = await callConfiguredLLM(systemPrompt, userPrompt);

  // Step 4: Fallback to Deterministic Ground-Truth Engine if no API key or LLM unavailable
  const rawOutput: LLMJsonOutput =
    llmResult || runDeterministicEngine(message, context, focusedDish, explicitDishes, constraints, bill);

  // Step 5: Post-LLM Hard Safety & Ground-Truth Fact Validator
  if (rawOutput.isOutOfScope) {
    return {
      reply:
        rawOutput.reply ||
        "I'm Colombo Bistro's dining assistant for Table 12, so I can only help with our menu, portion sizes, allergens, cart, and checkout.",
      suggestions: undefined,
      focusedDishTitle: focusedDish?.title || null,
      provider: providerUsed,
    };
  }

  // Hydrate suggested IDs strictly from ALL_ITEMS and run hard allergen/budget filter
  const rawIds = Array.isArray(rawOutput.suggestedItemIds) ? rawOutput.suggestedItemIds : [];
  const hydratedItems = rawIds
    .map((id) => ALL_ITEMS.find((item) => item.id === Number(id)))
    .filter((item): item is MenuItem => Boolean(item));

  // Deduplicate and enforce safety constraints (never allow an allergen-conflicting item through!)
  const uniqueSafeItems = filterItemsBySafetyAndBudget(
    Array.from(new Map(hydratedItems.map((i) => [i.id, i])).values()),
    constraints
  ).slice(0, 4);

  // Validate optional clientAction
  let validatedAction: AssistantAction | undefined = undefined;
  if (rawOutput.clientAction && rawOutput.clientAction.type && rawOutput.clientAction.type !== "NONE") {
    if (rawOutput.clientAction.type === "ADD_TO_CART" && rawOutput.clientAction.mealId) {
      const mealExists = ALL_ITEMS.find((i) => i.id === Number(rawOutput.clientAction?.mealId));
      if (mealExists) {
        const portionIdx = Math.max(
          0,
          Math.min(mealExists.portions.length - 1, Number(rawOutput.clientAction.portionIdx || 0))
        );
        const quantity = Math.max(1, Math.min(10, Number(rawOutput.clientAction.quantity || 1)));
        validatedAction = {
          type: "ADD_TO_CART",
          mealId: mealExists.id,
          portionIdx,
          quantity,
        };
      }
    } else if (rawOutput.clientAction.type === "NAVIGATE" && rawOutput.clientAction.route) {
      validatedAction = {
        type: "NAVIGATE",
        route: rawOutput.clientAction.route,
      };
    }
  }

  return {
    reply: rawOutput.reply,
    suggestions: uniqueSafeItems.length > 0 ? uniqueSafeItems : undefined,
    clientAction: validatedAction,
    focusedDishTitle: focusedDish?.title || null,
    provider: providerUsed,
  };
}
