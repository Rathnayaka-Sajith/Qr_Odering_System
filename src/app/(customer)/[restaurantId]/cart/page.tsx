'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import { useCart } from '../../CartContext';
import { tableSearch } from '@/lib/customer-checkout';
import { AdminSkeleton } from '@/components/admin/AdminSkeleton';

export default function CartPage() {
  const { restaurantId } = useParams<{ restaurantId: string }>();
  const params = useSearchParams();
  const query = tableSearch(params);
  const { cart, updateQuantity, getCartTotal, ready } = useCart();
  return (
    <main className="min-h-full space-y-5 px-4 py-5">
      <header className="flex items-center gap-3">
        <Link href={`/${restaurantId}/menu${query}`} aria-label="Back to menu" className="glass-btn-icon rounded-full p-2"><ArrowLeft size={20} /></Link>
        <h1 className="text-xl font-bold">Your Cart</h1>
      </header>
      {params.get('table') && <p className="text-[#eec777]">Table {params.get('table')}</p>}
      {!ready ? <AdminSkeleton view="menu" /> : (
        <>
          {cart.length ? (
            <ul className="divide-y divide-white/10">
              {cart.map(item => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-4">
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="text-sm text-gray-400">Rs. {item.price.toFixed(2)} each</p>
                  </div>
                  <div className="flex items-center gap-2 rounded-full border border-white/10 px-2 py-1">
                    <button type="button" aria-label={`Remove one ${item.title}`} onClick={() => updateQuantity(item.id, -1)} className="p-1"><Minus size={18} /></button>
                    <span>{item.quantity}</span>
                    <button type="button" disabled={item.quantity >= 50} aria-label={`Add one ${item.title}`} onClick={() => updateQuantity(item.id, 1)} className="p-1 disabled:opacity-50"><Plus size={18} /></button>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="text-gray-400">Your cart is empty.</p>}
          {cart.length > 0 && (
            <div className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="flex justify-between font-semibold"><span>Subtotal</span><span className="text-[#eec777]">Rs. {getCartTotal().toFixed(2)}</span></p>
              {params.get('table') ? (
                <Link href={`/${restaurantId}/checkout${query}`} className="glass-btn-primary block rounded-full py-3 text-center font-semibold">Checkout</Link>
              ) : <p className="text-sm text-gray-400">Scan your table QR code to check out.</p>}
            </div>
          )}
        </>
      )}
    </main>
  );
}
