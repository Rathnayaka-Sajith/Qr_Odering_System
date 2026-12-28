import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { DEFAULT_TAX_RATE, evaluateOffers, round2 } from "@/lib/billing";
import { CART_LIMITS, DEFAULT_FALLBACK_IMAGE } from "@/lib/customer-config";
import {
  sanitizeDisplayName,
  tableCartAddSchema,
  tableCartDeleteQuerySchema,
  tableCartGetQuerySchema,
  tableCartPatchSchema,
} from "@/lib/customer-validators";

const noStore = { "Cache-Control": "no-store" };

/** Looks up a restaurant table record by restaurant ID and table number. */
async function resolveTable(restaurantId: string, tableNumber: number) {
  return prisma.restaurantTable.findUnique({
    where: {
      RestaurantID_TableNumber: {
        RestaurantID: restaurantId,
        TableNumber: tableNumber,
      },
    },
    select: { TableID: true, TableNumber: true, Status: true, RestaurantID: true },
  });
}

/**
 * Finds an existing guest customer by token (updating their display name when changed),
 * or creates a new guest customer record if none exists.
 */
async function ensureGuestCustomer(guestToken: string, guestName?: string | null) {
  const existing = await prisma.guestCustomer.findUnique({
    where: { GuestToken: guestToken },
    select: { CustomerID: true, GuestToken: true, DisplayName: true },
  });
  const cleanName = sanitizeDisplayName(guestName);
  if (existing) {
    if (cleanName && cleanName !== existing.DisplayName) {
      await prisma.$transaction([
        prisma.guestCustomer.update({
          where: { CustomerID: existing.CustomerID },
          data: { DisplayName: cleanName },
        }),
        prisma.tableCartItem.updateMany({
          where: { CustomerID: existing.CustomerID },
          data: { GuestName: cleanName },
        }),
      ]);
      return { ...existing, DisplayName: cleanName };
    }
    return existing;
  }

  const displayName = cleanName || "Guest";
  const created = await prisma.customer.create({
    data: {
      CustomerType: "GUEST",
      GuestCustomer: {
        create: {
          GuestToken: guestToken,
          DisplayName: displayName,
        },
      },
    },
    select: {
      CustomerID: true,
      GuestCustomer: { select: { GuestToken: true, DisplayName: true } },
    },
  });

  return {
    CustomerID: created.CustomerID,
    GuestToken: created.GuestCustomer?.GuestToken ?? guestToken,
    DisplayName: created.GuestCustomer?.DisplayName ?? displayName,
  };
}

/**
 * Builds the aggregated shared table cart payload grouped by diner, including
 * subtotal, tax rate, and evaluated promotional offers.
 */
async function buildTableCartPayload(
  restaurantId: string,
  tableId: string,
  tableNumber: number,
  currentGuestToken: string | null
) {
  const [cartRows, currentGuest, offers] = await Promise.all([
    prisma.tableCartItem.findMany({
      where: { TableID: tableId, RestaurantID: restaurantId },
      include: {
        MenuItem: {
          select: {
            ItemID: true,
            Name: true,
            Price: true,
            ImageURL: true,
            AvailabilityStatus: true,
          },
        },
        Customer: {
          select: {
            CustomerID: true,
            GuestCustomer: { select: { DisplayName: true, GuestToken: true } },
            RegisteredCustomer: { select: { Name: true } },
          },
        },
      },
      orderBy: [{ CreatedAt: "asc" }, { CartItemID: "asc" }],
    }),
    currentGuestToken
      ? prisma.guestCustomer.findUnique({
          where: { GuestToken: currentGuestToken },
          select: { CustomerID: true, DisplayName: true },
        })
      : null,
    prisma.offer.findMany({
      where: {
        OR: [{ ItemID: null }, { MenuItem: { RestaurantID: restaurantId } }],
      },
      select: {
        OfferID: true,
        ItemID: true,
        DiscountType: true,
        Value: true,
        Criteria: true,
      },
    }),
  ]);

  const currentCustomerId = currentGuest?.CustomerID ?? null;

  type GroupEntry = {
    customerId: string;
    guestName: string;
    isCurrentUser: boolean;
    firstCreatedAt: Date;
    items: {
      cartItemId: string;
      itemId: string;
      title: string;
      price: number;
      image: string;
      quantity: number;
      subtotal: number;
      availabilityStatus: string;
    }[];
    guestSubtotal: number;
  };

  const groupMap = new Map<string, GroupEntry>();
  let firstHostName: string | null = null;
  let totalItems = 0;
  let groupSubtotal = 0;
  const allItemIds: string[] = [];

  for (const row of cartRows) {
    const resolvedName =
      row.Customer.RegisteredCustomer?.Name ||
      row.Customer.GuestCustomer?.DisplayName ||
      row.GuestName ||
      "Guest";

    if (!firstHostName) {
      firstHostName = resolvedName;
    }

    const price = Number(row.MenuItem.Price);
    const lineSubtotal = round2(price * row.Quantity);
    totalItems += row.Quantity;
    groupSubtotal = round2(groupSubtotal + lineSubtotal);
    allItemIds.push(row.ItemID);

    let group = groupMap.get(row.CustomerID);
    if (!group) {
      group = {
        customerId: row.CustomerID,
        guestName: resolvedName,
        isCurrentUser: currentCustomerId !== null && row.CustomerID === currentCustomerId,
        firstCreatedAt: row.CreatedAt,
        items: [],
        guestSubtotal: 0,
      };
      groupMap.set(row.CustomerID, group);
    }

    group.items.push({
      cartItemId: row.CartItemID,
      itemId: row.ItemID,
      title: row.MenuItem.Name,
      price,
      image: row.MenuItem.ImageURL || DEFAULT_FALLBACK_IMAGE,
      quantity: row.Quantity,
      subtotal: lineSubtotal,
      availabilityStatus: row.MenuItem.AvailabilityStatus,
    });
    group.guestSubtotal = round2(group.guestSubtotal + lineSubtotal);
  }

  // Sort so current user's group always appears first, followed by other diners in join order
  const groups = Array.from(groupMap.values())
    .sort((a, b) => {
      if (a.isCurrentUser !== b.isCurrentUser) return a.isCurrentUser ? -1 : 1;
      return a.firstCreatedAt.getTime() - b.firstCreatedAt.getTime();
    })
    .map(({ customerId, guestName, isCurrentUser, items, guestSubtotal }) => ({
      customerId,
      guestName,
      isCurrentUser,
      items,
      guestSubtotal,
    }));

  const hostLabel =
    firstHostName && firstHostName !== "Guest"
      ? `${firstHostName}'s Group`
      : currentGuest?.DisplayName && currentGuest.DisplayName !== "Guest"
      ? `${currentGuest.DisplayName}'s Group`
      : `Table ${tableNumber} Group`;

  const { eligibleOffer, nextOffer } = evaluateOffers(offers, groupSubtotal, allItemIds);

  return {
    restaurantId,
    tableId,
    tableNumber,
    groupName: hostLabel,
    currentCustomerId,
    currentGuestName: currentGuest?.DisplayName ?? null,
    groups,
    totalItems,
    groupSubtotal,
    taxRate: DEFAULT_TAX_RATE,
    eligibleOffer,
    nextOffer,
  };
}

