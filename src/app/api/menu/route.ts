import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { mapDbMenuItem } from "@/lib/menu-mapper";
import { CATEGORIES } from "@/lib/data";
import { menuQuerySchema } from "@/lib/customer-validators";

/**
 * `GET /api/menu`
 * Returns the mapped menu items, ordered categories, and distinct tags for a restaurant.
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const parsedQuery = menuQuerySchema.safeParse({
      restaurantId: searchParams.get("restaurantId") ?? "",
      search: searchParams.get("search") ?? "",
      tag: searchParams.get("tag") ?? "",
      category: searchParams.get("category") ?? "",
      includeSoldOut: searchParams.get("includeSoldOut") !== "false",
    });

    if (!parsedQuery.success) {
      return NextResponse.json(
        { error: "restaurantId query parameter is required" },
        { status: 400 }
      );
    }

    const { restaurantId, search, tag, category, includeSoldOut } =
      parsedQuery.data;

    const restaurant = await prisma.restaurant.findUnique({
      where: { RestaurantID: restaurantId },
      select: { RestaurantID: true, Name: true, SubscriptionStatus: true },
    });

    if (!restaurant) {
      return NextResponse.json(
        { error: "Restaurant not found" },
        { status: 404 }
      );
    }

    const dbItems = await prisma.menuItem.findMany({
      where: {
        RestaurantID: restaurantId,
        AvailabilityStatus: includeSoldOut
          ? { in: ["AVAILABLE", "SOLD_OUT"] }
          : "AVAILABLE",
        ...(search
          ? {
              OR: [
                { Name: { contains: search, mode: "insensitive" } },
                { Description: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(tag
          ? {
              Tags: {
                some: {
                  Tag: {
                    OR: [
                      { tagID: tag },
                      { Name: { equals: tag, mode: "insensitive" } },
                    ],
                  },
                },
              },
            }
          : {}),
      },
      include: {
        Tags: {
          include: {
            Tag: true,
          },
        },
        Offers: true,
      },
      orderBy: { ItemID: "asc" },
    });

    const mappedItems = dbItems.map((item, index) =>
      mapDbMenuItem(item, index)
    );

    // Sort numerically by mapped id so ITEM-1..ITEM-12 appear in natural order
    mappedItems.sort((a, b) => a.id - b.id);

    // Build dynamic category list while keeping familiar ordering
    const presentCategories = new Set(mappedItems.map((i) => i.category));
    const orderedCategories = [
      "All",
      ...CATEGORIES.filter((c) => c !== "All" && presentCategories.has(c)),
      ...[...presentCategories].filter((c) => !CATEGORIES.includes(c)),
    ];

    // Collect distinct tags across the menu
    const tagMap = new Map<
      string,
      { tagID: string; name: string; description: string | null }
    >();
    for (const item of mappedItems) {
      for (const t of item.tags ?? []) {
        if (!tagMap.has(t.tagID)) {
          tagMap.set(t.tagID, {
            tagID: t.tagID,
            name: t.name,
            description: t.description ?? null,
          });
        }
      }
    }

    const filteredItems =
      category && category !== "All"
        ? mappedItems.filter(
            (item) => item.category.toLowerCase() === category.toLowerCase()
          )
        : mappedItems;

    return NextResponse.json({
      restaurantId: restaurant.RestaurantID,
      restaurantName: restaurant.Name,
      categories: orderedCategories,
      tags: Array.from(tagMap.values()),
      items: filteredItems,
      total: filteredItems.length,
    });
  } catch (error) {
    console.error("GET /api/menu error:", error);
    return NextResponse.json(
      { error: "Failed to fetch menu items" },
      { status: 500 }
    );
  }
}
