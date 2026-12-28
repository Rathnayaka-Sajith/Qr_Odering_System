import { currentAdmin, unauthorized } from '@/lib/admin-session';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

interface ImportRow {
  name?: string;
  price?: number | string;
  category?: string;
  description?: string;
  soldOut?: boolean | string;
  image?: string;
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
    const rows: ImportRow[] = Array.isArray(body.items) ? body.items : [];

    if (rows.length === 0) {
      return NextResponse.json({ error: 'No menu items provided for import.' }, { status: 400 });
    }

    const validData = [];
    for (const [index, row] of rows.entries()) {
      const name = typeof row?.name === 'string' ? row.name.trim() : '';
      const price = String(row?.price ?? '').trim();
      if (!name || !/^\d{1,8}(?:\.\d{1,2})?$/.test(price)) {
        return NextResponse.json({ error: `Record ${index + 2} needs an item name and a valid price.` }, { status: 400 });
      }
      const status = String(row.soldOut ?? '').trim().toLowerCase().replace(/\s+/g, '_');
      if (!['', 'true', 'false', 'available', 'sold_out', 'hidden'].includes(status)) {
        return NextResponse.json({ error: `Unrecognized availability in record ${index + 2}.` }, { status: 400 });
      }
      const soldOut = typeof row.soldOut === 'boolean' ? row.soldOut : ['sold_out', 'false'].includes(status);
      validData.push({
        RestaurantID: restaurantId, Name: name, Price: price,
        Description: row.description?.trim() || null, Category: row.category?.trim() || 'Main Course',
        ImageURL: row.image?.trim() || null,
        AvailabilityStatus: status === 'hidden' ? 'HIDDEN' as const : soldOut ? 'SOLD_OUT' as const : 'AVAILABLE' as const,
      });
    }

    const result = await prisma.menuItem.createMany({
      data: validData,
    });

    return NextResponse.json({
      importedCount: result.count,
    }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to import menu items';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
