import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import type { OrderSessionSelect } from "@/generated/prisma/models/OrderSession";
import { checkoutTokenHash, payHereConfig } from "@/lib/customer-order-access";
import { computeBillBreakdown, evaluateOffers, round2 } from "@/lib/billing";

const noStore = { "Cache-Control": "private, no-store" };

const orderSelect = {
  OrderSessionID: true,
  Table: { select: { RestaurantID: true, TableNumber: true } },
  Bill: {
    select: {
      TotalAmount: true,
      TipPercent: true,
      TipAmount: true,
      TaxAmount: true,
      DiscountAmount: true,
      FinalAmount: true,
      PaymentMethod: true,
      PaymentStatus: true,
    },
  },
  OrderItems: {
    orderBy: [{ OrderTime: "asc" }, { OrderItemID: "asc" }],
    select: {
      OrderItemID: true,
      Quantity: true,
      OrderStatus: true,
      Subtotal: true,
      AddedByName: true,
      MenuItem: { select: { ItemID: true, Name: true } },
    },
  },
} satisfies OrderSessionSelect;

function orderByToken(token: string) {
  return prisma.orderSession.findUnique({
    where: { CheckoutToken: token },
    select: orderSelect,
  });
}

function response(
  order: NonNullable<Awaited<ReturnType<typeof orderByToken>>>,
  status = 200
) {
  return NextResponse.json(
    {
      id: order.OrderSessionID,
      restaurantId: order.Table.RestaurantID,
      table: order.Table.TableNumber,
      bill: order.Bill && {
        subtotal: order.Bill.TotalAmount.toFixed(2),
        tipPercent: order.Bill.TipPercent,
        tipAmount: order.Bill.TipAmount.toFixed(2),
        taxAmount: order.Bill.TaxAmount.toFixed(2),
        discountAmount: order.Bill.DiscountAmount.toFixed(2),
        amount: order.Bill.FinalAmount.toFixed(2),
        method: order.Bill.PaymentMethod,
        status: order.Bill.PaymentStatus,
      },
      items: order.OrderItems.map((item) => ({
        id: item.OrderItemID,
        itemId: item.MenuItem.ItemID,
        name: item.MenuItem.Name,
        quantity: item.Quantity,
        status: item.OrderStatus,
        subtotal: item.Subtotal.toFixed(2),
        addedByName: item.AddedByName,
      })),
    },
    { status, headers: noStore }
  );
}

