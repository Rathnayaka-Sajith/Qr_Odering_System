import { currentAdmin, unauthorized } from '@/lib/admin-session';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  DEFAULT_TABLE_LOCATION,
  DEFAULT_TABLE_SEATS,
  DEFAULT_TABLE_SHAPE,
  mapDbTableToUi,
  mapUiTableStatus,
  parseTableNumber,
} from '@/lib/admin-api';

function getPrismaErrorCode(error: unknown): string | null {
  return typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
    ? error.code
    : null;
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

    let parsedSeats: number | undefined;
    if (body.seats !== undefined && body.seats !== '') {
      const seatCount = Number(body.seats);
      if (!Number.isInteger(seatCount) || seatCount < 1) {
        return NextResponse.json({ error: 'Seats must be a whole number of at least 1.' }, { status: 400 });
      }
      parsedSeats = seatCount;
    }

    const parsedNumber = parseTableNumber(body.name);

    const updated = await prisma.restaurantTable.update({
      where: { TableID: id, RestaurantID: admin.RestaurantID },
      data: {
        ...(parsedNumber ? { TableNumber: parsedNumber } : {}),
        ...(body.status !== undefined ? { Status: mapUiTableStatus(body.status) } : {}),
        ...(parsedSeats !== undefined ? { Seats: parsedSeats } : {}),
        ...(body.shape !== undefined ? { Shape: body.shape || DEFAULT_TABLE_SHAPE } : {}),
        ...(body.location !== undefined ? { Location: body.location || DEFAULT_TABLE_LOCATION } : {}),
      },
    });

    return NextResponse.json({ table: mapDbTableToUi(updated) });
  } catch (error: unknown) {
    const code = getPrismaErrorCode(error);
    if (code === 'P2025') {
      return NextResponse.json({ error: 'Table not found.' }, { status: 404 });
    }
    if (code === 'P2002') {
      return NextResponse.json({ error: 'That table number already exists for this restaurant.' }, { status: 409 });
    }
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
    if (getPrismaErrorCode(error) === 'P2025') {
      return NextResponse.json({ error: 'Table not found.' }, { status: 404 });
    }
    const message = error instanceof Error ? error.message : 'Failed to delete table';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
