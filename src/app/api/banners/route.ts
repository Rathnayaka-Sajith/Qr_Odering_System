import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

const DEFAULT_SUPABASE_URL = "https://lambfeiqtmkkpkzqniub.supabase.co";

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

export async function GET(request: NextRequest) {
  try {
    const restaurantId =
      request.nextUrl.searchParams.get("restaurantId")?.trim() || "le-bistro";
    const baseUrl = (
      process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL
    ).replace(/\/$/, "");

    // Read banner files stored in the Supabase `banners` bucket under `<restaurantId>/...`
    const rows = await prisma.$queryRaw<Array<{ name: string }>>`
      SELECT name
      FROM storage.objects
      WHERE bucket_id = 'banners'
        AND name LIKE ${`${restaurantId}/%`}
      ORDER BY created_at ASC, name ASC
    `;

    const banners = rows
      .filter((row) => /\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(row.name))
      .map((row, idx) => {
        const filename = row.name.split("/").pop() || row.name;
        const meta = BANNER_METADATA[filename];
        return {
          id: row.name,
          image: `${baseUrl}/storage/v1/object/public/banners/${row.name}`,
          tag: meta?.tag ?? "Featured",
          title: meta?.title ?? "Chef's Special\nOffer Today",
          action: meta?.action ?? "Explore Menu",
          order: meta?.order ?? 100 + idx,
        };
      })
      .sort((a, b) => a.order - b.order)
      .map(({ order: _order, ...banner }) => banner);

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