export async function GET(request: Request) {
  const token = checkoutTokenHash(request.headers.get("x-checkout-token"));
  const orderId = new URL(request.url).searchParams.get("id");
  if (!token || !orderId) {
    return NextResponse.json(
      { error: "Order not found." },
      { status: 404, headers: noStore }
    );
  }
  try {
    const order = await orderByToken(token);
    if (!order || order.OrderSessionID !== orderId) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404, headers: noStore }
      );
    }
    return response(order);
  } catch {
    return NextResponse.json(
      { error: "Could not load the order." },
      { status: 500, headers: noStore }
    );
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const token = checkoutTokenHash(request.headers.get("x-checkout-token"));
  const {
    restaurantId,
    table,
    qr = null,
    method,
    items,
    expectedAmount,
    tipPercent = 0,
    applyTax = false,
    offerId = null,
    includeTableCart = false,
    guestToken = null,
    guestName = null,
  } = body ?? {};

  if (
    !token ||
    typeof restaurantId !== "string" ||
    !restaurantId ||
    restaurantId.length > 64 ||
    !Number.isInteger(table) ||
    table <= 0 ||
    table > 2147483647 ||
    (qr !== null && (typeof qr !== "string" || qr.length > 128)) ||
    !["CASH", "PAYHERE"].includes(method) ||
    typeof expectedAmount !== "string" ||
    !/^\d{1,8}\.\d{2}$/.test(expectedAmount) ||
    !Number.isInteger(tipPercent) ||
    tipPercent < 0 ||
    tipPercent > 30 ||
    typeof applyTax !== "boolean"
  ) {
    return NextResponse.json(
      { error: "Scan a table QR code and add menu items before placing an order." },
      { status: 400 }
    );
  }

  // Validate explicit items array when not submitting purely from shared table cart
  const explicitQuantities = new Map<string, number>();
  if (Array.isArray(items) && items.length > 0) {
    if (items.length > 50) {
      return NextResponse.json(
        { error: "Too many items in one order." },
        { status: 400 }
      );
    }
    for (const item of items) {
      if (
        typeof item?.id !== "string" ||
        !item.id ||
        item.id.length > 64 ||
        explicitQuantities.has(item.id) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 50
      ) {
        return NextResponse.json(
          { error: "The cart contains an invalid item or quantity." },
          { status: 400 }
        );
      }
      explicitQuantities.set(item.id, item.quantity);
    }
  } else if (!includeTableCart) {
    return NextResponse.json(
      { error: "Add menu items before placing an order." },
      { status: 400 }
    );
  }

  const replay = async () => {
    const existing = await orderByToken(token);
    if (!existing) return null;
    const matches =
      existing.Table.RestaurantID === restaurantId &&
      existing.Table.TableNumber === table &&
      existing.Bill?.PaymentMethod === method &&
      existing.Bill?.FinalAmount.toFixed(2) === expectedAmount;
    return matches
      ? response(existing)
      : NextResponse.json(
          { error: "This checkout was already used for a different order." },
          { status: 409 }
        );
  };

  try {
    const existing = await replay();
    if (existing) return existing;

    if (method === "PAYHERE" && !payHereConfig()) {
      return NextResponse.json(
        { error: "Online card payment is unavailable. Choose Pay at Table." },
        { status: 503 }
      );
    }

    // Run initial read-only lookups in parallel before opening the write transaction
    const cleanGuestToken =
      typeof guestToken === "string" && guestToken.trim().length >= 8
        ? guestToken.trim().slice(0, 200)
        : null;

    const [tableRecord, availableOffers, existingGuest] = await Promise.all([
      prisma.restaurantTable.findUnique({
        where: {
          RestaurantID_TableNumber: {
            RestaurantID: restaurantId,
            TableNumber: table,
          },
        },
        select: { TableID: true, Status: true, QRCodeString: true },
      }),
      offerId !== null
        ? prisma.offer.findMany({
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
          })
        : Promise.resolve([]),
      cleanGuestToken
        ? prisma.guestCustomer.findUnique({
            where: { GuestToken: cleanGuestToken },
            select: { CustomerID: true },
          })
        : Promise.resolve(null),
    ]);

    if (
      !tableRecord ||
      tableRecord.Status === "INACTIVE" ||
      new URL(tableRecord.QRCodeString, "https://qmenu.lk").searchParams.get("t") !==
        qr
    ) {
      return NextResponse.json(
        { error: "This table link is invalid. Scan your table QR code again." },
        { status: 404 }
      );
    }

    const result = await prisma.$transaction(
      async (tx) => {
        // Build order lines either from the shared TableCartItem group or from explicit items
        let orderLines: {
          ItemID: string;
          Quantity: number;
          Subtotal: number;
          AddedByName: string | null;
        }[] = [];

        if (includeTableCart) {
          const sharedRows = await tx.tableCartItem.findMany({
            where: {
              TableID: tableRecord.TableID,
              RestaurantID: restaurantId,
            },
            include: {
              MenuItem: {
                select: {
                  ItemID: true,
                  Price: true,
                  AvailabilityStatus: true,
                },
              },
              Customer: {
                select: {
                  GuestCustomer: { select: { DisplayName: true } },
                  RegisteredCustomer: { select: { Name: true } },
                },
              },
            },
            orderBy: [{ CreatedAt: "asc" }, { CartItemID: "asc" }],
          });

          if (sharedRows.length > 0) {
            for (const row of sharedRows) {
              if (row.MenuItem.AvailabilityStatus !== "AVAILABLE") {
                return NextResponse.json(
                  {
                    error:
                      "One of the items in your table's cart is no longer available. Update the cart and try again.",
                  },
                  { status: 409 }
                );
              }
              const unitPrice = Number(row.MenuItem.Price);
              const dinerName =
                row.Customer.RegisteredCustomer?.Name ||
                row.Customer.GuestCustomer?.DisplayName ||
                row.GuestName ||
                "Guest";

              orderLines.push({
                ItemID: row.ItemID,
                Quantity: row.Quantity,
                Subtotal: round2(unitPrice * row.Quantity),
                AddedByName: dinerName,
              });
            }
          }
        }

        // Fallback to explicit items array (preserves single-device & legacy callers)
        if (orderLines.length === 0) {
          if (explicitQuantities.size === 0) {
            return NextResponse.json(
              { error: "Your table cart is empty. Add items before checking out." },
              { status: 400 }
            );
          }

          const menu = await tx.menuItem.findMany({
            where: {
              RestaurantID: restaurantId,
              ItemID: { in: [...explicitQuantities.keys()] },
              AvailabilityStatus: "AVAILABLE",
            },
            select: { ItemID: true, Price: true },
          });

          if (menu.length !== explicitQuantities.size) {
            return NextResponse.json(
              {
                error:
                  "A menu item is no longer available. Update your cart and try again.",
              },
              { status: 409 }
            );
          }

          const cleanName =
            typeof guestName === "string" && guestName.trim()
              ? guestName.trim().slice(0, 60)
              : "Guest";

          orderLines = menu.map((item) => {
            const qty = explicitQuantities.get(item.ItemID)!;
            return {
              ItemID: item.ItemID,
              Quantity: qty,
              Subtotal: round2(Number(item.Price) * qty),
              AddedByName: cleanName,
            };
          });
        }

        const rawSubtotal = round2(
          orderLines.reduce((sum, line) => sum + line.Subtotal, 0)
        );

        // Evaluate eligible Offer from Supabase if applicable
        let appliedOfferId: string | null = null;
        let discountAmount = 0;

        if (offerId !== null && availableOffers.length > 0) {
          const candidateOffers =
            typeof offerId === "string" && offerId.trim()
              ? availableOffers.filter((o) => o.OfferID === offerId.trim())
              : availableOffers;

          const { eligibleOffer } = evaluateOffers(
            candidateOffers,
            rawSubtotal,
            orderLines.map((l) => l.ItemID)
          );

          if (eligibleOffer) {
            appliedOfferId = eligibleOffer.offerId;
            discountAmount = eligibleOffer.discountAmount;
          }
        }

        const billCalc = computeBillBreakdown({
          subtotal: rawSubtotal,
          tipPercent,
          applyTax,
          discountAmount,
        });

        if (
          billCalc.finalAmount < 0 ||
          billCalc.finalAmount > 99999999.99 ||
          (method === "PAYHERE" && billCalc.finalAmount === 0)
        ) {
          return NextResponse.json(
            { error: "The order total is outside the supported range." },
            { status: 400 }
          );
        }

        if (billCalc.finalAmount.toFixed(2) !== expectedAmount) {
          return NextResponse.json(
            {
              error:
                "Your table's cart or total changed while checking out. Please review the updated bill and try again.",
            },
            { status: 409 }
          );
        }

        // Reuse existing GuestCustomer if found, else create one
        let customerId = existingGuest?.CustomerID ?? null;
        if (!customerId) {
          const guest = await tx.customer.create({
            data: {
              CustomerType: "GUEST",
              GuestCustomer: {
                create: {
                  GuestToken: cleanGuestToken || randomUUID(),
                  DisplayName:
                    typeof guestName === "string" && guestName.trim()
                      ? guestName.trim().slice(0, 60)
                      : "Guest",
                },
              },
            },
            select: { CustomerID: true },
          });
          customerId = guest.CustomerID;
        }

        const order = await tx.orderSession.create({
          data: {
            TableID: tableRecord.TableID,
            CheckoutToken: token,
            CustomerID: customerId,
            SessionStatus: method === "PAYHERE" ? "CHECKOUT_LOCKED" : "ACTIVE",
            OrderItems: {
              createMany: {
                data: orderLines.map((line) => ({
                  ItemID: line.ItemID,
                  Quantity: line.Quantity,
                  Subtotal: line.Subtotal.toFixed(2),
                  AddedByName: line.AddedByName,
                })),
              },
            },
            Bill: {
              create: {
                CustomerID: customerId,
                OfferID: appliedOfferId,
                TotalAmount: billCalc.subtotal.toFixed(2),
                TipPercent: billCalc.tipPercent,
                TipAmount: billCalc.tipAmount.toFixed(2),
                TaxAmount: billCalc.taxAmount.toFixed(2),
                DiscountAmount: billCalc.discountAmount.toFixed(2),
                FinalAmount: billCalc.finalAmount.toFixed(2),
                PaymentMethod: method,
              },
            },
          },
          select: orderSelect,
        });

        // Mark table OCCUPIED and clear shared table cart in parallel
        await Promise.all([
          tableRecord.Status !== "OCCUPIED"
            ? tx.restaurantTable.update({
                where: { TableID: tableRecord.TableID },
                data: { Status: "OCCUPIED" },
              })
            : Promise.resolve(),
          includeTableCart
            ? tx.tableCartItem.deleteMany({
                where: { TableID: tableRecord.TableID, RestaurantID: restaurantId },
              })
            : Promise.resolve(),
        ]);

        return { order };
      },
      { maxWait: 15000, timeout: 25000 }
    );

    return result instanceof Response ? result : response(result.order, 201);
  } catch (error) {
    if (
      typeof error === "object" &&
      error &&
      "code" in error &&
      error.code === "P2002"
    ) {
      const existing = await replay().catch(() => null);
      if (existing) return existing;
    }
    console.error("Could not place customer order:", error);
    return NextResponse.json(
      { error: "Could not place the order. Please try again." },
      { status: 500 }
    );
  }
}
