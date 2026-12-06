import { currentAdmin, unauthorized } from '@/lib/admin-session';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    const admin = await currentAdmin();
    if (!admin) return unauthorized();
    const restaurantId = admin.RestaurantID;

    const day = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date());
    const start = new Date(day + 'T00:00:00+05:30');
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    const [tables, menuItemsCount, activeSessions, paidBills] = await Promise.all([
      prisma.restaurantTable.findMany({
        where: { RestaurantID: restaurantId },
        orderBy: { TableNumber: 'asc' },
      }),
      prisma.menuItem.count({
        where: { RestaurantID: restaurantId },
      }),
      prisma.orderSession.findMany({
        where: {
          Table: { RestaurantID: restaurantId },
          SessionStatus: { in: ['ACTIVE', 'CHECKOUT_LOCKED'] },
        },
        include: {
          Table: { select: { TableNumber: true } },
          OrderItems: {
            orderBy: { OrderTime: 'desc' },
            take: 1,
            select: { OrderStatus: true, OrderTime: true },
          },
        },
      }),
      prisma.bill.findMany({
        where: {
          OrderSession: { Table: { RestaurantID: restaurantId } },
          PaymentStatus: 'PAID',
          PaidAt: { gte: start, lt: end },
        },
        orderBy: { PaidAt: 'desc' },
      }),
    ]);

    const occupied = tables
      .filter((t) => t.Status === 'OCCUPIED')
      .map((t) => `Table ${t.TableNumber}`);
    const available = tables
      .filter((t) => t.Status === 'AVAILABLE')
      .map((t) => `Table ${t.TableNumber}`);
    const reserved = tables
      .filter((t) => t.Status === 'RESERVED')
      .map((t) => `Table ${t.TableNumber}`);

    const revenueCents = paidBills.reduce((sum, bill) => sum + bill.FinalAmount.times(100).toNumber(), 0);
    const totalRevenue = revenueCents / 100;

    const activeOrders = activeSessions.map((s) => {
      const latestItem = s.OrderItems[0];
      return {
        id: s.OrderSessionID,
        table: `Table ${s.Table.TableNumber}`,
        status: latestItem?.OrderStatus ?? s.SessionStatus,
        time: latestItem?.OrderTime
          ? new Date(latestItem.OrderTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : 'Active',
      };
    });

    const transactions = paidBills.map((b) => ({
      id: b.BillID,
      amount: Number(b.FinalAmount).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
      method: { CASH: 'Cash', CARD: 'Card', PAYHERE: 'PayHere', SPLIT: 'Split' }[b.PaymentMethod],
      time: b.PaidAt!.toLocaleTimeString('en-US', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit' }),
    }));

    return NextResponse.json({
      stats: {
        totalTables: tables.length,
        activeOrders: activeOrders.length,
        menuItems: menuItemsCount,
        todayRevenue: `Rs. ${totalRevenue.toLocaleString('en-US')}`,
      },
      tablesDetailed: {
        total: tables.length,
        occupied,
        available,
        reserved,
      },
      activeOrders,
      transactions,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load dashboard stats';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
