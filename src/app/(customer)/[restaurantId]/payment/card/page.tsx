'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Script from 'next/script';
import Link from 'next/link';
import { AdminSkeleton, SkeletonBlock } from '@/components/admin/AdminSkeleton';
import { loadCustomerOrder, orderToken, type CustomerOrder } from '@/lib/customer-checkout';

declare global {
  interface Window {
    payhere?: {
      startPayment: (payment: Record<string, string | boolean>) => void;
      onCompleted: (orderId: string) => void;
      onDismissed: () => void;
      onError: (error: string) => void;
    };
  }
}

export default function CardPaymentPage() {
  const { restaurantId } = useParams<{ restaurantId: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const orderId = params.get('order') || '';
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const trackingUrl = `/${restaurantId}/order/${encodeURIComponent(orderId)}`;

  useEffect(() => {
    if (!orderId) return;
    const controller = new AbortController();
    loadCustomerOrder(orderId, controller.signal)
      .then(order => {
        if (order.restaurantId !== restaurantId || order.bill?.method !== 'PAYHERE') throw new Error('Card order not found.');
        if (!controller.signal.aborted) setOrder(order);
      })
      .catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [orderId, restaurantId]);

  async function start(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payhere = window.payhere;
    if (!payhere || working || !order) return;
    setWorking(true);
    setError('');
    const details = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const token = orderToken(orderId);
      if (!token) throw new Error('Open payment in the tab where you placed this order.');
      const response = await fetch('/api/payment/payhere-hash', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-checkout-token': token },
        body: JSON.stringify({ orderId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not start payment.');
      payhere.onCompleted = () => router.replace(trackingUrl);
      payhere.onDismissed = () => {
        setError('Payment window closed. Check the order status before trying again.');
        setWorking(false);
      };
      payhere.onError = () => { setError('PayHere could not start the payment. Check the order before trying again.'); setWorking(false); };
      payhere.startPayment({ ...details, ...data, items: 'Q-Menu order' });
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not start payment.');
      setWorking(false);
    }
  }

  return (
    <main className="min-h-full space-y-5 px-4 py-5">
      <Script src="https://www.payhere.lk/lib/payhere.js" onReady={() => setLoaded(true)}
        onError={() => setError('Could not load PayHere. Refresh to try again.')} />
      <h1 className="text-xl font-bold">Pay by Card</h1>
      {!orderId && <p role="alert" className="text-amber-300">Place an order from checkout to open card payment.</p>}
      {orderId && !order && !error && <AdminSkeleton view="orders" />}
      {error && <p role="alert" className="text-red-300">{error}</p>}
      {order && <p className="text-[#eec777]">Order total · Rs. {order.bill?.amount}</p>}
      {order?.bill && ['PENDING', 'FAILED', 'CANCELLED'].includes(order.bill.status) && (
        <form onSubmit={start} className="space-y-3">
          {[
            ['first_name', 'First name', 'text', 'given-name'], ['last_name', 'Last name', 'text', 'family-name'],
            ['email', 'Email', 'email', 'email'], ['phone', 'Phone', 'tel', 'tel'],
            ['address', 'Billing address', 'text', 'street-address'], ['city', 'City', 'text', 'address-level2'],
          ].map(([name, label, type, autoComplete]) => (
            <label key={name} className="block text-sm">
              {label}
              <input name={name} type={type} autoComplete={autoComplete} required maxLength={200}
                className="mt-1 block w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-white" />
            </label>
          ))}
          <input type="hidden" name="country" value="Sri Lanka" />
          <button type="submit" disabled={!loaded || working} aria-busy={!loaded || working}
            className="glass-btn-primary flex min-h-12 w-full justify-center rounded-full px-4 py-3 font-semibold disabled:opacity-60">
            {!loaded || working ? <><span role="status" className="sr-only">Loading PayHere</span><SkeletonBlock className="h-6 w-32" /></> : 'Continue to PayHere'}
          </button>
        </form>
      )}
      {orderId && <Link href={trackingUrl} className="inline-block text-sm font-medium text-[#eec777] underline">View order status</Link>}
    </main>
  );
}
