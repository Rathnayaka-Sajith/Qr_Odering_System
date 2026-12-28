import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { CART_LIMITS } from "@/lib/customer-config";
import { guestSessionSchema, sanitizeDisplayName } from "@/lib/customer-validators";

/**
 * `POST /api/customers/guest`
 * Initializes or updates a guest customer session used for shared table carts.
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json().catch(() => ({}));
    const parsed = guestSessionSchema.safeParse(rawBody);
    const body = parsed.success ? parsed.data : {};

    const existingToken =
      typeof body.guestToken === "string" &&
      body.guestToken.trim().length >= CART_LIMITS.MIN_GUEST_TOKEN_LENGTH
        ? body.guestToken.trim().slice(0, CART_LIMITS.MAX_GUEST_TOKEN_LENGTH)
        : null;
    const requestedName = sanitizeDisplayName(body.displayName);
    const deviceInfo =
      typeof body.deviceInfo === "string"
        ? body.deviceInfo.slice(0, 255)
        : request.headers.get("user-agent")?.slice(0, 255) ?? null;

    if (existingToken) {
      const existing = await prisma.guestCustomer.findUnique({
        where: { GuestToken: existingToken },
        select: { CustomerID: true, GuestToken: true, DisplayName: true },
      });

      if (existing) {
        if (requestedName && requestedName !== existing.DisplayName) {
          await prisma.$transaction([
            prisma.guestCustomer.update({
              where: { CustomerID: existing.CustomerID },
              data: { DisplayName: requestedName },
            }),
            prisma.tableCartItem.updateMany({
              where: { CustomerID: existing.CustomerID },
              data: { GuestName: requestedName },
            }),
          ]);

          return NextResponse.json({
            customerId: existing.CustomerID,
            guestToken: existing.GuestToken,
            displayName: requestedName,
          });
        }

        return NextResponse.json({
          customerId: existing.CustomerID,
          guestToken: existing.GuestToken,
          displayName: existing.DisplayName,
        });
      }
    }

    const newToken = existingToken || randomUUID();
    const displayName = requestedName || "Guest";

    const customer = await prisma.customer.create({
      data: {
        CustomerType: "GUEST",
        GuestCustomer: {
          create: {
            GuestToken: newToken,
            DisplayName: displayName,
            DeviceInfo: deviceInfo,
          },
        },
      },
      select: {
        CustomerID: true,
        GuestCustomer: {
          select: { GuestToken: true, DisplayName: true },
        },
      },
    });

    return NextResponse.json(
      {
        customerId: customer.CustomerID,
        guestToken: customer.GuestCustomer?.GuestToken ?? newToken,
        displayName: customer.GuestCustomer?.DisplayName ?? displayName,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/customers/guest error:", error);
    return NextResponse.json(
      { error: "Failed to initialize guest session" },
      { status: 500 }
    );
  }
}
