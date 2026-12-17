import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(request: Request) {
  const restaurantId = new URL(request.url).searchParams.get('restaurantId');
  if (!restaurantId || restaurantId.length > 64) return NextResponse.json({ error: 'Restaurant is required.' }, { status: 400 });
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { RestaurantID: restaurantId },
      select: {
        Name: true,
        MenuItems: {
          where: { AvailabilityStatus: 'AVAILABLE' },
          orderBy: { Name: 'asc' },
          select: { ItemID: true, Name: true, Description: true, Price: true, Category: true, ImageURL: true },
        },
      },
    });
    if (!restaurant) return NextResponse.json({ error: 'Restaurant not found.' }, { status: 404 });
    return NextResponse.json({ name: restaurant.Name, items: restaurant.MenuItems.map(item => ({
      id: item.ItemID, title: item.Name, description: item.Description || '', category: item.Category,
      price: item.Price.toNumber(), image: item.ImageURL || '',
    })) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Could not load the restaurant menu.' }, { status: 500 });
  }
}
