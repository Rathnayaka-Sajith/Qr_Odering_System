import { describe, expect, it } from "vitest";
import { DEFAULT_FALLBACK_IMAGE } from "@/lib/customer-config";
import {
  mapDbMenuItem,
  type DbMenuItemWithRelations,
} from "@/lib/menu-mapper";

function makeDbItem(
  overrides: Partial<DbMenuItemWithRelations> = {}
): DbMenuItemWithRelations {
  return {
    ItemID: "ITEM-1",
    RestaurantID: "le-bistro",
    Name: "Kottu Roti",
    Description: "Freshly chopped godhamba roti with spices",
    Price: "1450.50",
    AvailabilityStatus: "AVAILABLE",
    Category: "Main Course",
    ImageURL: null,
    Tags: [],
    Offers: [],
    ...overrides,
  };
}

describe("mapDbMenuItem", () => {
  it("parses ITEM-<n> IDs and treats DB price as authoritative", () => {
    const mapped = mapDbMenuItem(makeDbItem(), 0);

    expect(mapped.id).toBe(1);
    expect(mapped.itemId).toBe("ITEM-1");
    expect(mapped.databaseId).toBe("ITEM-1");
    expect(mapped.portions).toHaveLength(1);
    expect(mapped.portions[0].price).toBe(1450.5);
  });

  it("produces deterministic numeric IDs for custom non-ITEM identifiers", () => {
    const first = mapDbMenuItem(
      makeDbItem({ ItemID: "custom_dish_alpha", Name: "Devilled Chicken" }),
      2
    );
    const second = mapDbMenuItem(
      makeDbItem({ ItemID: "custom_dish_alpha", Name: "Devilled Chicken" }),
      5
    );

    expect(first.id).toBeGreaterThan(0);
    expect(first.id).toBe(second.id);
    expect(first.portions[0].name).toBe("Regular");
  });

  it("prefers Supabase ImageURL over catalog image and logo fallback", () => {
    const withDbUrl = mapDbMenuItem(
      makeDbItem({ ImageURL: "https://example.supabase.co/kottu.jpg" }),
      0
    );
    const withCatalogFallback = mapDbMenuItem(makeDbItem({ ImageURL: "   " }), 0);
    const withLogoFallback = mapDbMenuItem(
      makeDbItem({
        ItemID: "UNMATCHED-999",
        Name: "Chef Secret Dish",
        ImageURL: null,
      }),
      0
    );

    expect(withDbUrl.image).toBe("https://example.supabase.co/kottu.jpg");
    expect(withCatalogFallback.image).toContain("kottu-roti.jpg");
    expect(withLogoFallback.image).toBe(DEFAULT_FALLBACK_IMAGE);
  });

  it("resolves explicit categories over default 'Main Course' placeholder", () => {
    const explicit = mapDbMenuItem(makeDbItem({ Category: "Street Food" }), 0);
    const placeholderWithCatalog = mapDbMenuItem(
      makeDbItem({ Category: "Main Course" }),
      0
    );
    const placeholderWithTag = mapDbMenuItem(
      makeDbItem({
        ItemID: "UNMATCHED-101",
        Name: "Mystery Soup",
        Category: "",
        Tags: [
          {
            Tag: { tagID: "TAG-1", Name: "Starters", Description: "Light bites" },
          },
        ],
      }),
      0
    );
    const completelyUncategorized = mapDbMenuItem(
      makeDbItem({
        ItemID: "UNMATCHED-102",
        Name: "Chef Plate",
        Category: "",
      }),
      0
    );

    expect(explicit.category).toBe("Street Food");
    expect(placeholderWithCatalog.category).toBe("Kottu & Roti");
    expect(placeholderWithTag.category).toBe("Starters");
    expect(completelyUncategorized.category).toBe("Specials");
  });

  it("maps tags, offers, and SOLD_OUT availability status correctly", () => {
    const mapped = mapDbMenuItem(
      makeDbItem({
        AvailabilityStatus: "SOLD_OUT",
        Tags: [
          {
            Tag: { tagID: "T-1", Name: "Spicy", Description: "Hot dish" },
          },
        ],
        Offers: [
          {
            OfferID: "O-1",
            DiscountType: "PERCENTAGE",
            Value: "15.00",
            Criteria: "Weekend offer",
          },
        ],
      }),
      0
    );

    expect(mapped.availabilityStatus).toBe("SOLD_OUT");
    expect(mapped.tags).toEqual([
      { tagID: "T-1", name: "Spicy", description: "Hot dish" },
    ]);
    expect(mapped.offers).toEqual([
      {
        offerID: "O-1",
        discountType: "PERCENTAGE",
        value: 15,
        criteria: "Weekend offer",
      },
    ]);
  });
});
