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
<<<<<<< HEAD
  const params = useParams();
  const searchParams = useSearchParams();
  const { cart, getCartTotal, clearCart } = useCart();
  const sharedAI = useAIAssistant();
  
  // Payment States
  const [paymentState, setPaymentState] = useState<PaymentState>('idle');
  const [errorMessage, setErrorMessage] = useState("");
  const [referenceId, setReferenceId] = useState<string | null>(null);
  const [payhereLoaded, setPayhereLoaded] = useState(false);

  useEffect(() => {
    sharedAI?.setPaymentState(paymentState);
  }, [paymentState, sharedAI]);

  useEffect(() => {
    sharedAI?.setPaymentError(errorMessage);
  }, [errorMessage, sharedAI]);

  const [name, setName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [cardBrand, setCardBrand] = useState("unknown");

  // Calculate identical to Checkout
  const subtotal = getCartTotal() + 1750.00;
  const tipPercent = Number(searchParams.get('tip')) || 7;
  const tipAmount = subtotal * (tipPercent / 100);
  const promotion = 500.00;
  const taxes = subtotal * 0.1;
  const totalBill = subtotal + tipAmount - promotion + taxes;

  const orderDetails = {
    orderId: "ORD-7548214",
    subtotal: subtotal,
    tip: tipAmount,
    tax: taxes,
    promotion: promotion,
    total: totalBill
  };

  // Deterministic order ID — safe for SSR hydration (no server/client mismatch)
  const stableOrderId = orderDetails.orderId;

  const handleSuccess = (paymentOrderId: string) => {
    setReferenceId(paymentOrderId);
    setPaymentState('success');
    // Archive ordered items into AI session memory before clearing cart
    sharedAI?.recordOrderedItems(cart);
    clearCart();
  };

  const cancelPayment = () => {
    setPaymentState('cancelled');
  };

  const retryPayment = () => {
    setPaymentState('idle');
    setErrorMessage("");
  };

  // Setup PayHere callbacks
  useEffect(() => {
    if (typeof window !== 'undefined' && window.payhere) {
      window.payhere.onCompleted = function onCompleted(orderId: string) {
        console.log("[PayHere] Payment completed. OrderID:", orderId);
        handleSuccess(orderId);
      };

      window.payhere.onDismissed = function onDismissed() {
        console.log("[PayHere] Payment dismissed by customer.");
        setPaymentState('cancelled');
      };

      window.payhere.onError = function onError(error: string) {
        console.error("[PayHere] Payment error:", error);
        setErrorMessage("Payment could not be processed. Please try again.");
        setPaymentState('failure');
      };
    }
  }, [payhereLoaded]);

  // Card formatting helpers
  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/\D/g, "");
    if (val.startsWith("4")) setCardBrand("visa");
    else if (val.startsWith("5")) setCardBrand("mastercard");
    else if (val.startsWith("3")) setCardBrand("amex");
    else setCardBrand("unknown");
    
    let formatted = val.match(/.{1,4}/g)?.join(" ") || "";
    if (formatted.length > 19) formatted = formatted.substring(0, 19);
    setCardNumber(formatted);
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/\D/g, "");
    if (val.length >= 2) {
      val = val.substring(0, 2) + "/" + val.substring(2, 4);
    }
    setExpiry(val);
  };

  const handleCvcChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/\D/g, "");
    if (val.length > 4) val = val.substring(0, 4);
    setCvc(val);
  };

  const handlePayHereCheckout = async () => {
    if (!name.trim() || !cardNumber.trim() || !expiry.trim() || !cvc.trim()) {
      setErrorMessage("Please fill in all card details.");
      return;
    }

    if (typeof window === 'undefined' || !window.payhere) {
      setErrorMessage("Payment service is still loading. Please wait a moment.");
      return;
    }

    const merchantId = process.env.NEXT_PUBLIC_PAYHERE_MERCHANT_ID;

    if (!merchantId) {
      console.error("[PayHere] NEXT_PUBLIC_PAYHERE_MERCHANT_ID is not configured.");
      setErrorMessage("Payment service configuration is missing. Please contact support.");
      setPaymentState('failure');
      return;
    }

    setPaymentState('processing');
    setErrorMessage("");
=======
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
>>>>>>> 95ed37b430f892f530c96c1080d7a44082678964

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
