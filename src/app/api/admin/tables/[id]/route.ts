import { currentAdmin, unauthorized } from '@/lib/admin-session';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  mapDbTableToUi,
  mapUiTableStatus,
  parseTableNumber,
} from '@/lib/admin-api';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await currentAdmin();
    if (!admin) return unauthorized();
    const { id } = await context.params;
    const body = await request.json();

    const parsedNumber = parseTableNumber(body.name);

    const updated = await prisma.restaurantTable.update({
      where: { TableID: id, RestaurantID: admin.RestaurantID },
      data: {
        ...(parsedNumber ? { TableNumber: parsedNumber } : {}),
        ...(body.status !== undefined ? { Status: mapUiTableStatus(body.status) } : {}),
        ...(body.seats !== undefined ? { Seats: Number(body.seats) > 0 ? Number(body.seats) : 4 } : {}),
        ...(body.shape !== undefined ? { Shape: body.shape || 'Square' } : {}),
        ...(body.location !== undefined ? { Location: body.location || 'Main Hall' } : {}),
      },
    });

    return NextResponse.json({ table: mapDbTableToUi(updated) });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update table';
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
    await prisma.restaurantTable.delete({
      where: { TableID: id, RestaurantID: admin.RestaurantID },
    });

    return NextResponse.json({ deleted: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete table';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