/**
 * `GET /api/table-cart`
 * Returns the live shared cart for a restaurant table.
 */
export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const parsed = tableCartGetQuerySchema.safeParse({
      restaurantId: sp.get("restaurantId") ?? "",
      table: sp.get("table"),
      guestToken: sp.get("guestToken") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Valid restaurantId and table are required" },
        { status: 400, headers: noStore }
      );
    }

    const { restaurantId, table: tableNum } = parsed.data;
    const guestToken = parsed.data.guestToken || null;

    const table = await resolveTable(restaurantId, tableNum);
    if (!table || table.Status === "INACTIVE") {
      return NextResponse.json(
        { error: "Table not found" },
        { status: 404, headers: noStore }
      );
    }

    const payload = await buildTableCartPayload(
      restaurantId,
      table.TableID,
      table.TableNumber,
      guestToken
    );

    return NextResponse.json(payload, { headers: noStore });
  } catch (error) {
    console.error("GET /api/table-cart error:", error);
    return NextResponse.json(
      { error: "Failed to load shared table cart" },
      { status: 500, headers: noStore }
    );
  }
}

/**
 * `POST /api/table-cart`
 * Adds or increments/decrements an item in the shared table cart for a guest.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = tableCartAddSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "restaurantId, table, and itemId are required" },
        { status: 400, headers: noStore }
      );
    }

    const { restaurantId, table: tableNum, itemId, deltaQuantity: delta } =
      parsed.data;
    const rawGuestToken = parsed.data.guestToken?.trim() ?? "";
    const guestToken =
      rawGuestToken.length >= CART_LIMITS.MIN_GUEST_TOKEN_LENGTH
        ? rawGuestToken.slice(0, CART_LIMITS.MAX_GUEST_TOKEN_LENGTH)
        : randomUUID();
    const guestName = parsed.data.guestName?.trim();

    const [table, menuItem] = await Promise.all([
      resolveTable(restaurantId, tableNum),
      prisma.menuItem.findFirst({
        where: { ItemID: itemId, RestaurantID: restaurantId },
        select: { ItemID: true, AvailabilityStatus: true },
      }),
    ]);

    if (!table || table.Status === "INACTIVE") {
      return NextResponse.json(
        { error: "Table not found" },
        { status: 404, headers: noStore }
      );
    }

    if (!menuItem || menuItem.AvailabilityStatus !== "AVAILABLE") {
      return NextResponse.json(
        { error: "This item is currently unavailable" },
        { status: 409, headers: noStore }
      );
    }

    const guest = await ensureGuestCustomer(guestToken, guestName);

    const existingItem = await prisma.tableCartItem.findUnique({
      where: {
        TableID_CustomerID_ItemID: {
          TableID: table.TableID,
          CustomerID: guest.CustomerID,
          ItemID: itemId,
        },
      },
      select: { CartItemID: true, Quantity: true },
    });

    const nextQty = (existingItem?.Quantity ?? 0) + delta;

    if (nextQty <= 0) {
      if (existingItem) {
        await prisma.tableCartItem.delete({
          where: { CartItemID: existingItem.CartItemID },
        });
      }
    } else {
      const clampedQty = Math.min(CART_LIMITS.MAX_QUANTITY, nextQty);
      if (existingItem) {
        await prisma.tableCartItem.update({
          where: { CartItemID: existingItem.CartItemID },
          data: { Quantity: clampedQty, GuestName: guest.DisplayName },
        });
      } else {
        await prisma.tableCartItem.create({
          data: {
            RestaurantID: restaurantId,
            TableID: table.TableID,
            CustomerID: guest.CustomerID,
            GuestName: guest.DisplayName,
            ItemID: itemId,
            Quantity: clampedQty,
          },
        });
      }
    }

    const payload = await buildTableCartPayload(
      restaurantId,
      table.TableID,
      table.TableNumber,
      guest.GuestToken
    );

    return NextResponse.json(
      { ...payload, guestToken: guest.GuestToken },
      { headers: noStore }
    );
  } catch (error) {
    console.error("POST /api/table-cart error:", error);
    return NextResponse.json(
      { error: "Failed to update shared table cart" },
      { status: 500, headers: noStore }
    );
  }
}

/**
 * `PATCH /api/table-cart`
 * Sets an absolute quantity for a guest's item in the shared table cart (removes it when `<= 0`).
 */
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = tableCartPatchSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid cart update request" },
        { status: 400, headers: noStore }
      );
    }

    const { restaurantId, table: tableNum, guestToken, itemId, quantity } =
      parsed.data;

    const [table, guest] = await Promise.all([
      resolveTable(restaurantId, tableNum),
      prisma.guestCustomer.findUnique({
        where: { GuestToken: guestToken },
        select: { CustomerID: true, DisplayName: true },
      }),
    ]);

    if (!table || table.Status === "INACTIVE") {
      return NextResponse.json({ error: "Table not found" }, { status: 404, headers: noStore });
    }
    if (!guest) {
      return NextResponse.json({ error: "Guest session not found" }, { status: 404, headers: noStore });
    }

    if (quantity <= 0) {
      await prisma.tableCartItem.deleteMany({
        where: {
          TableID: table.TableID,
          CustomerID: guest.CustomerID,
          ItemID: itemId,
        },
      });
    } else {
      await prisma.tableCartItem.upsert({
        where: {
          TableID_CustomerID_ItemID: {
            TableID: table.TableID,
            CustomerID: guest.CustomerID,
            ItemID: itemId,
          },
        },
        update: {
          Quantity: Math.min(CART_LIMITS.MAX_QUANTITY, quantity),
          GuestName: guest.DisplayName,
        },
        create: {
          RestaurantID: restaurantId,
          TableID: table.TableID,
          CustomerID: guest.CustomerID,
          GuestName: guest.DisplayName,
          ItemID: itemId,
          Quantity: Math.min(CART_LIMITS.MAX_QUANTITY, quantity),
        },
      });
    }

    const payload = await buildTableCartPayload(
      restaurantId,
      table.TableID,
      table.TableNumber,
      guestToken
    );
    return NextResponse.json(payload, { headers: noStore });
  } catch (error) {
    console.error("PATCH /api/table-cart error:", error);
    return NextResponse.json(
      { error: "Failed to update cart item" },
      { status: 500, headers: noStore }
    );
  }
}

