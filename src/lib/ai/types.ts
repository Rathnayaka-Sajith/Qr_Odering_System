import { ALL_ITEMS, MenuItem } from "@/lib/data";
import { AI_DEFAULTS, AI_LIMITS } from "./config";

export function resolveMealIdFromTitle(rawTitle: string): number | undefined {
  const lower = rawTitle.trim().toLowerCase();
  if (!lower) return undefined;
  const sorted = [...ALL_ITEMS].sort((a, b) => b.title.length - a.title.length);
  for (const item of sorted) {
    const itemLower = item.title.toLowerCase();
    if (lower === itemLower || lower.startsWith(`${itemLower} (`) || lower.includes(itemLower)) {
      return item.id;
    }
  }
  return undefined;
}

export type AllergenType = "gluten" | "eggs" | "dairy" | "nuts" | "seafood" | "coconut";
export type DietaryType = "vegetarian" | "vegan";
export type SpicePref = "mild" | "medium" | "spicy" | "extra_spicy";

export interface GuestProfile {
  id: string;
  label: string;
  allergies?: string[];
  dislikes?: string[];
  likes?: string[];
  notes?: string[];
  unsafeDishIds?: number[];
  spice?: SpicePref;
  dietary?: string[];
}

export interface OrderedItemRecord {
  mealId?: number;
  title: string;
  price: number;
  quantity: number;
  guestId?: string;
  orderedAt: string;
}

export interface TableAIMemory {
  partySize: number | null;
  pendingOrder: string | null; // e.g. "Kottu Roti (choosing Regular vs Large)"
  waiterNotes: string[];
  guests: GuestProfile[];
  sharedPrefs: string[];
  budgetLimit: number | null;
  orderedItems: OrderedItemRecord[];
  lastSuggestedIds: number[];
}

export interface GuestPatch {
  id: string;
  label?: string | null;
  allergies?: string[] | null;
  dislikes?: string[] | null;
  likes?: string[] | null;
  notes?: string[] | null;
  unsafeDishIds?: number[] | null;
  spice?: SpicePref | null;
  dietary?: string[] | null;
}

export interface MemoryPatch {
  partySize?: number | null;
  pendingOrder?: string | null;
  newNotes?: string[] | null;
  upsertGuests?: GuestPatch[] | null;
  addSharedPrefs?: string[] | null;
  budgetLimit?: number | null;
}

export const DEFAULT_TABLE_MEMORY: TableAIMemory = {
  partySize: null,
  pendingOrder: null,
  waiterNotes: [],
  guests: [{ id: AI_DEFAULTS.primaryGuestId, label: AI_DEFAULTS.primaryGuestLabel }],
  sharedPrefs: [],
  budgetLimit: null,
  orderedItems: [],
  lastSuggestedIds: [],
};

// Keep backward-compatible alias for any external references
export type SessionMemory = TableAIMemory;
export const DEFAULT_SESSION_MEMORY = DEFAULT_TABLE_MEMORY;

function dedupeLowerStrings(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  return Array.from(new Set(list.map((v) => String(v).trim().toLowerCase()).filter(Boolean)));
}

function dedupeTrimStrings(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  return Array.from(new Set(list.map((v) => String(v).trim()).filter(Boolean)));
}

function dedupePositiveInts(list: unknown): number[] {
  if (!Array.isArray(list)) return [];
  return Array.from(
    new Set(list.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 1))
  );
}

/**
 * Build a sparse guest object containing `id` and `label` plus ONLY the
 * dynamic preference/safety fields that actually have data for this guest.
 */
