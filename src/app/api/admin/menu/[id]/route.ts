import { currentAdmin, unauthorized } from '@/lib/admin-session';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { mapDbMenuToUi } from '@/lib/admin-api';

const DEFAULT_MENU_CATEGORY = 'Main Course';

function isPrismaNotFound(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2025';
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await currentAdmin();
    if (!admin) return unauthorized();
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
    }

    let parsedPrice: number | undefined;
    if (body.price !== undefined) {
      parsedPrice = Number(body.price);
      if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
        return NextResponse.json(
          { error: 'Price must be a valid non-negative number.' },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.menuItem.update({
      where: { ItemID: id, RestaurantID: admin.RestaurantID },
      data: {
        ...(body.name !== undefined ? { Name: String(body.name).trim() } : {}),
        ...(body.description !== undefined
          ? { Description: body.description ? String(body.description).trim() : null }
          : {}),
        ...(parsedPrice !== undefined ? { Price: parsedPrice } : {}),
        ...(body.category !== undefined ? { Category: body.category || DEFAULT_MENU_CATEGORY } : {}),
        ...(body.image !== undefined ? { ImageURL: body.image || null } : {}),
        ...(body.soldOut !== undefined
          ? { AvailabilityStatus: body.soldOut ? 'SOLD_OUT' : 'AVAILABLE' }
          : {}),
      },
    });

    return NextResponse.json({ item: mapDbMenuToUi(updated) });
  } catch (error: unknown) {
    if (isPrismaNotFound(error)) {
      return NextResponse.json({ error: 'Menu item not found.' }, { status: 404 });
    }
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
    if (isPrismaNotFound(error)) {
      return NextResponse.json({ error: 'Menu item not found.' }, { status: 404 });
    }
    const message = error instanceof Error ? error.message : 'Failed to delete menu item';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
