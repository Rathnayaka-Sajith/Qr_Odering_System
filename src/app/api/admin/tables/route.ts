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

export async function GET() {
  try {
    const admin = await currentAdmin();
    if (!admin) return unauthorized();
    const restaurantId = admin.RestaurantID;
    const tables = await prisma.restaurantTable.findMany({
      where: { RestaurantID: restaurantId },
      orderBy: { TableNumber: 'asc' },
    });

    return NextResponse.json({
      tables: tables.map(mapDbTableToUi),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch tables';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await currentAdmin();
    if (!admin) return unauthorized();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
    }
    const restaurantId = admin.RestaurantID;

    let tableNumber = parseTableNumber(body.name) ?? (typeof body.tableNumber === 'number' ? body.tableNumber : null);
    if (!tableNumber) {
      const lastTable = await prisma.restaurantTable.findFirst({
        where: { RestaurantID: restaurantId },
        orderBy: { TableNumber: 'desc' },
        select: { TableNumber: true },
      });
      tableNumber = (lastTable?.TableNumber ?? 0) + 1;
    }

    const existing = await prisma.restaurantTable.findUnique({
      where: {
        RestaurantID_TableNumber: {
          RestaurantID: restaurantId,
          TableNumber: tableNumber,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: `Table ${tableNumber} already exists for this restaurant.` },
        { status: 409 }
      );
    }

    const qrUrl = new URL(`/${encodeURIComponent(restaurantId)}/menu`, process.env.APP_PUBLIC_URL || request.nextUrl.origin);
    qrUrl.searchParams.set('table', String(tableNumber));
    qrUrl.searchParams.set('t', crypto.randomUUID());
    const created = await prisma.restaurantTable.create({
      data: {
        RestaurantID: restaurantId,
        TableNumber: tableNumber,
        QRCodeString: qrUrl.toString(),
        Status: mapUiTableStatus(body.status),
        Seats: Number(body.seats) > 0 ? Number(body.seats) : DEFAULT_TABLE_SEATS,
        Shape: body.shape || DEFAULT_TABLE_SHAPE,
        Location: body.location || DEFAULT_TABLE_LOCATION,
      },
    });

    return NextResponse.json({ table: mapDbTableToUi(created) }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create table';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