export function buildSparseGuest(raw: {
  id: string;
  label?: string | null;
  allergies?: unknown;
  dislikes?: unknown;
  likes?: unknown;
  notes?: unknown;
  unsafeDishIds?: unknown;
  spice?: unknown;
  dietary?: unknown;
}): GuestProfile {
  const id = String(raw.id).trim();
  const label =
    typeof raw.label === "string" && raw.label.trim()
      ? raw.label.trim()
      : id === AI_DEFAULTS.secondaryGuestId
        ? AI_DEFAULTS.secondaryGuestLabel
        : id === AI_DEFAULTS.primaryGuestId
          ? AI_DEFAULTS.primaryGuestLabel
          : id;

  const profile: GuestProfile = { id, label };

  const allergies = dedupeLowerStrings(raw.allergies);
  if (allergies.length > 0) profile.allergies = allergies;

  const dislikes = dedupeLowerStrings(raw.dislikes);
  if (dislikes.length > 0) profile.dislikes = dislikes;

  const likes = dedupeLowerStrings(raw.likes);
  if (likes.length > 0) profile.likes = likes;

  const notes = dedupeTrimStrings(raw.notes);
  if (notes.length > 0) profile.notes = notes;

  const unsafeDishIds = dedupePositiveInts(raw.unsafeDishIds);
  if (unsafeDishIds.length > 0 && allergies.length > 0) {
    profile.unsafeDishIds = unsafeDishIds;
  }

  if (
    raw.spice === "mild" ||
    raw.spice === "medium" ||
    raw.spice === "spicy" ||
    raw.spice === "extra_spicy"
  ) {
    profile.spice = raw.spice;
  }

  const dietary = dedupeLowerStrings(raw.dietary);
  if (dietary.length > 0) profile.dietary = dietary;

  return profile;
}

export function normalizeTableMemory(raw: unknown): TableAIMemory {
  if (!raw || typeof raw !== "object") {
    return {
      ...DEFAULT_TABLE_MEMORY,
      waiterNotes: [],
      guests: DEFAULT_TABLE_MEMORY.guests.map((g) => buildSparseGuest(g)),
    };
  }
  const obj = raw as Record<string, unknown>;
  const rawGuests = Array.isArray(obj.guests) ? obj.guests : [];
  const guests: GuestProfile[] = rawGuests
    .filter(
      (g): g is Record<string, unknown> =>
        Boolean(g) && typeof g === "object" && typeof (g as Record<string, unknown>).id === "string"
    )
    .map((g) =>
      buildSparseGuest({
        id: String(g.id),
        label: typeof g.label === "string" ? g.label : undefined,
        allergies: g.allergies,
        dislikes: g.dislikes,
        likes: g.likes,
        notes: g.notes,
        unsafeDishIds: g.unsafeDishIds,
        spice: g.spice,
        dietary: g.dietary,
      })
    );

  if (guests.length === 0) {
    guests.push({ id: AI_DEFAULTS.primaryGuestId, label: AI_DEFAULTS.primaryGuestLabel });
  }

  const waiterNotes = Array.isArray(obj.waiterNotes)
    ? Array.from(new Set(obj.waiterNotes.map((note) => String(note).trim()).filter(Boolean))).slice(
        -AI_LIMITS.maxWaiterNotes
      )
    : [];

  return {
    partySize:
      typeof obj.partySize === "number" && Number.isInteger(obj.partySize) && obj.partySize >= 1
        ? obj.partySize
        : null,
    pendingOrder:
      typeof obj.pendingOrder === "string" && obj.pendingOrder.trim()
        ? obj.pendingOrder.trim()
        : null,
    waiterNotes,
    guests,
    sharedPrefs: Array.isArray(obj.sharedPrefs)
      ? Array.from(new Set(obj.sharedPrefs.map((p) => String(p).trim()).filter(Boolean)))
      : [],
    budgetLimit: typeof obj.budgetLimit === "number" && Number.isFinite(obj.budgetLimit) ? obj.budgetLimit : null,
    orderedItems: Array.isArray(obj.orderedItems) ? (obj.orderedItems as OrderedItemRecord[]) : [],
    lastSuggestedIds: Array.isArray(obj.lastSuggestedIds)
      ? obj.lastSuggestedIds.map((id) => Number(id)).filter((id) => Number.isFinite(id))
      : [],
  };
}

