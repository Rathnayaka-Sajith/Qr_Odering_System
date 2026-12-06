import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import type { OrderSessionSelect } from '@/generated/prisma/models/OrderSession';
import { checkoutTokenHash, payHereConfig } from '@/lib/customer-order-access';

const noStore = { 'Cache-Control': 'private, no-store' };
const orderSelect = {
  OrderSessionID: true,
  Table: { select: { RestaurantID: true, TableNumber: true } },
  Bill: { select: { FinalAmount: true, PaymentMethod: true, PaymentStatus: true } },
  OrderItems: {
    orderBy: [{ OrderTime: 'asc' }, { OrderItemID: 'asc' }],
    select: { Quantity: true, OrderStatus: true, Subtotal: true, MenuItem: { select: { ItemID: true, Name: true } } },
  },
} satisfies OrderSessionSelect;

function orderByToken(token: string) {
  return prisma.orderSession.findUnique({ where: { CheckoutToken: token }, select: orderSelect });
}

function response(order: NonNullable<Awaited<ReturnType<typeof orderByToken>>>, status = 200) {
  return NextResponse.json({
    id: order.OrderSessionID,
    restaurantId: order.Table.RestaurantID,
    table: order.Table.TableNumber,
    bill: order.Bill && {
      amount: order.Bill.FinalAmount.toFixed(2), method: order.Bill.PaymentMethod, status: order.Bill.PaymentStatus,
    },
    items: order.OrderItems.map(item => ({
      id: item.MenuItem.ItemID, name: item.MenuItem.Name, quantity: item.Quantity,
      status: item.OrderStatus, subtotal: item.Subtotal.toFixed(2),
    })),
  }, { status, headers: noStore });
}

export async function GET(request: Request) {
  const token = checkoutTokenHash(request.headers.get('x-checkout-token'));
  const orderId = new URL(request.url).searchParams.get('id');
  if (!token || !orderId) return NextResponse.json({ error: 'Order not found.' }, { status: 404, headers: noStore });
  try {
    const order = await orderByToken(token);
    if (!order || order.OrderSessionID !== orderId) return NextResponse.json({ error: 'Order not found.' }, { status: 404, headers: noStore });
    return response(order);
  } catch {
    return NextResponse.json({ error: 'Could not load the order.' }, { status: 500, headers: noStore });
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const token = checkoutTokenHash(request.headers.get('x-checkout-token'));
  const { restaurantId, table, qr, method, items, expectedAmount } = body ?? {};
  if (!token || typeof restaurantId !== 'string' || !restaurantId || restaurantId.length > 64 ||
      !Number.isInteger(table) || table <= 0 || table > 2147483647 ||
      (qr !== null && (typeof qr !== 'string' || qr.length > 128)) ||
      !['CASH', 'PAYHERE'].includes(method) || typeof expectedAmount !== 'string' || !/^\d{1,8}\.\d{2}$/.test(expectedAmount) ||
      !Array.isArray(items) || !items.length || items.length > 50) {
    return NextResponse.json({ error: 'Scan a table QR code and add menu items before placing an order.' }, { status: 400 });
  }
  const quantities = new Map<string, number>();
  for (const item of items) {
    if (typeof item?.id !== 'string' || !item.id || item.id.length > 64 || quantities.has(item.id) ||
        !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 50) {
      return NextResponse.json({ error: 'The cart contains an invalid item or quantity.' }, { status: 400 });
    }
    quantities.set(item.id, item.quantity);
  }
  const replay = async () => {
    const existing = await orderByToken(token);
    if (!existing) return null;
    const matches = existing.Table.RestaurantID === restaurantId && existing.Table.TableNumber === table &&
      existing.Bill?.PaymentMethod === method && existing.OrderItems.length === quantities.size &&
      existing.OrderItems.every(item => quantities.get(item.MenuItem.ItemID) === item.Quantity);
    return matches ? response(existing) : NextResponse.json({ error: 'This checkout was already used for a different order.' }, { status: 409 });
  };
  try {
    const existing = await replay();
    if (existing) return existing;
    if (method === 'PAYHERE' && !payHereConfig()) {
      return NextResponse.json({ error: 'Online card payment is unavailable. Choose Pay at Table.' }, { status: 503 });
    }
    const result = await prisma.$transaction(async tx => {
      const tableRecord = await tx.restaurantTable.findUnique({
        where: { RestaurantID_TableNumber: { RestaurantID: restaurantId, TableNumber: table } },
        select: { TableID: true, Status: true, QRCodeString: true },
      });
      if (!tableRecord || tableRecord.Status === 'INACTIVE' ||
          new URL(tableRecord.QRCodeString, 'https://qmenu.lk').searchParams.get('t') !== qr) {
        return NextResponse.json({ error: 'This table link is invalid. Scan your table QR code again.' }, { status: 404 });
      }
      const menu = await tx.menuItem.findMany({
        where: { RestaurantID: restaurantId, ItemID: { in: [...quantities.keys()] }, AvailabilityStatus: 'AVAILABLE' },
        select: { ItemID: true, Price: true },
      });
      if (menu.length !== quantities.size) return NextResponse.json({ error: 'A menu item is no longer available. Update your cart and try again.' }, { status: 409 });
      const lines = menu.map(item => ({
        ItemID: item.ItemID, Quantity: quantities.get(item.ItemID)!, Subtotal: item.Price.times(quantities.get(item.ItemID)!),
      }));
      const total = lines.slice(1).reduce((sum, line) => sum.plus(line.Subtotal), lines[0].Subtotal);
      if (total.isNegative() || total.greaterThan('99999999.99') || (method === 'PAYHERE' && total.isZero())) {
        return NextResponse.json({ error: 'The order total is outside the supported range.' }, { status: 400 });
      }
      if (total.toFixed(2) !== expectedAmount) {
        return NextResponse.json({ error: 'Menu prices changed. Remove and re-add the items from the current menu, then try again.' }, { status: 409 });
      }
      const guest = await tx.customer.create({ data: {
        CustomerType: 'GUEST', GuestCustomer: { create: { GuestToken: crypto.randomUUID() } },
      }, select: { CustomerID: true } });
      const order = await tx.orderSession.create({
        data: {
          TableID: tableRecord.TableID, CheckoutToken: token, CustomerID: guest.CustomerID,
          SessionStatus: method === 'PAYHERE' ? 'CHECKOUT_LOCKED' : 'ACTIVE',
          OrderItems: { createMany: { data: lines } },
          Bill: { create: { CustomerID: guest.CustomerID, TotalAmount: total, FinalAmount: total, PaymentMethod: method } },
        },
        select: orderSelect,
      });
      return { order };
    });
    return result instanceof Response ? result : response(result.order, 201);
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && error.code === 'P2002') {
      const existing = await replay().catch(() => null);
      if (existing) return existing;
    }
    console.error('Could not place customer order:', error);
    return NextResponse.json({ error: 'Could not place the order. Please try again.' }, { status: 500 });
  }
}
