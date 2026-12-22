import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const id = String(body.id ?? "").trim();
    if (!id) {
      return NextResponse.json({ error: "Complaint ID is required." }, { status: 400 });
    }

    const existing = await prisma.complaint.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Complaint not found." }, { status: 404 });
    }

    const updated = await prisma.complaint.update({
      where: { id },
      data: {
        status: body.status ?? existing.status,
        priority: body.priority ?? existing.priority,
        description:
          body.description !== undefined ? body.description : existing.description,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_COMPLAINT",
        actorId: "SUPER_ADMIN",
        restaurantId: updated.restaurantId,
        details: `Updated complaint ${updated.ticketCode} status to ${updated.status}`,
      },
    });

    return NextResponse.json({
      complaint: {
        id: updated.id,
        ticketCode: updated.ticketCode,
        restaurantId: updated.restaurantId,
        restaurant: updated.restaurantName,
        subject: updated.subject,
        description: updated.description || "",
        priority: updated.priority,
        status: updated.status,
        date: updated.createdAt.toISOString(),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update complaint";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Complaint ID is required." }, { status: 400 });
    }
    await prisma.complaint.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to delete complaint";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
