'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { AdminSkeleton } from '@/components/admin/AdminSkeleton';
import { orderStatusLabels } from '@/lib/admin-orders';
import { loadCustomerOrder, type CustomerOrder } from '@/lib/customer-checkout';

export default function OrderTrackingPage() {
  const { restaurantId, orderId } = useParams<{ restaurantId: string; orderId: string }>();
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const order = await loadCustomerOrder(orderId, controller.signal);
        if (order.restaurantId !== restaurantId) throw new Error('Order not found.');
        if (controller.signal.aborted) return;
        setOrder(order);
        setError('');
        if (order.bill?.status === 'PENDING' || order.items.some(item => !['SERVED', 'CANCELLED'].includes(item.status))) {
          timer = setTimeout(refresh, 5000);
        }
      } catch (error) {
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'Could not load the order.');
      }
    }
    void refresh();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [orderId, restaurantId]);

  const online = order?.bill?.method === 'PAYHERE';
  const paymentStatus = order?.bill?.status;
  const labels = { PAID: 'Paid', PENDING: 'Unpaid', REFUNDED: 'Refunded', FAILED: 'Payment failed', CANCELLED: 'Payment cancelled' };
  return (
    <main className="min-h-full space-y-5 px-4 py-5">
      <h1 className="text-xl font-bold">Order Status</h1>
      {!order && !error && <AdminSkeleton view="orders" />}
      {error && <p role="alert" className="text-red-300">{error}</p>}
      {order && (
        <section className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="flex justify-between gap-3">
            <p title={order.id}>Order #{order.id.slice(-8)}</p>
            <p className="text-[#eec777]">Table {order.table}</p>
          </div>
          <ul className="divide-y divide-white/10">
            {order.items.map(item => (
              <li key={item.id} className="flex justify-between gap-3 py-3 text-sm">
                <div><p>{item.quantity} × {item.name}</p><p className="text-gray-400">{online && paymentStatus !== 'PAID' && item.status === 'PLACED' ? 'Awaiting payment' : orderStatusLabels[item.status]}</p></div>
                <p className="shrink-0">Rs. {item.subtotal}</p>
              </li>
            ))}
          </ul>
          {order.bill && (
            <div className="border-t border-white/10 pt-4">
              <p className="flex justify-between font-semibold"><span>Total</span><span>Rs. {order.bill.amount}</span></p>
              <p className="mt-1 text-sm text-gray-400">{online ? 'Card' : 'Cash'} · {labels[order.bill.status]}</p>
              {online && paymentStatus === 'PENDING' && <p className="mt-2 text-sm text-gray-400">Waiting for PayHere confirmation. This page updates automatically.</p>}
              {online && (paymentStatus === 'FAILED' || paymentStatus === 'CANCELLED') && (
                <Link href={`/${restaurantId}/payment/card?order=${encodeURIComponent(orderId)}`} className="mt-3 inline-block text-sm text-[#eec777] underline">Retry payment</Link>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
