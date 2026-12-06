import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const restaurants = await prisma.restaurant.findMany({
      where: {
        SubscriptionStatus: { in: ["ACTIVE", "TRIAL"] },
      },
      select: {
        RestaurantID: true,
        Name: true,
        AddressNumber: true,
        AddressRoad: true,
        AddressCity: true,
        SubscriptionStatus: true,
        Contacts: {
          select: {
            ContactID: true,
            ContactNum: true,
          },
        },
        _count: {
          select: {
            Tables: true,
            MenuItems: true,
          },
        },
      },
      orderBy: { Name: "asc" },
    });

    return NextResponse.json({
      restaurants: restaurants.map((r) => ({
        restaurantId: r.RestaurantID,
        name: r.Name,
        address: {
          number: r.AddressNumber,
          road: r.AddressRoad,
          city: r.AddressCity,
          formatted: [r.AddressNumber, r.AddressRoad, r.AddressCity]
            .map((part) => part?.trim())
            .filter(Boolean)
            .join(", "),
        },
        subscriptionStatus: r.SubscriptionStatus,
        contacts: r.Contacts.map((c) => c.ContactNum),
        tableCount: r._count.Tables,
        menuItemCount: r._count.MenuItems,
      })),
    });
  } catch (error) {
    console.error("GET /api/restaurants error:", error);
    return NextResponse.json(
      { error: "Failed to fetch restaurants" },
      { status: 500 }
    );
import { prisma } from "@/lib/prisma";
import { createRestaurant } from "@/app/(super-admin)/super-admin/restaurants/register/actions";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const restaurants = await prisma.restaurant.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        Branch: { select: { id: true, city: true, address: true } },
        User: {
          where: { role: "RESTAURANT_ADMIN" },
          take: 1,
          select: { firstName: true, lastName: true, email: true },
        },
        RestaurantAdmin: {
          take: 1,
          select: { Name: true, Email: true },
        },
        POSConnection: { take: 1, select: { type: true, status: true } },
      },
    });

    const formatted = restaurants.map((r) => {
      const primaryBranch = r.Branch[0];
      const userAdmin = r.User[0];
      const restAdmin = r.RestaurantAdmin[0];
      const locationParts = primaryBranch
        ? [primaryBranch.city, primaryBranch.address].filter(Boolean)
        : [r.AddressCity, r.AddressNumber, r.AddressRoad].filter(Boolean);
      const ownerName = userAdmin
        ? [userAdmin.firstName, userAdmin.lastName].filter(Boolean).join(" ") || userAdmin.email
        : restAdmin?.Name || restAdmin?.Email || "Unassigned";

      return {
        id: r.RestaurantID,
        name: r.Name,
        restaurantCode: r.restaurantCode || r.RestaurantID,
        slug: r.slug || r.RestaurantID,
        location: locationParts.join(", ") || "No location",
        branches: r.Branch.length || 1,
        owner: ownerName,
        status: r.status,
        posType: r.POSConnection[0]?.type || "MOCK_POS",
        added: r.createdAt.toISOString().split("T")[0],
      };
    });

    return NextResponse.json({ restaurants: formatted });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch restaurants";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = await createRestaurant(body);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to register restaurant";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
