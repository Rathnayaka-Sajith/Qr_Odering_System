"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { 
  ArrowLeft, 
  Lock, 
  ShieldCheck, 
  Loader2, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  CreditCard
} from "lucide-react";
import { useCart } from "../../../CartContext";

// Stripe Imports
import { loadStripe } from '@stripe/stripe-js';
import { 
  Elements, 
  CardNumberElement, 
  CardExpiryElement, 
  CardCvcElement, 
  useStripe, 
  useElements 
} from '@stripe/react-stripe-js';

// Environment variable for the Stripe Publishable Key
// If missing, we use a placeholder to gracefully render the Sandbox boundary
const STRIPE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "pk_test_placeholder";
const stripePromise = loadStripe(STRIPE_KEY);

type PaymentState = 'idle' | 'processing' | 'success' | 'failure' | 'cancelled';

// Custom dark mode styling for the Stripe Elements iframe
const CARD_ELEMENT_OPTIONS = {
  style: {
    base: {
      color: '#ffffff',
      fontFamily: '"Inter", sans-serif',
      fontSmoothing: 'antialiased',
      fontSize: '15px',
      '::placeholder': {
        color: '#4b5563', // text-gray-600
      },
      iconColor: '#eec777' // Gold accent
    },
    invalid: {
      color: '#f87171', // text-red-400
      iconColor: '#f87171',
    },
  },
};

const VisaIcon = () => (
  <svg viewBox="0 0 32 20" className="w-8 h-5 rounded" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="32" height="20" rx="4" fill="#1434CB"/>
    <path d="M14.606 14.286L15.539 8.354h2.24l-.933 5.932h-2.24zm8.683-5.8c-.352-.164-.904-.306-1.572-.306-1.745 0-2.973.94-2.986 2.29-.013.998.895 1.554 1.577 1.895.703.35 1.157.653 1.157 1.055 0 .618-.737.904-1.42.904-.79 0-1.222-.121-1.882-.416l-.265-.124-.316 1.979c.473.22.1.371 1.979.371 1.854 0 3.056-.917 3.071-2.339.014-7.86-.968-1.221-2.617-1.956-.554-.251-.894-.424-.894-.682 0-.244.275-.506 1.258-.506.671-.013 1.157.143 1.525.293l.184.086.257-1.611zM11.758 14.286h-2.186l-1.39-4.814c-.112-.473-.42-.656-.814-.775l-1.556-.473.023-.195h3.336c.414 0 .802.261.916.79l1.104 3.737 1.884-4.527h2.368l-3.685 6.257zm14.37-6.079h-1.71c-.506 0-.895.143-1.127.671l-3.181 7.42h2.35l.473-1.3h2.868l.275 1.3h2.064l-1.942-8.09zm-2.52 4.604c.143-.391.763-2.074.763-2.074l.407-1.127.237 1.127.447 2.074h-1.854z" fill="#fff"/>
  </svg>
);

const MastercardIcon = () => (
  <svg viewBox="0 0 32 20" className="w-8 h-5 rounded" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="32" height="20" rx="4" fill="#252525"/>
    <circle cx="12" cy="10" r="5" fill="#EB001B"/>
    <circle cx="20" cy="10" r="5" fill="#F79E1B"/>
    <path fillRule="evenodd" clipRule="evenodd" d="M16 14.16a5.006 5.006 0 0 1-2-4.16 5.006 5.006 0 0 1 2-4.16 5.006 5.006 0 0 1 2 4.16 5.006 5.006 0 0 1-2 4.16z" fill="#FF5F00"/>
  </svg>
);

