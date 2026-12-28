import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  DEFAULT_RESTAURANT_ID,
  STORAGE_BUCKETS,
  buildSupabasePublicObjectUrl,
  escapeSqlLikePattern,
} from "@/lib/customer-config";
import { restaurantIdSchema } from "@/lib/customer-validators";

const BANNER_METADATA: Record<
  string,
  { tag: string; title: string; action: string; order: number }
> = {
  "banner-offer.jpg": {
    tag: "Special Offer",
    title: "Spend Rs. 3000\nsave Rs. 500",
    action: "Browse offer",
    order: 1,
  },
  "banner-ribs.jpg": {
    tag: "New Arrival",
    title: "Try Our New\nSignature Sawan",
    action: "Order Now",
    order: 2,
  },
  "banner-pizza.jpg": {
    tag: "Happy Hour",
    title: "20% Off All\nMeals Till 5 P.M",
    action: "Claim Deal",
    order: 3,
  },
};

/**
 * `GET /api/banners`
 * Lists promotional banner images stored in Supabase Storage under `<restaurantId>/`.
 */
export async function GET(request: NextRequest) {
  try {
    const rawRestaurantId = request.nextUrl.searchParams.get("restaurantId");
    const restaurantId = rawRestaurantId
      ? restaurantIdSchema.safeParse(rawRestaurantId).data
      : DEFAULT_RESTAURANT_ID;

    if (!restaurantId) {
      return NextResponse.json(
        { error: "Invalid restaurantId query parameter" },
        { status: 400 }
      );
    }

    const likePrefix = `${escapeSqlLikePattern(restaurantId)}/%`;

    // Read banner files stored in the Supabase `banners` bucket under `<restaurantId>/...`
    const rows = await prisma.$queryRaw<Array<{ name: string }>>`
      SELECT name
      FROM storage.objects
      WHERE bucket_id = ${STORAGE_BUCKETS.BANNERS}
        AND name LIKE ${likePrefix} ESCAPE '\'
      ORDER BY created_at ASC, name ASC
    `;

    const banners = rows
      .filter((row) => /\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(row.name))
      .map((row, idx) => {
        const filename = row.name.split("/").pop() || row.name;
        const meta = BANNER_METADATA[filename];
        return {
          id: row.name,
          image: buildSupabasePublicObjectUrl(STORAGE_BUCKETS.BANNERS, row.name),
          tag: meta?.tag ?? "Featured",
          title: meta?.title ?? "Chef's Special\nOffer Today",
          action: meta?.action ?? "Explore Menu",
          order: meta?.order ?? 100 + idx,
        };
      })
      .sort((a, b) => a.order - b.order)
      .map(({ id, image, tag, title, action }) => ({
        id,
        image,
        tag,
        title,
        action,
      }));

    return NextResponse.json(
      { restaurantId, banners },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET /api/banners error:", error);
    return NextResponse.json(
      { error: "Failed to load banners" },
      { status: 500 }
    );
  }
}
