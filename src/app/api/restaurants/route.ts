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
  }
}
