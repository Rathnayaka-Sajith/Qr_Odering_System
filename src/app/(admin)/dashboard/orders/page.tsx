'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { AdminSkeleton, SkeletonBlock } from '@/components/admin/AdminSkeleton';
import { nextOrderStatus, orderStatusLabels, type AdminOrder, type OrderStatus } from '@/lib/admin-orders';
import type { PaymentMethod, PaymentStatus } from '@/generated/prisma/enums';

const statusFilters = Object.keys(orderStatusLabels) as OrderStatus[];
const paymentMethods: Record<PaymentMethod, string> = {
  CASH: 'Cash', CARD: 'Card', PAYHERE: 'Card (PayHere)', SPLIT: 'Split',
};
const paymentLabels: Record<PaymentStatus, string> = {
  PAID: 'Paid', PENDING: 'Unpaid', FAILED: 'Unpaid · failed',
  CANCELLED: 'Unpaid · cancelled', REFUNDED: 'Refunded',
};
const dateFormat = new Intl.DateTimeFormat('en-LK', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Colombo',
});
const badge = 'inline-block rounded-full px-2.5 py-1 text-xs font-medium';

export default function OrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updateError, setUpdateError] = useState('');
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/admin/orders', { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Could not load orders. Try refreshing.');
        const data = await response.json();
        if (!Array.isArray(data.orders)) throw new Error('The orders response was invalid.');
        if (!controller.signal.aborted) setOrders(data.orders);
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted) setError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [refresh]);

  async function advance(orderId: string, item: AdminOrder['items'][number]) {
    setUpdating(item.id);
    setUpdateError('');
    try {
      const response = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, status: item.status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not update the item.');
      const status: OrderStatus = data.status;
      setOrders(current => current?.map(order => order.id === orderId
        ? { ...order, items: order.items.map(row => row.id === item.id ? { ...row, status } : row) }
        : order) ?? null);
    } catch (error) {
      setUpdateError(error instanceof Error ? error.message : 'Could not update the item.');
    } finally {
      setUpdating(null);
    }
  }

  async function markCashPaid(orderId: string) {
    if (!confirm('Has the restaurant received the cash payment for this order?')) return;
    setUpdating(orderId);
    setUpdateError('');
    try {
      const response = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark-cash-paid', id: orderId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not record the cash payment.');
      setOrders(current => current?.map(order => order.id === orderId && order.bill
        ? { ...order, bill: { ...order.bill, status: 'PAID' } }
        : order) ?? null);
    } catch (error) {
      setUpdateError(error instanceof Error ? error.message : 'Could not record the cash payment.');
    } finally {
      setUpdating(null);
    }
  }

  const query = search.trim().toLowerCase();
  const visibleOrders = orders?.filter(order => {
    const matchesStatus = filter === 'ALL' || (order.cancelled
      ? filter === 'CANCELLED'
      : !order.awaitingPayment && order.items.some(item => item.status === filter));
    return matchesStatus && (
      order.id.toLowerCase().includes(query) ||
      `table ${order.table}`.includes(query) ||
      order.items.some(item => item.name.toLowerCase().includes(query))
    );
  });

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Orders</h1>
        <button
          type="button"
          disabled={loading || updating !== null}
          onClick={() => {
            setLoading(true);
            setError('');
            setUpdateError('');
            setRefresh(value => value + 1);
          }}
          className="inline-flex items-center gap-2 rounded-2xl bg-orange-600 px-4 py-2.5 font-medium text-white hover:bg-orange-700 disabled:opacity-60"
        >
          <RefreshCw className="size-4" aria-hidden="true" /> Refresh
        </button>
      </div>
      {loading && <AdminSkeleton view="orders" />}
      {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
      {updateError && <p role="alert" className="text-red-600 dark:text-red-400">{updateError}</p>}
      {!loading && visibleOrders && (
        <>
          <label className="relative block">
            <span className="sr-only">Search orders</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <input type="search" value={search} onChange={event => setSearch(event.target.value)}
              placeholder="Search by table, order ID, or item..."
              className="glass-input w-full rounded-2xl border border-white/20 py-2.5 pl-12 pr-4 text-gray-900 focus-visible:outline-orange-500 dark:border-white/10 dark:text-white" />
          </label>
          <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Kitchen status filters">
            {(['ALL', ...statusFilters] as const).map(status => (
              <button key={status} type="button" aria-pressed={status === filter} onClick={() => setFilter(status)}
                className={`whitespace-nowrap rounded-2xl px-4 py-2 text-sm font-medium ${status === filter ? 'bg-orange-600 text-white' : 'glass-card text-gray-700 dark:text-gray-300'}`}>
                {status === 'ALL' ? 'All' : orderStatusLabels[status]}
              </button>
            ))}
          </div>
          {visibleOrders.length === 0 ? (
            <p className="glass-card rounded-2xl p-10 text-center text-gray-500 dark:text-gray-400">
              {orders?.length ? 'No orders match your filters.' : 'No orders yet.'}
            </p>
          ) : (
            <div className="glass-card overflow-x-auto rounded-2xl">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/20 bg-white/30 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:border-white/10 dark:bg-white/5 dark:text-gray-400">
                  <tr>{['Order', 'Table', 'Items & kitchen status', 'Bill', 'Payment method'].map(heading => (
                    <th key={heading} scope="col" className="whitespace-nowrap px-6 py-4">{heading}</th>
                  ))}</tr>
                </thead>
                <tbody className="divide-y divide-white/20 text-gray-900 dark:divide-white/10 dark:text-white">
                  {visibleOrders.map(order => (
                    <tr key={order.id} className="align-top hover:bg-white/30 dark:hover:bg-white/5">
                      <td className="whitespace-nowrap px-6 py-4">
                        <p className="font-medium" title={order.id}>#{order.id.slice(-8)}</p>
                        <time dateTime={order.placedAt} className="text-xs text-gray-500 dark:text-gray-400">{dateFormat.format(new Date(order.placedAt))}</time>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">Table {order.table}</td>
                      <td className="min-w-72 px-6 py-4">
                        <details>
                          <summary className="cursor-pointer space-x-2">
                            <span>{order.items.reduce((quantity, item) => quantity + item.quantity, 0)} items</span>
                            {order.awaitingPayment && <span className={`${badge} bg-gray-500/10`}>Awaiting card payment</span>}
                            {!order.awaitingPayment && (order.cancelled ? ['CANCELLED' as const] : [...new Set(order.items.map(item => item.status))]).map(status => (
                              <span key={status} className={`${badge} bg-orange-500/10 text-orange-700 dark:text-orange-300`}>{orderStatusLabels[status]}</span>
                            ))}
                          </summary>
                          <ul className="mt-3 space-y-3">
                            {order.items.map(item => {
                              const next = order.cancelled || order.awaitingPayment ? undefined : nextOrderStatus[item.status];
                              return (
                                <li key={item.id} className="flex items-center justify-between gap-3">
                                  <div>
                                    <p className="font-medium">{item.quantity} × {item.name}</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">{order.awaitingPayment ? 'Awaiting card payment' : orderStatusLabels[item.status]}</p>
                                  </div>
                                  {next && <button type="button" disabled={updating !== null}
                                    aria-busy={updating === item.id}
                                    onClick={() => void advance(order.id, item)}
                                    className="shrink-0 rounded-lg bg-orange-500/10 px-3 py-2 text-xs font-medium text-orange-700 dark:text-orange-300">
                                    {updating === item.id ? <><span className="sr-only">Updating status</span><SkeletonBlock className="h-4 w-20" /></> : `Mark ${orderStatusLabels[next].toLowerCase()}`}
                                  </button>}
                                </li>
                              );
                            })}
                          </ul>
                        </details>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <span className={`${badge} ${order.bill?.status === 'PAID' ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300' : 'bg-gray-500/10 text-gray-700 dark:text-gray-300'}`}>
                          {order.bill ? paymentLabels[order.bill.status] : 'Unpaid · no bill'}
                        </span>
                        {order.bill && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Rs. {order.bill.amount}</p>}
                        {!order.cancelled && order.bill?.method === 'CASH' && order.bill.status === 'PENDING' && (
                          <button type="button" disabled={updating !== null} aria-busy={updating === order.id}
                            onClick={() => void markCashPaid(order.id)}
                            className="mt-2 rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 disabled:opacity-60 dark:text-emerald-300">
                            {updating === order.id ? <><span className="sr-only">Recording cash payment</span><SkeletonBlock className="h-4 w-20" /></> : 'Mark cash paid'}
                          </button>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">{order.bill ? paymentMethods[order.bill.method] : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