export function applyMemoryPatch(current: TableAIMemory, patch?: MemoryPatch): TableAIMemory {
  const base = normalizeTableMemory(current);
  if (!patch) return base;

  const nextGuests = base.guests.map((g) => buildSparseGuest(g));

  if (Array.isArray(patch.upsertGuests)) {
    for (const gp of patch.upsertGuests) {
      if (!gp || !gp.id) continue;
      const cleanId = gp.id.trim();
      const idx = nextGuests.findIndex((g) => g.id === cleanId);
      if (idx >= 0) {
        const existing = nextGuests[idx];
        nextGuests[idx] = buildSparseGuest({
          id: cleanId,
          label: gp.label && gp.label.trim() ? gp.label.trim() : existing.label,
          allergies: [...(existing.allergies || []), ...(Array.isArray(gp.allergies) ? gp.allergies : [])],
          dislikes: [...(existing.dislikes || []), ...(Array.isArray(gp.dislikes) ? gp.dislikes : [])],
          likes: [...(existing.likes || []), ...(Array.isArray(gp.likes) ? gp.likes : [])],
          notes: [...(existing.notes || []), ...(Array.isArray(gp.notes) ? gp.notes : [])],
          unsafeDishIds: [
            ...(existing.unsafeDishIds || []),
            ...(Array.isArray(gp.unsafeDishIds) ? gp.unsafeDishIds : []),
          ],
          spice: gp.spice ?? existing.spice,
          dietary: [...(existing.dietary || []), ...(Array.isArray(gp.dietary) ? gp.dietary : [])],
        });
      } else {
        nextGuests.push(
          buildSparseGuest({
            id: cleanId,
            label: gp.label,
            allergies: gp.allergies,
            dislikes: gp.dislikes,
            likes: gp.likes,
            notes: gp.notes,
            unsafeDishIds: gp.unsafeDishIds,
            spice: gp.spice,
            dietary: gp.dietary,
          })
        );
      }
    }
  }

  const incomingNotes = [
    ...(Array.isArray(patch.newNotes) ? patch.newNotes : []),
    ...(Array.isArray(patch.addSharedPrefs) ? patch.addSharedPrefs : []),
  ]
    .map((n) => String(n).trim())
    .filter(Boolean);

  const nextWaiterNotes = Array.from(new Set([...base.waiterNotes, ...incomingNotes])).slice(
    -AI_LIMITS.maxWaiterNotes
  );

  const nextSharedPrefs = Array.isArray(patch.addSharedPrefs)
    ? Array.from(new Set([...base.sharedPrefs, ...patch.addSharedPrefs.map((pref) => pref.trim()).filter(Boolean)]))
    : base.sharedPrefs;

  const nextBudget =
    patch.budgetLimit !== undefined ? patch.budgetLimit : base.budgetLimit;

  const nextPartySize =
    typeof patch.partySize === "number" && Number.isInteger(patch.partySize) && patch.partySize >= 1
      ? patch.partySize
      : base.partySize;

  if (nextPartySize && nextPartySize > 1) {
    const cappedPartySize = Math.min(nextPartySize, AI_LIMITS.maxPartySize);
    for (let i = 1; i <= cappedPartySize; i++) {
      const guestId = `g${i}`;
      if (!nextGuests.some((guest) => guest.id === guestId)) {
        nextGuests.push({ id: guestId, label: `Guest ${i}` });
      }
    }
  }

  const nextPendingOrder =
    patch.pendingOrder !== undefined
      ? typeof patch.pendingOrder === "string" && patch.pendingOrder.trim()
        ? patch.pendingOrder.trim()
        : null
      : base.pendingOrder;

  return {
    ...base,
    partySize: nextPartySize,
    pendingOrder: nextPendingOrder,
    waiterNotes: nextWaiterNotes,
    guests: nextGuests,
    sharedPrefs: nextSharedPrefs,
    budgetLimit: nextBudget,
  };
}

export interface AssistantCartItem {
  id: number;
  title: string;
  price: number;
  quantity: number;
  guestId?: string;
}

export interface AssistantClientContext {
  sessionId?: string;
  guestId?: string;
  restaurantId?: string;
  tableNumber?: number;
  currentRoute?: "menu" | "cart" | "checkout" | "payment" | "order-tracking" | "success";
  activeCategory?: string;
  searchQuery?: string;
  cartItemCount?: number;
  activeDishId?: number | null;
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
  sessionMemory?: TableAIMemory;
}

export interface AssistantHistoryMessage {
  role: "ai" | "user";
  text: string;
}

export interface AddToCartActionItem {
  mealId: number;
  portionIdx?: number;
  quantity?: number;
  guestId?: string;
}

export interface AssistantAction {
  type: "ADD_TO_CART" | "NAVIGATE" | "FILTER_CATEGORY" | "OPEN_MEAL" | "NONE";
  mealId?: number;
  portionIdx?: number;
  quantity?: number;
  guestId?: string;
  items?: AddToCartActionItem[];
  route?: string;
  category?: string;
}

export interface AssistantResponsePayload {
  reply: string;
  suggestions?: MenuItem[];
  clientAction?: AssistantAction;
  focusedDishTitle?: string | null;
  updatedMemory?: TableAIMemory;
  updatedSessionMemory?: TableAIMemory;
  adaptiveQuickChips?: string[];
  provider?: string;
}
