import { currentAdmin, unauthorized } from '@/lib/admin-session';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { mapDbMenuToUi } from '@/lib/admin-api';

const DEFAULT_MENU_CATEGORY = 'Main Course';

export async function GET() {
  try {
    const admin = await currentAdmin();
    if (!admin) return unauthorized();
    const restaurantId = admin.RestaurantID;
    const items = await prisma.menuItem.findMany({
      where: { RestaurantID: restaurantId },
      orderBy: { Name: 'asc' },
    });

    return NextResponse.json({
      items: items.map(mapDbMenuToUi),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch menu items';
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

    const price = Number(body.price);
    if (!body.name || Number.isNaN(price) || price < 0) {
      return NextResponse.json(
        { error: 'Valid item name and non-negative price are required.' },
        { status: 400 }
      );
    }

    const created = await prisma.menuItem.create({
      data: {
        RestaurantID: restaurantId,
        Name: String(body.name).trim(),
        Description: body.description ? String(body.description).trim() : null,
        Price: price,
        AvailabilityStatus: body.soldOut ? 'SOLD_OUT' : 'AVAILABLE',
        Category: body.category || DEFAULT_MENU_CATEGORY,
        ImageURL: body.image || null,
      },
    });

    return NextResponse.json({ item: mapDbMenuToUi(created) }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create menu item';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
