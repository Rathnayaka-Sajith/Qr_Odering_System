'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle, ArrowLeft, Ban, CheckCircle2, Clock, CreditCard, Loader2, Lock, ShieldCheck, Utensils,
} from 'lucide-react';
import { AdminSkeleton } from '@/components/admin/AdminSkeleton';
import { loadCustomerOrder, type CustomerOrder } from '@/lib/customer-checkout';
import { getOrCreateGuestIdentity } from '@/lib/guest-identity';
import {
  PaymentRequestError, loadPaymentStatus, payAtTableInstead, redirectToPayHere, rememberBillingDetails,
  savedBillingDetails, startCardPayment, type BillingDetails, type PaymentStatus,
} from './payment-client';

const FIELDS: { name: keyof BillingDetails; label: string; type: string; autoComplete: string; half?: boolean }[] = [
  { name: 'name', label: 'Name', type: 'text', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'phone', label: 'Mobile number', type: 'tel', autoComplete: 'tel' },
];

const EMPTY: BillingDetails = { name: '', email: '', phone: '' };

export default function CardPaymentPage() {
  const { restaurantId } = useParams<{ restaurantId: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const orderId = params.get('order') || '';
  const trackingUrl = `/${restaurantId}/order/${encodeURIComponent(orderId)}`;

  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [status, setStatus] = useState<PaymentStatus | null>(null);
  // Start from what this phone saved last time; otherwise use the name given at checkout.
  // Read once, on first render. The form only renders after the order has loaded in the
  // browser, so the server render never shows these values.
  const [details, setDetails] = useState<BillingDetails>(() => {
    const saved = savedBillingDetails();
    const guestName = getOrCreateGuestIdentity().guestName;
    return {
      ...EMPTY, ...saved,
      name: saved.name || (guestName && guestName !== 'Guest' ? guestName : ''),
    };
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [stage, setStage] = useState<'idle' | 'starting' | 'redirecting' | 'switching'>('idle');
  const busy = useRef(false);

  useEffect(() => {
    if (!orderId) return;
    const controller = new AbortController();
    Promise.all([loadCustomerOrder(orderId, controller.signal), loadPaymentStatus(orderId, null, controller.signal)])
      .then(([loadedOrder, loadedStatus]) => {
        if (loadedOrder.restaurantId !== restaurantId || loadedStatus.restaurantId !== restaurantId) {
          throw new Error('Order not found.');
        }
        if (controller.signal.aborted) return;
        setOrder(loadedOrder);
        setStatus(loadedStatus);
      })
      .catch(err => {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Could not load the order.');
      });
    return () => controller.abort();
  }, [orderId, restaurantId]);

  // When the customer returns with the browser's Back button, reset the
  // "Taking you to PayHere" state that the page was left in.
  useEffect(() => {
    const reset = (event: PageTransitionEvent) => {
      if (event.persisted) { busy.current = false; setStage('idle'); }
    };
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);

  async function pay(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || !status?.canPay) return;
    busy.current = true;
    setStage('starting');
    setError('');
    setFieldErrors({});
    try {
      const trimmed = Object.fromEntries(Object.entries(details).map(([k, v]) => [k, v.trim()])) as BillingDetails;
      const payment = await startCardPayment(orderId, restaurantId, trimmed);
      rememberBillingDetails(trimmed);
      setStage('redirecting');
      redirectToPayHere(payment.action, payment.fields);
    } catch (err) {
      if (err instanceof PaymentRequestError) {
        setFieldErrors(err.fieldErrors);
        if (err.status === 409) loadPaymentStatus(orderId).then(setStatus).catch(() => {});
      }
      setError(err instanceof Error ? err.message : 'Could not start payment.');
      setStage('idle');
      busy.current = false;
    }
  }

  async function switchToTable() {
    if (busy.current) return;
    busy.current = true;
    setStage('switching');
    setError('');
    try {
      await payAtTableInstead(orderId, restaurantId);
      router.replace(trackingUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change the payment method.');
      setStage('idle');
      busy.current = false;
      loadPaymentStatus(orderId).then(setStatus).catch(() => {});
    }
  }

  const view = status?.view;
  const showForm = status?.canPay && view !== 'PAID';

  return (
    <div className="min-h-full bg-[#111111] pb-10 font-sans text-white flex flex-col">
      <div className="px-4 py-4 flex items-center justify-between bg-[#1e1e1e]/80 backdrop-blur-xl border-b border-white/10 sticky top-0 z-20">
        <div className="flex items-center">
          <Link href={orderId ? trackingUrl : `/${restaurantId}/menu`} aria-label="Back to order"
            className="glass-btn-icon w-9 h-9 rounded-full flex items-center justify-center mr-3">
            <ArrowLeft className="w-5 h-5 text-gray-300" />
          </Link>
          <span className="font-bold text-lg">Pay by Card</span>
        </div>
        {status?.testMode && (
          <span className="text-[11px] font-semibold text-amber-300 bg-amber-400/10 border border-amber-400/30 px-2.5 py-1 rounded-full">
            Test mode
          </span>
        )}
      </div>

      <main className="flex-1 space-y-5 px-4 py-5">
        {!orderId && (
          <p role="alert" className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
            Place an order from checkout to open card payment.
          </p>
        )}
        {orderId && !status && !error && <AdminSkeleton view="orders" />}
        {error && (
          <div role="alert" className="flex gap-3 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
            <AlertTriangle className="w-5 h-5 shrink-0 text-red-300" />
            <span>{error}</span>
          </div>
        )}

        {status && order && (
          <>
            <StatusBanner status={status} trackingUrl={trackingUrl} />

            <section className="rounded-2xl border border-white/10 bg-[#1a1a1a] p-5 shadow-xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-white">{status.restaurantName}</p>
                  <p className="text-xs text-gray-400 mt-0.5">Table {status.table} · Order #{order.id.slice(-8)}</p>
                </div>
                <CreditCard className="w-6 h-6 text-[#eec777]" />
              </div>
              <ul className="divide-y divide-white/10 text-sm">
                {order.items.map(item => (
                  <li key={item.id} className="flex justify-between gap-3 py-2">
                    <span className="text-gray-200">{item.quantity} × {item.name}</span>
                    <span className="shrink-0 text-gray-300">Rs. {item.subtotal}</span>
                  </li>
                ))}
              </ul>
              {order.bill && (
                <div className="border-t border-white/10 pt-3 space-y-1.5 text-sm">
                  <Row label="Subtotal" value={`Rs. ${order.bill.subtotal}`} />
                  {Number(order.bill.discountAmount) > 0 && <Row label="Promotion" value={`-Rs. ${order.bill.discountAmount}`} accent="text-emerald-400" />}
                  {Number(order.bill.tipAmount) > 0 && <Row label={`Tip (${order.bill.tipPercent}%)`} value={`Rs. ${order.bill.tipAmount}`} />}
                  {Number(order.bill.taxAmount) > 0 && <Row label="Taxes" value={`Rs. ${order.bill.taxAmount}`} />}
                  <p className="flex justify-between pt-2 border-t border-white/10 text-base font-bold">
                    <span>Amount to pay</span>
                    <span className="text-[#eec777]">Rs. {status.amount}</span>
                  </p>
                </div>
              )}
            </section>

            {showForm && (
              <form onSubmit={pay} noValidate className="rounded-2xl border border-white/10 bg-[#1a1a1a] p-5 shadow-xl space-y-4">
                <div>
                  <h2 className="font-semibold text-white">Billing details</h2>
                  <p className="text-xs text-gray-400 mt-1">PayHere needs these to process your card. They are saved only on this phone, for your next order.</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {FIELDS.map(field => (
                    <label key={field.name} className={`block text-sm ${field.half ? 'col-span-1' : 'col-span-2'}`}>
                      <span className="text-gray-300">{field.label}</span>
                      <input
                        name={field.name} type={field.type} autoComplete={field.autoComplete} required maxLength={100}
                        value={details[field.name]} disabled={stage !== 'idle'}
                        aria-invalid={Boolean(fieldErrors[field.name])}
                        aria-describedby={fieldErrors[field.name] ? `${field.name}-error` : undefined}
                        onChange={e => setDetails(d => ({ ...d, [field.name]: e.target.value }))}
                        className={`mt-1 block w-full rounded-xl border bg-white/5 px-3 py-2.5 text-base text-white outline-none focus:border-[#eec777] focus:ring-1 focus:ring-[#eec777] disabled:opacity-60 ${fieldErrors[field.name] ? 'border-red-400/70' : 'border-white/10'}`}
                      />
                      {fieldErrors[field.name] && (
                        <span id={`${field.name}-error`} className="mt-1 block text-xs text-red-300">{fieldErrors[field.name]}</span>
                      )}
                    </label>
                  ))}
                </div>

                <div className="flex gap-3 rounded-xl border border-[#eec777]/20 bg-[#eec777]/5 p-3 text-xs text-gray-300">
                  <ShieldCheck className="w-5 h-5 shrink-0 text-[#eec777]" />
                  <p>
                    You will enter your card on PayHere&apos;s secure page. Q MENU never sees or stores your card number,
                    expiry date or CVV. Your order is confirmed only after PayHere confirms the payment to us.
                  </p>
                </div>

                <button type="submit" disabled={stage !== 'idle'} aria-busy={stage !== 'idle'}
                  className="glass-btn-primary flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-4 py-3 font-semibold disabled:opacity-70">
                  {stage === 'idle' && <><Lock className="w-4 h-4" /> Pay Rs. {status.amount} with PayHere</>}
                  {stage === 'starting' && <><Loader2 className="w-4 h-4 animate-spin" /> Preparing secure payment…</>}
                  {stage === 'redirecting' && <><Loader2 className="w-4 h-4 animate-spin" /> Taking you to PayHere…</>}
                  {stage === 'switching' && <><Loader2 className="w-4 h-4 animate-spin" /> Please wait…</>}
                </button>
              </form>
            )}

            {status.canPayAtTable && (
              <section className="rounded-2xl border border-white/10 bg-[#1a1a1a] p-5 text-center space-y-3">
                <p className="text-sm text-gray-300">Prefer not to pay by card? You can pay your server at the table instead.</p>
                <button type="button" onClick={() => void switchToTable()} disabled={stage !== 'idle'}
                  className="glass-btn-secondary inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-60">
                  {stage === 'switching' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Utensils className="w-4 h-4 text-[#eec777]" />}
                  Pay at table instead
                </button>
              </section>
            )}

            <div className="flex justify-center">
              <Link href={trackingUrl} className="text-sm font-medium text-[#eec777] underline">View order status</Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function Row({ label, value, accent = 'text-gray-300' }: { label: string; value: string; accent?: string }) {
  return (
    <p className="flex justify-between text-gray-400">
      <span>{label}</span>
      <span className={accent}>{value}</span>
    </p>
  );
}

function StatusBanner({ status, trackingUrl }: { status: PaymentStatus; trackingUrl: string }) {
  const box = 'flex gap-3 rounded-2xl border p-4 text-sm';
  switch (status.view) {
    case 'PAID':
      return (
        <div role="status" className={`${box} border-emerald-500/40 bg-emerald-500/10 text-emerald-100`}>
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-300" />
          <span>PayHere has confirmed this payment. <Link href={trackingUrl} className="underline">Track your order</Link>.</span>
        </div>
      );
    case 'FAILED':
      return (
        <div role="alert" className={`${box} border-red-500/40 bg-red-500/10 text-red-100`}>
          <AlertTriangle className="w-5 h-5 shrink-0 text-red-300" />
          <span>Your last card payment did not go through{status.message ? ` (${status.message})` : ''}. No money was taken for it. You can try again{status.canPayAtTable ? ' or pay at the table' : ''}.</span>
        </div>
      );
    case 'CANCELLED':
      return (
        <div role="status" className={`${box} border-white/15 bg-white/5 text-gray-200`}>
          <Ban className="w-5 h-5 shrink-0 text-gray-300" />
          <span>Your last card payment was cancelled. You can try again{status.canPayAtTable ? ' or pay at the table' : ''}.</span>
        </div>
      );
    case 'PROCESSING':
      return status.canPay ? (
        <div role="status" className={`${box} border-[#eec777]/30 bg-[#eec777]/5 text-gray-200`}>
          <Clock className="w-5 h-5 shrink-0 text-[#eec777]" />
          <span>You started a payment that PayHere has not confirmed. If you already paid, <Link href={trackingUrl} className="underline">check the order status</Link> before paying again.</span>
        </div>
      ) : (
        <div role="status" className={`${box} border-[#eec777]/30 bg-[#eec777]/5 text-gray-200`}>
          <Loader2 className="w-5 h-5 shrink-0 animate-spin text-[#eec777]" />
          <span>PayHere is still processing a payment for this order. <Link href={trackingUrl} className="underline">Check the order status</Link> in a moment.</span>
        </div>
      );
    case 'PAY_AT_TABLE':
      return (
        <div role="status" className={`${box} border-white/15 bg-white/5 text-gray-200`}>
          <Utensils className="w-5 h-5 shrink-0 text-[#eec777]" />
          <span>This order will be paid at the table. <Link href={trackingUrl} className="underline">Track your order</Link>.</span>
        </div>
      );
    case 'REFUNDED':
      return (
        <div role="status" className={`${box} border-white/15 bg-white/5 text-gray-200`}>
          <Ban className="w-5 h-5 shrink-0 text-gray-300" />
          <span>This payment was refunded. Please speak to the restaurant staff.</span>
        </div>
      );
    default:
      return null;
  }
}
