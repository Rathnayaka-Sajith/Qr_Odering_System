import { ALL_ITEMS, MenuItem, Portion } from "@/lib/data";
import { DEFAULT_FALLBACK_IMAGE } from "@/lib/customer-config";

export interface DbMenuItemWithRelations {
  ItemID: string;
  RestaurantID: string;
  Name: string;
  Description: string | null;
  Price: { toString(): string } | number;
  AvailabilityStatus: "AVAILABLE" | "SOLD_OUT" | "HIDDEN";
  Category?: string | null;
  ImageURL?: string | null;
  Tags: {
    Tag: {
      tagID: string;
      Name: string;
      Description: string | null;
    };
  }[];
  Offers: {
    OfferID: string;
    DiscountType: string;
    Value: { toString(): string } | number;
    Criteria: string | null;
  }[];
}

/**
 * Generates a deterministic positive numeric ID for a database `ItemID`.
 * Preserves the suffix for `ITEM-<n>` IDs and hashes custom IDs otherwise.
 */
function stableNumericId(itemId: string, fallbackIndex: number): number {
  const numMatch = itemId.match(/^ITEM-(\d+)$/i);
  if (numMatch) {
    return parseInt(numMatch[1], 10);
  }
  let hash = 0;
  for (let i = 0; i < itemId.length; i++) {
    hash = (hash * 31 + itemId.charCodeAt(i)) % 100000;
  }
  return hash || fallbackIndex + 1;
}

/**
 * Maps a Prisma `MenuItem` (with its tags and offers) into the UI `MenuItem` shape.
 * Always treats the database `Price` as authoritative so displayed totals match server billing.
 */
export function mapDbMenuItem(
  dbItem: DbMenuItemWithRelations,
  index: number
): MenuItem {
  const numericId = stableNumericId(dbItem.ItemID, index);
  const dbPrice = Number(dbItem.Price);

  // Match optional visual/AI metadata from the local catalog if available
  const catalogMatch =
    ALL_ITEMS.find((item) => item.id === numericId) ??
    ALL_ITEMS.find(
      (item) => item.title.toLowerCase() === dbItem.Name.toLowerCase()
    );

  const tags = dbItem.Tags.map((t) => ({
    tagID: t.Tag.tagID,
    name: t.Tag.Name,
    description: t.Tag.Description,
  }));

  const offers = dbItem.Offers.map((o) => ({
    offerID: o.OfferID,
    discountType: o.DiscountType,
    value: Number(o.Value),
    criteria: o.Criteria,
  }));

  // Use the single authoritative database Price so cart & checkout totals always match POST /api/orders
  const basePortion = catalogMatch?.portions?.[0];
  const portions: Portion[] = [
    {
      ...(basePortion ?? {}),
      name: basePortion?.name || "Regular",
      price: dbPrice,
    },
  ];

  // Prefer the real Supabase ImageURL (uploaded via Admin -> Supabase Storage bucket `menu-images`),
  // then fall back to local catalog image, then restaurant logo.
  const dbImageUrl = dbItem.ImageURL?.trim() || "";
  const resolvedImage =
    dbImageUrl || catalogMatch?.image || DEFAULT_FALLBACK_IMAGE;

  // Prefer explicit DB Category when set and non-default, otherwise use catalog match or DB Category
  const dbCategory = dbItem.Category?.trim() || "";
  const resolvedCategory =
    dbCategory && dbCategory !== "Main Course"
      ? dbCategory
      : catalogMatch?.category ?? (dbCategory || tags[0]?.name || "Specials");

  return {
    ...(catalogMatch ?? {}),
    id: numericId,
    itemId: dbItem.ItemID,
    databaseId: dbItem.ItemID,
    title: dbItem.Name,
    description: dbItem.Description ?? catalogMatch?.description ?? "",
    category: resolvedCategory,
    portions,
    image: resolvedImage,
    availabilityStatus: dbItem.AvailabilityStatus,
    tags,
    offers,
  };
}
