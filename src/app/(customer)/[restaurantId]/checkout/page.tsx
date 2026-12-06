'use client';

import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useRef, useState } from 'react';
import { ArrowLeft, CreditCard, Utensils } from 'lucide-react';
import { useCart } from '../../CartContext';
import { tableSearch, type CustomerOrder } from '@/lib/customer-checkout';
import { AdminSkeleton, SkeletonBlock } from '@/components/admin/AdminSkeleton';

export default function CheckoutPage() {
  const { restaurantId } = useParams<{ restaurantId: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const { cart, getCartTotal, clearCart, ready } = useCart();
  const [pending, setPending] = useState<'CASH' | 'PAYHERE' | null>(null);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const query = tableSearch(params);
  const table = Number(params.get('table'));
  const validTable = Number.isInteger(table) && table > 0;

  async function checkout(method: 'CASH' | 'PAYHERE') {
    if (inFlight.current || !validTable || !cart.length) return;
    inFlight.current = true;
    setPending(method);
    setError('');
    try {
      const payload = JSON.stringify({
        restaurantId, table, qr: params.get('t'), method, expectedAmount: getCartTotal().toFixed(2),
        items: cart.map(({ id, quantity }) => ({ id, quantity })).sort((a, b) => a.id.localeCompare(b.id)),
      });
      const storageKey = 'qmenu-pending-checkout';
      const previous = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
      const token = previous?.payload === payload ? previous.token : crypto.randomUUID();
      sessionStorage.setItem(storageKey, JSON.stringify({ payload, token }));
      const response = await fetch('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-checkout-token': token }, body: payload,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not place the order.');
      const order = data as CustomerOrder;
      sessionStorage.setItem(`qmenu-order:${order.id}`, token);
      sessionStorage.removeItem(storageKey);
      clearCart();
      router.replace(method === 'CASH'
        ? `/${restaurantId}/order/${order.id}`
        : `/${restaurantId}/payment/card?order=${encodeURIComponent(order.id)}`);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not place the order.');
      setPending(null);
      inFlight.current = false;
    }
  }

  return (
    <main className="min-h-full space-y-5 px-4 py-5">
      <header className="flex items-center gap-3">
        <Link href={`/${restaurantId}/cart${query}`} aria-label="Back to cart" className="glass-btn-icon rounded-full p-2"><ArrowLeft size={20} /></Link>
        <h1 className="text-xl font-bold">Checkout</h1>
      </header>
      {!validTable && <p role="alert" className="text-amber-300">Scan your table QR code to place an order.</p>}
      {validTable && <p className="text-[#eec777]">Table {table}</p>}
      {!ready ? <AdminSkeleton view="menu" /> : (
        <section className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-4">
          {cart.length ? (
            <ul className="space-y-3">
              {cart.map(item => (
                <li key={item.id} className="flex justify-between gap-3 text-sm">
                  <span>{item.quantity} × {item.title}</span>
                  <span className="shrink-0">Rs. {(item.price * item.quantity).toFixed(2)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-gray-400">Your cart is empty.</p>}
          <p className="flex justify-between border-t border-white/10 pt-4 font-semibold"><span>Total</span><span className="text-[#eec777]">Rs. {getCartTotal().toFixed(2)}</span></p>
        </section>
      )}
      {error && <p role="alert" className="text-red-300">{error}</p>}
      <div className="grid gap-3">
        {([{ method: 'CASH', label: 'Pay at Table', Icon: Utensils }, { method: 'PAYHERE', label: 'Pay by Card', Icon: CreditCard }] as const).map(({ method, label, Icon }) => (
          <button key={method} type="button" disabled={!ready || !validTable || !cart.length || pending !== null}
            aria-busy={pending === method} onClick={() => void checkout(method)}
            className="glass-btn-secondary flex min-h-12 items-center gap-3 rounded-2xl px-4 py-3 text-left font-semibold disabled:opacity-60">
            <Icon size={20} aria-hidden="true" />
            {pending === method ? <><span className="sr-only" role="status">Saving order</span><SkeletonBlock className="h-5 w-24" /></> : label}
          </button>
        ))}
      </div>
    </main>
  );
}
