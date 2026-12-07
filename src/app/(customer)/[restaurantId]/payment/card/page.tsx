"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Script from "next/script";
import { useParams, useSearchParams } from "next/navigation";
import { 
  ArrowLeft, 
  Lock, 
  ShieldCheck, 
  Loader2, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  CreditCard,
  ExternalLink
} from "lucide-react";
import { useCart } from "../../../CartContext";
import { useAIAssistant } from "@/context/AIAssistantContext";

// Extend Window interface for PayHere JS SDK
declare global {
  interface Window {
    payhere: {
      startPayment: (payment: any) => void;
      onCompleted: (orderId: string) => void;
      onDismissed: () => void;
      onError: (error: string) => void;
    };
  }
}

type PaymentState = 'idle' | 'processing' | 'success' | 'failure' | 'cancelled';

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

export default function CardPaymentPage() {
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

    try {
      // Fetch secure hash from our API route
      const hashResponse = await fetch('/api/payment/payhere-hash', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: stableOrderId,
          amount: totalBill.toFixed(2),
          currency: 'LKR',
        }),
      });

      if (!hashResponse.ok) {
        const errorData = await hashResponse.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to initialize payment.');
      }

      const { hash } = await hashResponse.json();

      // Construct PayHere payment object
      const payment = {
        sandbox: true, // SANDBOX MODE ONLY
        merchant_id: merchantId,
        return_url: undefined,     // Not used with onsite checkout
        cancel_url: undefined,     // Not used with onsite checkout
        notify_url: `${window.location.origin}/api/payment/payhere-notify`, // TODO: Backend verification endpoint
        order_id: stableOrderId,
        items: "Q MENU Order",
        amount: totalBill.toFixed(2),
        currency: "LKR",
        hash: hash,
        first_name: name.split(' ')[0] || "Customer",
        last_name: name.split(' ')[1] || "Guest",
        email: "customer@qmenu.lk",
        phone: "0771234567",
        address: "Q MENU Restaurant",
        city: "Colombo",
        country: "Sri Lanka",
      };

      // Safe diagnostic log
      console.log("[PayHere] Starting sandbox payment:", {
        gateway: "PayHere",
        mode: "SANDBOX",
        merchant_id_configured: true,
        merchant_id_prefix: merchantId.substring(0, 4) + "...",
        order_id: stableOrderId,
        amount: totalBill.toFixed(2),
        currency: "LKR",
      });

      // Re-register callbacks right before payment (ensures they're set)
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

      // Launch PayHere popup
      window.payhere.startPayment(payment);

    } catch (err: any) {
      console.error("[PayHere] Checkout error:", err.message);
      let safeMessage = err.message || "Payment initialization failed. Please try again.";
      // Never expose secret keys or sensitive configuration details
      if (safeMessage.includes("secret") || safeMessage.includes("key") || safeMessage.includes("PAYHERE")) {
        safeMessage = "Payment service configuration is invalid. Please try again later.";
      }
      setErrorMessage(safeMessage);
      setPaymentState('failure');
    }
  };

  // ---- SUCCESS STATE ----
  if (paymentState === 'success') {
    return (
      <div className="min-h-screen bg-[#111111] font-sans text-white flex flex-col relative pb-10">
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center mt-12">
          <div className="w-24 h-24 bg-emerald-500/20 rounded-full flex items-center justify-center mb-6">
            <CheckCircle2 className="w-14 h-14 text-emerald-500" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-3">Payment Successful</h1>
          <p className="text-gray-400 mb-8 max-w-sm">
            Thank you for your payment. Your transaction has been securely processed via PayHere.
          </p>
          
          <div className="w-full max-w-sm bg-[#1a1a1a] p-5 rounded-2xl border border-[#333] mb-8 text-left">
            <div className="flex justify-between items-center mb-3 text-sm">
              <span className="text-gray-400">Reference ID</span>
              <span className="font-mono text-gray-200 text-xs">{referenceId || 'N/A'}</span>
            </div>
            <div className="flex justify-between items-center mb-3 text-sm">
              <span className="text-gray-400">Order ID</span>
              <span className="font-medium text-[#eec777]">#{stableOrderId}</span>
            </div>
            <div className="flex justify-between items-center text-sm pt-3 border-t border-[#333]">
              <span className="text-gray-400">Amount Paid</span>
              <span className="font-bold text-white">Rs. {orderDetails.total.toFixed(2)}</span>
            </div>
          </div>

          <div className="w-full max-w-sm flex flex-col gap-3">
            <Link 
              href={`/${params.restaurantId}/order/${stableOrderId}`}
              className="glass-btn-primary w-full font-bold py-3.5 rounded-full touch-manipulation flex items-center justify-center"
            >
              Track Order Status
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ---- MAIN LAYOUT ----
  return (
    <div className="min-h-screen bg-[#111111] font-sans text-white flex flex-col relative pb-32">
      {/* PayHere JS SDK */}
      <Script 
        src="https://www.payhere.lk/lib/payhere.js" 
        strategy="afterInteractive"
        onLoad={() => {
          console.log("[PayHere] SDK loaded successfully.");
          setPayhereLoaded(true);
        }}
        onError={() => {
          console.error("[PayHere] Failed to load SDK.");
        }}
      />

      {/* Top Navigation */}
      <div className="px-4 py-4 flex items-center bg-[#1e1e1e]/80 backdrop-blur-xl border-b border-white/10 sticky top-0 z-10">
        <button 
          onClick={cancelPayment} 
          className="glass-btn-icon w-9 h-9 rounded-full flex items-center justify-center mr-3"
          disabled={paymentState === 'processing'}
        >
          <ArrowLeft className="w-5 h-5 text-gray-300" />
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
                className="glass-btn-secondary px-6 py-2.5 rounded-full text-sm font-medium"
              >
                Retry Payment
              </button>
              <Link 
                href={`/${params.restaurantId}/checkout`}
                className="glass-btn-primary px-6 py-2.5 rounded-full text-sm font-bold"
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
                className="glass-btn-primary w-full font-bold py-3.5 rounded-full"
              >
                Try Again
              </button>
              <Link 
                href={`/${params.restaurantId}/checkout`}
                className="glass-btn-secondary w-full font-medium py-3.5 rounded-full block text-center"
              >
                Change Payment Method
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Custom Card Input Form UI */}
            <div className="space-y-5 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Card Information</label>
                <div className="bg-[#1a1a1a] border border-[#333] rounded-xl overflow-hidden focus-within:border-[#eec777]/50 transition-colors">
                  
                  <div className="relative border-b border-[#333] p-4">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-5 h-5 text-gray-500 absolute left-4" />
                      <input 
                        type="text"
                        placeholder="Card Number"
                        value={cardNumber}
                        onChange={handleCardNumberChange}
                        disabled={paymentState === 'processing'}
                        className="w-full bg-transparent text-white placeholder-gray-600 pl-8 pr-12 outline-none font-medium text-[15px]"
                      />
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
                      <input 
                        type="text"
                        placeholder="MM/YY"
                        value={expiry}
                        onChange={handleExpiryChange}
                        disabled={paymentState === 'processing'}
                        className="w-full bg-transparent text-white placeholder-gray-600 outline-none font-medium text-[15px]"
                      />
                    </div>
                    <div className="w-1/2 p-4 relative">
                      <div className="flex items-center">
                        <Lock className="absolute left-4 w-4 h-4 text-gray-500" />
                        <input 
                          type="password"
                          placeholder="CVC"
                          value={cvc}
                          onChange={handleCvcChange}
                          disabled={paymentState === 'processing'}
                          className="w-full bg-transparent text-white placeholder-gray-600 pl-8 outline-none font-medium text-[15px]"
                        />
                      </div>
                    </div>
                  </div>

                </div>
                <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                  <CreditCard className="w-3 h-3" />
                  Card securely tokenized by PayHere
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
                    className="w-full bg-transparent text-white placeholder-gray-600 px-4 py-3.5 outline-none font-medium rounded-xl text-[15px]"
                  />
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <div className="bg-[#1a1a1a] border border-[#333] rounded-2xl p-5 mb-6">
              <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 border-b border-[#333] pb-2">Order Summary</h2>
              
              <div className="space-y-2.5 mb-4">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-300">Order ID</span>
                  <span className="font-medium">#{stableOrderId}</span>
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

            {/* PayHere Notice */}
            <div className="bg-[#111]/50 rounded-xl p-3 border border-[#333]/50 mb-6">
              <div className="flex items-start gap-2">
                <ExternalLink className="w-4 h-4 text-[#eec777] shrink-0 mt-0.5" />
                <p className="text-xs text-gray-400">
                  You will be securely redirected to <span className="text-gray-300 font-medium">PayHere Sandbox</span> to complete your payment.
                </p>
              </div>
            </div>

            {/* Error Alert */}
            {errorMessage && (
              <div className="flex items-start gap-2 text-red-400 text-sm bg-red-400/10 p-3 rounded-lg border border-red-400/20 mb-6">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p>{errorMessage}</p>
              </div>
            )}

            {/* Security Badge */}
            <div className="flex items-center justify-center gap-2 text-xs text-gray-500 mb-6">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Payments are secure and encrypted via PayHere.</span>
            </div>
          </>
        )}
      </div>

      {/* Sticky Bottom Action */}
      {(paymentState === 'idle' || paymentState === 'processing') && (
        <div className="fixed bottom-0 left-0 right-0 bg-[#1e1e1e]/80 backdrop-blur-xl border-t border-white/10 px-4 py-4 shadow-[0_-8px_30px_rgba(0,0,0,0.5)] z-40">
          <button 
            onClick={handlePayHereCheckout}
            disabled={paymentState === 'processing'}
            className="glass-btn-primary w-full max-w-lg mx-auto font-bold py-3.5 rounded-full flex items-center justify-center gap-2 touch-manipulation disabled:opacity-70 disabled:active:scale-100"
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
      )}
    </div>
  );
}