/**
 * `DELETE /api/table-cart`
 * Removes one item (or all items for a guest) from a table's shared cart.
 */
export async function DELETE(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const parsed = tableCartDeleteQuerySchema.safeParse({
      restaurantId: sp.get("restaurantId") ?? "",
      table: sp.get("table"),
      guestToken: sp.get("guestToken") ?? "",
      itemId: sp.get("itemId") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "restaurantId, table, and guestToken are required" },
        { status: 400, headers: noStore }
      );
    }

    const { restaurantId, table: tableNum, guestToken } = parsed.data;
    const itemId = parsed.data.itemId || null;

    const [table, guest] = await Promise.all([
      resolveTable(restaurantId, tableNum),
      prisma.guestCustomer.findUnique({
        where: { GuestToken: guestToken },
        select: { CustomerID: true },
      }),
    ]);

    if (!table) {
      return NextResponse.json({ error: "Table not found" }, { status: 404, headers: noStore });
    }

    if (guest) {
      await prisma.tableCartItem.deleteMany({
        where: {
          TableID: table.TableID,
          CustomerID: guest.CustomerID,
          ...(itemId ? { ItemID: itemId } : {}),
        },
      });
    }

    const payload = await buildTableCartPayload(
      restaurantId,
      table.TableID,
      table.TableNumber,
      guestToken
    );
    return NextResponse.json(payload, { headers: noStore });
  } catch (error) {
    console.error("DELETE /api/table-cart error:", error);
    return NextResponse.json(
      { error: "Failed to clear table cart" },
      { status: 500, headers: noStore }
    );
  }
}