// ----------------------------------------------------------------------
// 1. Stripe Checkout Form Component
// ----------------------------------------------------------------------
function StripeCheckoutForm({ orderDetails, paymentState, setPaymentState, setErrorMessage, onSuccess }: any) {
  const stripe = useStripe();
  const elements = useElements();
  const [name, setName] = useState("");
  const [cardBrand, setCardBrand] = useState("unknown");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      // Stripe.js has not loaded yet
      return;
    }

    if (!name.trim()) {
      setErrorMessage("Please enter the cardholder name.");
      setPaymentState('failure');
      return;
    }

    setErrorMessage("");
    setPaymentState('processing');

    const cardNumberElement = elements.getElement(CardNumberElement);
    if (!cardNumberElement) return;

    // STEP 1: Frontend Sandbox Tokenization
    // Securely sends card details to Stripe directly. No raw data touches our code.
    const { error, paymentMethod } = await stripe.createPaymentMethod({
      type: 'card',
      card: cardNumberElement,
      billing_details: {
        name: name,
      },
    });

    if (error) {
      let safeErrorMessage = error.message || "Your card was declined by the sandbox.";
      if (safeErrorMessage.includes("API Key") || safeErrorMessage.includes("pk_test_")) {
        safeErrorMessage = "Payment service configuration is invalid. Please try again later.";
      }
      setErrorMessage(safeErrorMessage);
      setPaymentState('failure');
      return;
    }

    // STEP 2: BACKEND INTEGRATION BOUNDARY
    // We now have a secure `paymentMethod.id` token.
    // In a real app, we send this to `/api/payment/confirm` to create a PaymentIntent.
    try {
      // Simulate backend latency
      await new Promise(r => setTimeout(r, 1500));
      
      // Simulate backend success response using the actual token ID
      const mockBackendResponse = {
        success: true,
        referenceId: paymentMethod.id
      };

      onSuccess(mockBackendResponse.referenceId);

    } catch (err: any) {
      setErrorMessage("Backend processing failed. Please try again.");
      setPaymentState('failure');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-2">Card Information</label>
        <div className="bg-[#1a1a1a] border border-[#333] rounded-xl overflow-hidden focus-within:border-[#eec777]/50 transition-colors">
          
          <div className="relative border-b border-[#333] p-4">
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-gray-500 absolute left-4" />
              <div className="w-full pl-8 pr-12">
                <CardNumberElement 
                  options={{...CARD_ELEMENT_OPTIONS, showIcon: false}} 
                  onChange={(e) => setCardBrand(e.brand)}
                />
              </div>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {cardBrand === 'visa' && <VisaIcon />}
                {cardBrand === 'mastercard' && <MastercardIcon />}
                {cardBrand !== 'visa' && cardBrand !== 'mastercard' && cardBrand !== 'unknown' && (
                  <span className="text-[10px] font-bold text-gray-300 bg-[#333] px-2 py-0.5 rounded uppercase tracking-wider">{cardBrand}</span>
                )}
                {cardBrand === 'unknown' && (
                  <>
                    <VisaIcon />
                    <MastercardIcon />
                  </>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex">
            <div className="w-1/2 border-r border-[#333] p-4 relative">
              <CardExpiryElement options={CARD_ELEMENT_OPTIONS} />
            </div>
            <div className="w-1/2 p-4 relative">
              <div className="flex items-center">
                <Lock className="absolute left-4 w-4 h-4 text-gray-500" />
                <div className="w-full pl-8">
                  <CardCvcElement options={CARD_ELEMENT_OPTIONS} />
                </div>
              </div>
            </div>
          </div>

        </div>
        <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
          <CreditCard className="w-3 h-3" />
          Processed securely by Stripe Sandbox
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-2">Cardholder Name</label>
        <div className="bg-[#1a1a1a] border border-[#333] rounded-xl focus-within:border-[#eec777]/50 transition-colors">
          <input 
            type="text" 
            placeholder="Name on card" 
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={paymentState === 'processing'}
            className="w-full bg-transparent text-white placeholder-gray-600 px-4 py-3.5 outline-none font-medium rounded-xl"
          />
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 text-xs text-gray-500 mt-6 pt-4">
        <ShieldCheck className="w-4 h-4 text-emerald-500" />
        <span>Payments are secure and encrypted.</span>
      </div>

      {/* Sticky Bottom Action */}
      <div className="fixed sm:absolute bottom-0 left-0 right-0 bg-[#1e1e1e] border-t border-[#333] px-4 py-4 shadow-[0_-4px_15px_rgba(0,0,0,0.5)] z-40">
        <button 
          type="submit"
          disabled={!stripe || paymentState === 'processing'}
          className="w-full max-w-lg mx-auto bg-[#eec777] hover:bg-[#d5b062] active:scale-95 disabled:opacity-70 disabled:active:scale-100 text-black font-bold py-3.5 rounded-full flex items-center justify-center gap-2 transition-all touch-manipulation"
        >
          {paymentState === 'processing' ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Processing Payment...
            </>
          ) : (
            <>
              <Lock className="w-4 h-4" />
              Pay Rs. {orderDetails.total.toFixed(2)}
            </>
          )}
        </button>
      </div>
    </form>
  );
}


