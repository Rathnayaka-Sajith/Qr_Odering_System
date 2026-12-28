import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { restaurantIdSchema } from "@/lib/customer-validators";

/**
 * `GET /api/customer-restaurant`
 * Loads public restaurant details, contacts, active tables, and resolves the
 * requested table for the customer QR ordering flow.
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const parsedRestaurantId = restaurantIdSchema.safeParse(
      searchParams.get("restaurantId") ?? ""
    );
    const tableParam = searchParams.get("table");
    const tableIdParam = searchParams.get("tableId");

    if (!parsedRestaurantId.success) {
      return NextResponse.json(
        { error: "restaurantId query parameter is required" },
        { status: 400 }
      );
    }
    const restaurantId = parsedRestaurantId.data;

    const restaurant = await prisma.restaurant.findUnique({
      where: { RestaurantID: restaurantId },
      select: {
        RestaurantID: true,
        Name: true,
        AddressNumber: true,
        AddressRoad: true,
        AddressCity: true,
        SubscriptionStatus: true,
        logoUrl: true,
        Contacts: {
          select: {
            ContactNum: true,
          },
        },
        Tables: {
          where: {
            Status: { not: "INACTIVE" },
          },
          select: {
            TableID: true,
            TableNumber: true,
            QRCodeString: true,
            Status: true,
          },
          orderBy: { TableNumber: "asc" },
        },
      },
    });

    if (!restaurant) {
      return NextResponse.json(
        { error: "Restaurant not found" },
        { status: 404 }
      );
    }

    if (
      restaurant.SubscriptionStatus !== "ACTIVE" &&
      restaurant.SubscriptionStatus !== "TRIAL"
    ) {
      return NextResponse.json(
        { error: "Restaurant is currently unavailable" },
        { status: 403 }
      );
    }

    // Resolve the active table from query params (?table=12 or ?tableId=TBL-12)
    let activeTable = null;
    if (tableIdParam) {
      activeTable =
        restaurant.Tables.find((t) => t.TableID === tableIdParam) ?? null;
      if (!activeTable) {
        return NextResponse.json(
          { error: "Table not found for this restaurant" },
          { status: 404 }
        );
      }
    } else if (tableParam) {
      const parsedTableNumber = parseInt(tableParam, 10);
      if (Number.isNaN(parsedTableNumber)) {
        return NextResponse.json(
          { error: "Invalid table number" },
          { status: 400 }
        );
      }
      activeTable =
        restaurant.Tables.find((t) => t.TableNumber === parsedTableNumber) ??
        null;
      if (!activeTable) {
        return NextResponse.json(
          { error: `Table ${parsedTableNumber} not found for this restaurant` },
          { status: 404 }
        );
      }
    } else if (restaurant.Tables.length > 0) {
      activeTable = restaurant.Tables[0];
    }

    return NextResponse.json(
      {
        restaurant: {
          restaurantId: restaurant.RestaurantID,
          name: restaurant.Name,
          logoUrl: restaurant.logoUrl,
          address: {
            number: restaurant.AddressNumber,
            road: restaurant.AddressRoad,
            city: restaurant.AddressCity,
            formatted: [
              restaurant.AddressNumber,
              restaurant.AddressRoad,
              restaurant.AddressCity,
            ]
              .map((part) => part?.trim())
              .filter(Boolean)
              .join(", "),
          },
          subscriptionStatus: restaurant.SubscriptionStatus,
          contacts: restaurant.Contacts.map((c) => c.ContactNum),
        },
        activeTable: activeTable
          ? {
              tableId: activeTable.TableID,
              tableNumber: activeTable.TableNumber,
              qrCodeString: activeTable.QRCodeString,
              status: activeTable.Status,
            }
          : null,
        tables: restaurant.Tables.map((t) => ({
          tableId: t.TableID,
          tableNumber: t.TableNumber,
          status: t.Status,
        })),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET /api/customer-restaurant error:", error);
    return NextResponse.json(
      { error: "Failed to load restaurant details" },
      { status: 500 }
    );
  }
}
