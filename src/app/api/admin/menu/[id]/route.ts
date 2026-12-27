import { currentAdmin, unauthorized } from '@/lib/admin-session';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { mapDbMenuToUi } from '@/lib/admin-api';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await currentAdmin();
    if (!admin) return unauthorized();
    const { id } = await context.params;
    const body = await request.json();

    const updated = await prisma.menuItem.update({
      where: { ItemID: id, RestaurantID: admin.RestaurantID },
      data: {
        ...(body.name !== undefined ? { Name: String(body.name).trim() } : {}),
        ...(body.description !== undefined
          ? { Description: body.description ? String(body.description).trim() : null }
          : {}),
        ...(body.price !== undefined ? { Price: Math.max(0, Number(body.price) || 0) } : {}),
        ...(body.category !== undefined ? { Category: body.category || 'Main Course' } : {}),
        ...(body.image !== undefined ? { ImageURL: body.image || null } : {}),
        ...(body.soldOut !== undefined
          ? { AvailabilityStatus: body.soldOut ? 'SOLD_OUT' : 'AVAILABLE' }
          : {}),
      },
    });

    return NextResponse.json({ item: mapDbMenuToUi(updated) });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update menu item';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await currentAdmin();
    if (!admin) return unauthorized();
    const { id } = await context.params;
    await prisma.menuItem.delete({
      where: { ItemID: id, RestaurantID: admin.RestaurantID },
    });

    return NextResponse.json({ deleted: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete menu item';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
