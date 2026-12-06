import { NextResponse } from 'next/server';
import { currentAdmin, unauthorized } from '@/lib/admin-session';
import { prisma } from '@/lib/db';
import { nextOrderStatus, orderStatusLabels, type AdminOrder } from '@/lib/admin-orders';
import type { OrderStatus } from '@/generated/prisma/enums';

export async function GET() {
  try {
    const admin = await currentAdmin();
    if (!admin) return unauthorized();
    const sessions = await prisma.orderSession.findMany({
      where: { Table: { RestaurantID: admin.RestaurantID }, OrderItems: { some: {} } },
      select: {
        OrderSessionID: true,
        SessionStatus: true,
        Table: { select: { TableNumber: true } },
        Bill: { select: { FinalAmount: true, PaymentMethod: true, PaymentStatus: true } },
        OrderItems: {
          orderBy: [{ OrderTime: 'asc' }, { OrderItemID: 'asc' }],
          select: {
            OrderItemID: true, OrderTime: true, Quantity: true, OrderStatus: true,
            MenuItem: { select: { Name: true } },
          },
        },
      },
    });
    const orders: AdminOrder[] = sessions.flatMap(session => {
      const first = session.OrderItems[0];
      if (!first) return [];
      return [{
        id: session.OrderSessionID,
        table: session.Table.TableNumber,
        placedAt: first.OrderTime.toISOString(),
        cancelled: session.SessionStatus === 'CANCELLED',
        items: session.OrderItems.map(item => ({
          id: item.OrderItemID, name: item.MenuItem.Name, quantity: item.Quantity, status: item.OrderStatus,
        })),
        bill: session.Bill && {
          amount: session.Bill.FinalAmount.toFixed(2),
          method: session.Bill.PaymentMethod,
          status: session.Bill.PaymentStatus,
        },
      }];
    });
    orders.sort((a, b) => b.placedAt.localeCompare(a.placedAt) || b.id.localeCompare(a.id));
    return NextResponse.json({ orders }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Failed to load admin orders:', error);
    return NextResponse.json({ error: 'Could not load orders.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await currentAdmin();
    if (!admin) return unauthorized();
    const body = await request.json().catch(() => null);
    if (typeof body?.id !== 'string' || typeof body.status !== 'string' ||
        !Object.hasOwn(orderStatusLabels, body.status)) {
      return NextResponse.json({ error: 'A valid item and current status are required.' }, { status: 400 });
    }
    const current = body.status as OrderStatus;
    const status = nextOrderStatus[current];
    if (!status) return NextResponse.json({ error: 'This status cannot advance.' }, { status: 400 });
    const result = await prisma.orderItem.updateMany({
      where: {
        OrderItemID: body.id,
        OrderStatus: current,
        OrderSession: { Table: { RestaurantID: admin.RestaurantID }, SessionStatus: { not: 'CANCELLED' } },
      },
      data: { OrderStatus: status },
    });
    if (!result.count) {
      return NextResponse.json({ error: 'This item could not be updated. Refresh the orders to get its current status.' }, { status: 409 });
    }
    return NextResponse.json({ status });
  } catch (error) {
    console.error('Failed to advance kitchen status:', error);
    return NextResponse.json({ error: 'Could not update the order item.' }, { status: 500 });
  }
}
