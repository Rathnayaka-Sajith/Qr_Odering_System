import { NextResponse } from "next/server";
import { currentAdmin, unauthorized } from "@/lib/admin-session";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const admin = await currentAdmin();
  if (!admin) return unauthorized();

  try {
    const body = await req.json();
    const subject = String(body.subject ?? "").trim();
    const description = body.description ? String(body.description).trim() : null;
    const priority = ["Low", "Medium", "High"].includes(body.priority)
      ? String(body.priority)
      : "Medium";

    if (!subject) {
      return NextResponse.json(
        { error: "Please enter a subject for your complaint." },
        { status: 400 }
      );
    }

    const restaurant = await prisma.restaurant.findUnique({
      where: { RestaurantID: admin.RestaurantID },
      select: { Name: true },
    });

    const restaurantName = restaurant?.Name || "Restaurant";
    const ticketCode = `CMP-${Date.now().toString(36).toUpperCase().slice(-4)}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;

    const created = await prisma.complaint.create({
      data: {
        ticketCode,
        restaurantId: admin.RestaurantID,
        restaurantName,
        subject,
        description,
        priority,
        status: "Pending",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_COMPLAINT",
        actorId: admin.AdminID,
        restaurantId: admin.RestaurantID,
        details: `Complaint ${created.ticketCode} submitted by ${restaurantName}: ${created.subject}`,
      },
    });

    return NextResponse.json(
      {
        success: true,
        ticketCode: created.ticketCode,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to submit complaint.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