// ----------------------------------------------------------------------
// 2. Main Page Layout
// ----------------------------------------------------------------------
export default function CardPaymentPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const { getCartTotal, clearCart } = useCart();
  
  // Payment States
  const [paymentState, setPaymentState] = useState<PaymentState>('idle');
  const [errorMessage, setErrorMessage] = useState("");
  const [referenceId, setReferenceId] = useState<string | null>(null);

  // Calculate identical to Checkout
  const subtotal = getCartTotal() + 1750.00;
  const tipPercent = Number(searchParams.get('tip')) || 7;
  const tipAmount = subtotal * (tipPercent / 100);
  const promotion = 500.00;
  const taxes = subtotal * 0.1;
  const totalBill = subtotal + tipAmount - promotion + taxes;

  const orderDetails = {
    orderId: "7548214",
    subtotal: subtotal,
    tip: tipAmount,
    tax: taxes,
    promotion: promotion,
    total: totalBill
  };

  const handleSuccess = (gatewayReferenceId: string) => {
    setReferenceId(gatewayReferenceId);
    setPaymentState('success');
    // ONLY clear cart after successful payment completion
    clearCart();
  };

  const cancelPayment = () => {
    setPaymentState('cancelled');
  };

  const retryPayment = () => {
    setPaymentState('idle');
    setErrorMessage("");
  };

  if (paymentState === 'success') {
    return (
      <div className="min-h-screen bg-[#111111] font-sans text-white flex flex-col relative pb-10">
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center mt-12">
          <div className="w-24 h-24 bg-emerald-500/20 rounded-full flex items-center justify-center mb-6">
            <CheckCircle2 className="w-14 h-14 text-emerald-500" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-3">Payment Successful</h1>
          <p className="text-gray-400 mb-8 max-w-sm">
            Thank you for your payment. Your transaction has been securely processed.
          </p>
          
          <div className="w-full max-w-sm bg-[#1a1a1a] p-5 rounded-2xl border border-[#333] mb-8 text-left">
            <div className="flex justify-between items-center mb-3 text-sm">
              <span className="text-gray-400">Reference ID</span>
              <span className="font-mono text-gray-200 text-xs">{referenceId || 'N/A'}</span>
            </div>
            <div className="flex justify-between items-center mb-3 text-sm">
              <span className="text-gray-400">Order ID</span>
              <span className="font-medium text-[#eec777]">#{orderDetails.orderId}</span>
            </div>
            <div className="flex justify-between items-center text-sm pt-3 border-t border-[#333]">
              <span className="text-gray-400">Amount Paid</span>
              <span className="font-bold text-white">Rs. {orderDetails.total.toFixed(2)}</span>
            </div>
          </div>

          <div className="w-full max-w-sm flex flex-col gap-3">
            <Link 
              href={`/${params.restaurantId}/order/${orderDetails.orderId}`}
              className="w-full bg-[#eec777] hover:bg-[#d5b062] text-black font-bold py-3.5 rounded-full transition-colors touch-manipulation flex items-center justify-center"
            >
              Track Order Status
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#111111] font-sans text-white flex flex-col relative pb-32">
      {/* Top Navigation */}
      <div className="px-4 py-4 flex items-center bg-[#1e1e1e] border-b border-[#333] sticky top-0 z-10">
        <button 
          onClick={cancelPayment} 
          className="p-3 -m-3 mr-3 active:scale-95 transition-transform"
          disabled={paymentState === 'processing'}
        >
          <ArrowLeft className="w-6 h-6 text-gray-300" />
        </button>
        <span className="font-bold text-lg">Secure Checkout</span>
      </div>

      <div className="px-4 py-6 max-w-lg mx-auto w-full flex-grow">
        
        {paymentState === 'cancelled' ? (
          <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6 text-center mt-4">
            <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-white mb-2">Payment Cancelled</h2>
            <p className="text-gray-400 text-sm mb-6">
              You have cancelled the payment process. Your order has not been placed.
            </p>
            <div className="flex gap-3 justify-center">
              <button 
                onClick={retryPayment}
                className="bg-[#1e1e1e] border border-[#333] hover:bg-[#252525] text-white px-6 py-2.5 rounded-full text-sm font-medium transition-colors"
              >
                Retry Payment
              </button>
              <Link 
                href={`/${params.restaurantId}/checkout`}
                className="bg-[#eec777] text-black px-6 py-2.5 rounded-full text-sm font-bold transition-colors"
              >
                Other Methods
              </Link>
            </div>
          </div>
        ) : paymentState === 'failure' ? (
          <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6 text-center mt-4">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-white mb-2">Payment Failed</h2>
            <p className="text-red-400 text-sm mb-6">
              {errorMessage}
            </p>
            <div className="flex flex-col gap-3">
              <button 
                onClick={retryPayment}
                className="w-full bg-[#eec777] hover:bg-[#d5b062] text-black font-bold py-3.5 rounded-full transition-colors"
              >
                Try Again
              </button>
              <Link 
                href={`/${params.restaurantId}/checkout`}
                className="w-full bg-transparent border border-[#333] hover:bg-[#1a1a1a] text-white font-medium py-3.5 rounded-full transition-colors"
              >
                Change Payment Method
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Order Summary */}
            <div className="bg-[#1a1a1a] border border-[#333] rounded-2xl p-5 mb-6">
              <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 border-b border-[#333] pb-2">Order Summary</h2>
              
              <div className="space-y-2.5 mb-4">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-300">Order ID</span>
                  <span className="font-medium">#{orderDetails.orderId}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-300">Subtotal</span>
                  <span>Rs. {orderDetails.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-300">Tip</span>
                  <span>Rs. {orderDetails.tip.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-300">Promotion</span>
                  <span className="text-emerald-400">-Rs. {orderDetails.promotion.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-300">Tax</span>
                  <span>Rs. {orderDetails.tax.toFixed(2)}</span>
                </div>
              </div>
              
              <div className="flex justify-between items-center pt-3 border-t border-[#333]">
                <span className="font-bold text-white">Total Amount</span>
                <span className="font-bold text-[#eec777] text-lg">Rs. {orderDetails.total.toFixed(2)}</span>
              </div>
            </div>

            {/* ERROR ALERT ABOVE FORM IF APPLICABLE */}
            {errorMessage && (
              <div className="flex items-start gap-2 text-red-400 text-sm bg-red-400/10 p-3 rounded-lg border border-red-400/20 mb-6">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p>{errorMessage}</p>
              </div>
            )}

            {/* STRIPE PROVIDER BOUNDARY */}
            <Elements stripe={stripePromise}>
              <StripeCheckoutForm 
                orderDetails={orderDetails} 
                paymentState={paymentState}
                setPaymentState={setPaymentState}
                setErrorMessage={setErrorMessage}
                onSuccess={handleSuccess}
              />
            </Elements>
          </>
        )}
      </div>
    </div>
  );
}
