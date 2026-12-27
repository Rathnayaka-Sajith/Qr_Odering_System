import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

function sanitizeDisplayName(name: unknown): string | null {
  if (typeof name !== "string") return null;
  const trimmed = name.trim().replace(/\s+/g, " ").slice(0, 60);
  return trimmed.length > 0 ? trimmed : null;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const existingToken =
      typeof body?.guestToken === "string" && body.guestToken.trim().length >= 8
        ? body.guestToken.trim().slice(0, 200)
        : null;
    const requestedName = sanitizeDisplayName(body?.displayName);
    const deviceInfo =
      typeof body?.deviceInfo === "string"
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
