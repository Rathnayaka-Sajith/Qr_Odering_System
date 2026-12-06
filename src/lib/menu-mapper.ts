import { ALL_ITEMS, MenuItem, Portion } from "@/lib/data";

export interface DbMenuItemWithRelations {
  ItemID: string;
  RestaurantID: string;
  Name: string;
  Description: string | null;
  Price: { toString(): string } | number;
  AvailabilityStatus: "AVAILABLE" | "SOLD_OUT" | "HIDDEN";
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

export function mapDbMenuItem(
  dbItem: DbMenuItemWithRelations,
  index: number
): MenuItem {
  const numericId = stableNumericId(dbItem.ItemID, index);
  const dbPrice = Number(dbItem.Price);

  // Match visual metadata (image, category, portion variants) from seeded UI catalog
  // without altering the EER database schema.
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

  // Keep the database Price authoritative for the base portion while preserving portion metadata
  let portions: Portion[];
  if (catalogMatch && catalogMatch.portions.length > 0) {
    const baseCatalogPrice = catalogMatch.portions[0].price || dbPrice;
    portions = catalogMatch.portions.map((p, idx) =>
      idx === 0
        ? { ...p, price: dbPrice }
        : {
            ...p,
            price:
              baseCatalogPrice > 0
                ? Math.round((p.price / baseCatalogPrice) * dbPrice)
                : p.price,
          }
    );
  } else {
    portions = [{ name: "Standard", price: dbPrice }];
  }

  return {
    ...(catalogMatch ?? {}),
    id: numericId,
    itemId: dbItem.ItemID,
    title: dbItem.Name,
    description: dbItem.Description ?? catalogMatch?.description ?? "",
    category: catalogMatch?.category ?? tags[0]?.name ?? "Specials",
    portions,
    image: catalogMatch?.image ?? "/images/meals/rice-and-curry.jpg",
    availabilityStatus: dbItem.AvailabilityStatus,
    tags,
    offers,
  };
}
