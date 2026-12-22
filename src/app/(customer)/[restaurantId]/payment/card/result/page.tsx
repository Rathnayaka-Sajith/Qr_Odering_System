'use client';

// PayHere sends the customer here after checkout (return_url) or when they
// press cancel (cancel_url, with cancelled=1). Arriving here proves nothing:
// this page only shows what our database says, which changes only when
// PayHere's signed notification has been verified on the server.
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle, Ban, CheckCircle2, Clock, Loader2, RefreshCw, Utensils } from 'lucide-react';
import {
  loadPaymentStatus, payAtTableInstead, recordCancelledPayment, type PaymentStatus,
} from '../payment-client';

const POLL_MS = 3000;
const POLL_LIMIT_MS = 2 * 60_000;

export default function CardPaymentResultPage() {
  const { restaurantId } = useParams<{ restaurantId: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const orderId = params.get('order') || '';
  const reference = params.get('ref');
  const cancelled = params.get('cancelled') === '1';
  const trackingUrl = `/${restaurantId}/order/${encodeURIComponent(orderId)}`;
  const payUrl = `/${restaurantId}/payment/card?order=${encodeURIComponent(orderId)}`;

  const [status, setStatus] = useState<PaymentStatus | null>(null);
  const [error, setError] = useState('');
  const [timedOut, setTimedOut] = useState(false);
  const [switching, setSwitching] = useState(false);
  const pollGeneration = useRef(0);

  const poll = useCallback(() => {
    const generation = ++pollGeneration.current;
    const startedAt = Date.now();
    setTimedOut(false);
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const next = await loadPaymentStatus(orderId, reference);
        if (generation !== pollGeneration.current) return;
        if (next.restaurantId !== restaurantId) throw new Error('Order not found.');
        setStatus(next);
        setError('');
        if (next.view === 'PROCESSING' || next.view === 'NOT_STARTED') {
          if (Date.now() - startedAt < POLL_LIMIT_MS) timer = setTimeout(tick, POLL_MS);
          else setTimedOut(true);
        }
      } catch (err) {
        if (generation === pollGeneration.current) setError(err instanceof Error ? err.message : 'Could not check the payment.');
      }
    };
    void tick();
    return () => { clearTimeout(timer); pollGeneration.current++; };
  }, [orderId, reference, restaurantId]);

  useEffect(() => {
    if (!orderId) return;
    let stop: (() => void) | undefined;
    let active = true;
    const begin = async () => {
      if (cancelled && reference) await recordCancelledPayment(orderId, reference).catch(() => {});
      if (active) stop = poll();
    };
    void begin();
    return () => { active = false; stop?.(); };
  }, [orderId, reference, cancelled, poll]);

  async function switchToTable() {
    if (switching) return;
    setSwitching(true);
    try {
      await payAtTableInstead(orderId, restaurantId);
      router.replace(trackingUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change the payment method.');
      setSwitching(false);
    }
  }

  const view = status?.view;

  return (
    <div className="min-h-full bg-[#111111] font-sans text-white flex flex-col items-center justify-center p-6 text-center">
      <div className="bg-[#1e1e1e]/80 backdrop-blur-2xl border border-white/10 p-7 rounded-3xl shadow-2xl w-full max-w-sm flex flex-col items-center">
        {!orderId && <Message icon="alert" title="Payment not found" body="Open your order from the tab where you placed it." />}

        {orderId && !status && !error && (
          <Message icon="spin" title={cancelled ? 'Updating your payment…' : 'Confirming your payment…'}
            body="Please keep this page open." />
        )}

        {error && !status && <Message icon="alert" title="We could not check this payment" body={error} />}

        {view === 'PAID' && (
          <Message icon="ok" title="Payment successful"
            body={`PayHere confirmed your payment of Rs. ${status!.amount}. ${status!.restaurantName} has received your order.`} />
        )}
        {(view === 'PROCESSING' || view === 'NOT_STARTED') && (
          timedOut
            ? <Message icon="clock" title="Still confirming your payment"
                body="PayHere has not confirmed the result yet. Do not pay again. Your order page will update as soon as it does." />
            : <Message icon="spin" title="Confirming your payment…"
                body="We are waiting for PayHere to confirm the result. This usually takes a few seconds." />
        )}
        {view === 'FAILED' && (
          <Message icon="alert" title="Payment failed"
            body={`Your card payment did not go through${status!.message ? ` (${status!.message})` : ''}. No money was taken for it.`} />
        )}
        {view === 'CANCELLED' && (
          <Message icon="cancel" title="Payment cancelled" body="You cancelled the card payment, so nothing was charged." />
        )}
        {view === 'PAY_AT_TABLE' && (
          <Message icon="table" title="Pay at the table" body="This order will be paid at the table." />
        )}
        {view === 'REFUNDED' && (
          <Message icon="cancel" title="Payment refunded" body="This payment was refunded. Please speak to the restaurant staff." />
        )}

        {error && status && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}

        <div className="mt-7 flex w-full flex-col gap-3">
          {status?.canPay && (view === 'FAILED' || view === 'CANCELLED') && (
            <Link href={payUrl} className="glass-btn-primary w-full font-bold py-3 rounded-full">Try card payment again</Link>
          )}
          {status?.canPayAtTable && (
            <button type="button" onClick={() => void switchToTable()} disabled={switching}
              className="glass-btn-secondary w-full py-3 rounded-full font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60">
              {switching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Utensils className="w-4 h-4 text-[#eec777]" />}
              Pay at table instead
            </button>
          )}
          {timedOut && (
            <button type="button" onClick={() => poll()}
              className="glass-btn-secondary w-full py-3 rounded-full font-semibold inline-flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4" /> Check again
            </button>
          )}
          {orderId && (
            <Link href={trackingUrl}
              className={`${view === 'PAID' ? 'glass-btn-primary font-bold' : 'glass-btn-secondary font-semibold'} w-full py-3 rounded-full`}>
              View order status
            </Link>
          )}
        </div>
        {status?.testMode && <p className="mt-5 text-[11px] text-amber-300/80">PayHere Sandbox test mode. No real money is charged.</p>}
      </div>
    </div>
  );
}

const ICONS = {
  ok: { Icon: CheckCircle2, ring: 'bg-emerald-500/15 border-emerald-400/30', color: 'text-emerald-300' },
  alert: { Icon: AlertTriangle, ring: 'bg-red-500/15 border-red-400/30', color: 'text-red-300' },
  cancel: { Icon: Ban, ring: 'bg-white/5 border-white/15', color: 'text-gray-300' },
  clock: { Icon: Clock, ring: 'bg-[#eec777]/15 border-[#eec777]/30', color: 'text-[#eec777]' },
  spin: { Icon: Loader2, ring: 'bg-[#eec777]/15 border-[#eec777]/30', color: 'text-[#eec777] animate-spin' },
  table: { Icon: Utensils, ring: 'bg-[#eec777]/15 border-[#eec777]/30', color: 'text-[#eec777]' },
} as const;

function Message({ icon, title, body }: { icon: keyof typeof ICONS; title: string; body: string }) {
  const { Icon, ring, color } = ICONS[icon];
  return (
    <div role={icon === 'alert' ? 'alert' : 'status'} className="flex flex-col items-center">
      <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-5 border ${ring}`}>
        <Icon className={`w-10 h-10 ${color}`} />
      </div>
      <h1 className="text-2xl font-bold text-white mb-2">{title}</h1>
      <p className="text-gray-400 text-sm leading-relaxed">{body}</p>
    </div>
  );
}
