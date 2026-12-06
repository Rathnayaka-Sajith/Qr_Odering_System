import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const restaurant = await prisma.restaurant.findUnique({
      where: { RestaurantID: id },
      include: {
        Branch: { orderBy: { createdAt: "asc" } },
        User: {
          where: { role: "RESTAURANT_ADMIN" },
          take: 1,
        },
        POSConnection: { take: 1 },
        RestaurantTheme: { take: 1 },
      },
    });

    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    }

    return NextResponse.json({ restaurant });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch restaurant";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    const existing = await prisma.restaurant.findUnique({
      where: { RestaurantID: id },
      include: {
        Branch: { orderBy: { createdAt: "asc" } },
        User: { where: { role: "RESTAURANT_ADMIN" }, take: 1 },
        POSConnection: { take: 1 },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.restaurant.update({
        where: { RestaurantID: id },
        data: {
          Name: body.name ?? existing.Name,
          slug: body.slug ?? existing.slug,
          email: body.email !== undefined ? body.email : existing.email,
          phone: body.phone !== undefined ? body.phone : existing.phone,
          status: body.status ?? existing.status,
          SubscriptionStatus:
            body.status === "INACTIVE"
              ? "INACTIVE"
              : body.status === "ACTIVE"
              ? "ACTIVE"
              : existing.SubscriptionStatus,
        },
      });

      if (body.admin && existing.User[0]) {
        await tx.user.update({
          where: { id: existing.User[0].id },
          data: {
            firstName: body.admin.firstName ?? existing.User[0].firstName,
            lastName: body.admin.lastName ?? existing.User[0].lastName,
            username: body.admin.username ?? existing.User[0].username,
            email: body.admin.email ?? existing.User[0].email,
            mustChangePassword:
              body.admin.mustChangePassword ?? existing.User[0].mustChangePassword,
          },
        });
      }

      if (body.branch && existing.Branch[0]) {
        await tx.branch.update({
          where: { id: existing.Branch[0].id },
          data: {
            name: body.branch.name ?? existing.Branch[0].name,
            city: body.branch.city ?? existing.Branch[0].city,
            address: body.branch.address ?? existing.Branch[0].address,
            status: body.status ?? existing.Branch[0].status,
          },
        });
      } else if (body.status && existing.Branch.length > 0) {
        await tx.branch.updateMany({
          where: { restaurantId: id },
          data: { status: body.status },
        });
      }

      if (body.posConnection) {
        const existingPos = existing.POSConnection[0];
        if (existingPos) {
          await tx.pOSConnection.update({
            where: { id: existingPos.id },
            data: {
              type: body.posConnection.type ?? existingPos.type,
              status: body.posConnection.status ?? existingPos.status,
              apiUrl: body.posConnection.apiUrl ?? existingPos.apiUrl,
            },
          });
        } else {
          await tx.pOSConnection.create({
            data: {
              restaurantId: id,
              type: body.posConnection.type || "MOCK_POS",
              status: body.posConnection.status || "ACTIVE",
              apiUrl: body.posConnection.apiUrl || null,
            },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          action: "UPDATE_RESTAURANT",
          actorId: existing.User[0]?.id || existing.SuperAdminID,
          restaurantId: id,
          details: body.status
            ? `Updated restaurant "${body.name ?? existing.Name}" (status: ${body.status})`
            : `Updated restaurant "${body.name ?? existing.Name}"`,
        },
      });
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update restaurant";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await prisma.restaurant.delete({ where: { RestaurantID: id } });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to delete restaurant";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
