import { NextRequest, NextResponse } from 'next/server';
import { currentAdmin, unauthorized } from '@/lib/admin-session';
import { prisma } from '@/lib/db';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_IN_MS = 24 * 60 * 60 * 1000;
const COLOMBO_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Colombo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Returns daily order session counts between `start` and `end` (`YYYY-MM-DD`)
 * for the authenticated admin's restaurant.
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await currentAdmin();
    if (!admin) return unauthorized();

    const { searchParams } = new URL(request.url);
    const startParam = searchParams.get('start') ?? '';
    const endParam = searchParams.get('end') ?? '';

    if (!DATE_PATTERN.test(startParam) || !DATE_PATTERN.test(endParam) || startParam > endParam) {
      return NextResponse.json(
        { error: 'Valid start and end dates (YYYY-MM-DD) are required.' },
        { status: 400 }
      );
    }

    const rangeStart = new Date(`${startParam}T00:00:00+05:30`);
    const rangeEnd = new Date(new Date(`${endParam}T00:00:00+05:30`).getTime() + DAY_IN_MS);

    const sessions = await prisma.orderSession.findMany({
      where: {
        Table: { RestaurantID: admin.RestaurantID },
        SessionStatus: { not: 'CANCELLED' },
        OrderItems: {
          some: {
            OrderTime: { gte: rangeStart, lt: rangeEnd },
          },
        },
      },
      select: {
        OrderItems: {
          orderBy: { OrderTime: 'asc' },
          take: 1,
          select: { OrderTime: true },
        },
      },
    });

    const countsByDay = new Map<string, number>();
    for (const session of sessions) {
      const firstItem = session.OrderItems[0];
      if (!firstItem) continue;
      const dayKey = COLOMBO_DAY.format(firstItem.OrderTime);
      countsByDay.set(dayKey, (countsByDay.get(dayKey) ?? 0) + 1);
    }

    const series: { date: number; orders: number }[] = [];
    for (let t = Date.parse(startParam); t <= Date.parse(endParam); t += DAY_IN_MS) {
      const dayKey = new Date(t).toISOString().slice(0, 10);
      series.push({ date: t, orders: countsByDay.get(dayKey) ?? 0 });
    }

    return NextResponse.json({ series }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error: unknown) {
    console.error('Failed to load order analysis:', error);
    return NextResponse.json({ error: 'Could not load order analytics.' }, { status: 500 });
  }
}
