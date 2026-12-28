import { ALL_ITEMS, MenuItem } from "@/lib/data";
import { prisma } from "@/lib/db";
import { AI_DEFAULTS, AI_LIMITS, withTimeout } from "./config";

export interface ActiveOfferSummary {
  offerId: string;
  discountType: string;
  value: number;
  criteria: string | null;
}

export interface LiveCatalog {
  availableItems: MenuItem[];
  soldOutTitles: string[];
  activeOffers: ActiveOfferSummary[];
  source: "supabase" | "static-fallback";
}

interface CacheEntry {
  fetchedAt: number;
  expiresAt: number;
  data: LiveCatalog;
}

const catalogCache = new Map<string, CacheEntry>();
const inFlightRefresh = new Map<string, Promise<void>>();

export function clearCatalogCache(): void {
  catalogCache.clear();
  inFlightRefresh.clear();
}

async function fetchCatalogFromSupabase(restaurantId: string): Promise<LiveCatalog> {
  if (!process.env.DATABASE_URL) {
    return {
      availableItems: ALL_ITEMS,
      soldOutTitles: [],
      activeOffers: [],
      source: "static-fallback",
    };
  }

  const [dbItems, dbOffers] = await withTimeout(
    Promise.all([
      prisma.menuItem.findMany({
        where: { RestaurantID: restaurantId },
        include: { Tags: { include: { Tag: true } } },
      }),
      prisma.offer.findMany(),
    ]),
    AI_LIMITS.catalogDbTimeoutMs,
    "Catalog DB query"
  );

  const activeOffers: ActiveOfferSummary[] = (dbOffers || []).map((o) => ({
    offerId: o.OfferID,
    discountType: String(o.DiscountType),
    value: Number(o.Value),
    criteria: o.Criteria,
  }));

  if (!dbItems || dbItems.length === 0) {
    return {
      availableItems: ALL_ITEMS,
      soldOutTitles: [],
      activeOffers,
      source: "static-fallback",
    };
  }

  const availableItems: MenuItem[] = [];
  const soldOutTitles: string[] = [];

  for (const staticItem of ALL_ITEMS) {
    const dbMatch = dbItems.find(
      (d) =>
        d.ItemID === `ITEM-${staticItem.id}` ||
        d.Name.trim().toLowerCase() === staticItem.title.trim().toLowerCase()
    );

    if (!dbMatch) {
      availableItems.push(staticItem);
      continue;
    }

    if (dbMatch.AvailabilityStatus === "SOLD_OUT" || dbMatch.AvailabilityStatus === "HIDDEN") {
      soldOutTitles.push(dbMatch.Name || staticItem.title);
      continue;
    }

    const livePrice = Number(dbMatch.Price);
    const updatedPortions = staticItem.portions.map((p, idx) =>
      idx === 0 && Number.isFinite(livePrice) && livePrice > 0
        ? { ...p, price: livePrice }
        : p
    );

    const tagNames = (dbMatch.Tags || [])
      .map((t) => t.Tag?.Name?.toLowerCase())
      .filter((n): n is string => Boolean(n));

    const mergedDietary = Array.from(
      new Set([
        ...(staticItem.dietary || []),
        ...(tagNames.includes("vegetarian") ? (["vegetarian"] as const) : []),
      ])
    );

    availableItems.push({
      ...staticItem,
      title: dbMatch.Name || staticItem.title,
      description: dbMatch.Description || staticItem.description,
      portions: updatedPortions,
      dietary: mergedDietary,
      isPopular: staticItem.isPopular || tagNames.includes("chef special"),
    });
  }

  return {
    availableItems: availableItems.length > 0 ? availableItems : ALL_ITEMS,
    soldOutTitles,
    activeOffers,
    source: "supabase",
  };
}

function triggerBackgroundRefresh(restaurantId: string): void {
  if (inFlightRefresh.has(restaurantId)) return;

  const refreshPromise = fetchCatalogFromSupabase(restaurantId)
    .then((fresh) => {
      const now = Date.now();
      // Only overwrite stale supabase cache if fresh fetch succeeded from supabase or cache was static
      const existing = catalogCache.get(restaurantId);
      if (fresh.source === "supabase" || !existing || existing.data.source !== "supabase") {
        catalogCache.set(restaurantId, {
          fetchedAt: now,
          expiresAt: now + AI_LIMITS.catalogTtlMs,
          data: fresh,
        });
      }
    })
    .catch((err) => {
      console.warn("[AI Catalog] Background refresh failed, keeping stale cache:", err);
    })
    .finally(() => {
      inFlightRefresh.delete(restaurantId);
    });

  inFlightRefresh.set(restaurantId, refreshPromise);
}

export async function getLiveMenuCatalog(
  restaurantId: string = AI_DEFAULTS.restaurantId
): Promise<LiveCatalog> {
  const key = restaurantId || AI_DEFAULTS.restaurantId;
  const now = Date.now();
  const cached = catalogCache.get(key);

  if (cached && now < cached.expiresAt) {
    return cached.data;
  }

  // Serve cached menu immediately while refreshing in the background.
  if (cached) {
    triggerBackgroundRefresh(key);
    return cached.data;
  }

  try {
    const fresh = await fetchCatalogFromSupabase(key);
    const doneAt = Date.now();
    catalogCache.set(key, {
      fetchedAt: doneAt,
      expiresAt: doneAt + AI_LIMITS.catalogTtlMs,
      data: fresh,
    });
    return fresh;
  } catch (err) {
    console.warn("[AI Catalog] Supabase cold fetch failed, using static menu fallback:", err);
    return {
      availableItems: ALL_ITEMS,
      soldOutTitles: [],
      activeOffers: [],
      source: "static-fallback",
    };
  }
}
