"use client";

import Link from "next/link";
import { ArrowLeft, Info, CreditCard, Utensils, X } from "lucide-react";
import { useCart } from "../../CartContext";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAIAssistant } from "@/context/AIAssistantContext";

export default function CheckoutPage() {
  const { cart, getCartTotal, clearCart } = useCart();
  const sharedAI = useAIAssistant();
  const [tipPercent, setTipPercent] = useState(7);

  useEffect(() => {
    sharedAI?.setTipPercent(tipPercent);
  }, [tipPercent, sharedAI]);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isClosingModal, setIsClosingModal] = useState(false);
  const router = useRouter();
  const params = useParams();

  const subtotal = getCartTotal() + 1750.00;
  const tipAmount = subtotal * (tipPercent / 100);
  const promotion = 500.00;
  const taxes = subtotal * 0.1; // 10% tax for realism
  const totalBill = subtotal + tipAmount - promotion + taxes;

  const openPaymentModal = () => {
    setIsPaymentModalOpen(true);
    setIsClosingModal(false);
  };

  const closePaymentModal = () => {
    setIsClosingModal(true);
    setTimeout(() => {
      setIsPaymentModalOpen(false);
    }, 300);
  };

  const handlePaymentSelection = (method: 'table' | 'card') => {
    closePaymentModal();
    // Use timeout to allow smooth closing of the modal before navigation
    setTimeout(() => {
      if (method === 'card') {
        router.push(`/${params.restaurantId}/payment/card?tip=${tipPercent}`);
      } else {
        sharedAI?.recordOrderedItems(cart);
        clearCart();
        router.push(`/${params.restaurantId}/success`);
      }
    }, 300);
  };

  return (
    <div className="min-h-full bg-[#111111] pb-32 font-sans text-white flex flex-col relative">
      {/* Top Navigation */}
      <div className="px-4 py-4 flex items-center bg-[#1e1e1e]/80 backdrop-blur-xl border-b border-white/10 sticky top-0 z-20">
        <Link href={`/${params.restaurantId}/cart`} className="glass-btn-icon w-9 h-9 rounded-full flex items-center justify-center mr-3">
          <ArrowLeft className="w-5 h-5 text-gray-300" />
        </Link>
        <span className="font-bold text-lg">Checkout</span>
      </div>

      <div className="px-4 py-5 flex-grow">
        {/* Order Info */}
        <div className="flex justify-between items-center mb-6 border border-[#333] p-4 rounded-xl bg-[#1a1a1a]">
          <span className="text-gray-400 font-medium text-[15px]">Order #7548214</span>
          <span className="text-[#eec777] font-medium text-[15px]">Table 12</span>
        </div>

        <h2 className="text-2xl font-bold mb-6">Atheeb's Group</h2>

        {/* User Group 1 (You) */}
        <div className="mb-4">
          <h3 className="font-bold mb-3 text-[15px] text-gray-300">Atheeb (you)</h3>
          {cart.length === 0 ? (
            <p className="text-sm text-gray-500 mb-3 border-b border-[#333] pb-4">Nothing added yet.</p>
          ) : (
            cart.map((item, index) => (
              <div key={item.id} className={`flex justify-between items-center mb-3 py-1 ${index === cart.length - 1 ? 'border-b border-[#333] pb-4' : ''}`}>
                <span className="text-gray-400 text-[15px]">{item.quantity}x <span className="ml-2 text-gray-100">{item.title}</span></span>
                <span className="text-[#eec777] font-medium text-[15px]">Rs. {(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))
          )}
        </div>

        {/* User Group 2 */}
        <div className="mb-4">
          <h3 className="font-bold mb-3 text-[14px] text-gray-300">Mohamed</h3>
          <div className="flex justify-between items-center mb-4 border-b border-[#333] pb-4">
            <span className="text-gray-400 text-[15px]">1x <span className="ml-2 text-gray-100">Devilled Chicken</span></span>
            <span className="text-[#eec777] font-medium">Rs. 950.00</span>
          </div>
        </div>

        {/* User Group 3 */}
        <div className="mb-4">
          <h3 className="font-bold mb-3 text-[14px] text-gray-300">John</h3>
          <div className="flex justify-between items-center mb-4 border-b border-[#333] pb-4">
            <span className="text-gray-400 text-[15px]">2x <span className="ml-2 text-gray-100">String Hoppers Set</span></span>
            <span className="text-[#eec777] font-medium">Rs. 800.00</span>
          </div>
        </div>

        {/* Total Bill Summary Line */}
        <div className="flex justify-between items-center mb-8 bg-[#1e1e1e] p-4 rounded-xl border border-[#333]">
          <span className="font-bold text-gray-100">Total Bill</span>
          <span className="font-bold text-[#eec777]">Rs. {subtotal.toFixed(2)}</span>
        </div>

        {/* Tip Section */}
        <div className="mb-8">
          <h3 className="font-bold mb-4 text-[15px] text-gray-300">Your Tip</h3>
          <div className="flex gap-3">
            {[5, 7, 10, 15].map(percent => (
              <button
                key={percent}
                onClick={() => setTipPercent(percent)}
                className={`px-5 py-2 rounded-full text-sm cursor-pointer touch-manipulation ${
                  tipPercent === percent 
                    ? 'glass-btn-primary is-active font-bold' 
                    : 'glass-btn-primary font-medium'
                }`}
              >
                {percent}%
              </button>
            ))}
          </div>
        </div>

        {/* Final Calculation Details */}
        <div className="space-y-3 bg-[#1e1e1e] p-4 rounded-xl border border-[#333]">
          <div className="flex justify-between items-center text-[15px]">
            <span className="text-gray-400">Subtotal</span>
            <span className="font-medium">Rs. {subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-center text-[15px]">
            <span className="text-gray-400">Tip Amount</span>
            <span className="font-medium text-[#eec777]">Rs. {tipAmount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-center text-[15px]">
            <span className="text-gray-400">Promotion</span>
            <span className="font-medium text-emerald-400">-Rs. {promotion.toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-center text-[15px]">
            <span className="text-gray-400 flex items-center gap-1">
              Taxes (10%) <Info className="w-3.5 h-3.5 text-gray-500" />
            </span>
            <span className="font-medium">Rs. {taxes.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Action */}
      <div className="sticky bottom-0 left-0 right-0 bg-[#1e1e1e]/80 backdrop-blur-xl border-t border-white/10 px-4 py-4 shadow-[0_-8px_30px_rgba(0,0,0,0.5)] z-40">
        <button
          onClick={openPaymentModal}
          className="glass-btn-primary w-full font-bold py-3.5 rounded-full flex items-center justify-center gap-2 touch-manipulation"
        >
          Pay Rs. {totalBill.toFixed(2)}
        </button>
      </div>

      {/* Payment Method Modal */}
      {isPaymentModalOpen && (
        <div
          className={`fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex justify-center items-end sm:items-center ${isClosingModal ? 'animate-out fade-out duration-[300ms]' : 'animate-in fade-in duration-[400ms]'
            }`}
          onClick={closePaymentModal}
        >
          <div
            className={`bg-[#111111]/95 backdrop-blur-2xl w-full sm:w-[450px] rounded-t-3xl sm:rounded-3xl border-t sm:border border-white/10 flex flex-col relative shadow-2xl p-6 ${isClosingModal
              ? 'animate-out slide-out-to-bottom-full sm:slide-out-to-bottom-10 duration-[300ms] ease-in'
              : 'animate-in slide-in-from-bottom-full sm:slide-in-from-bottom-10 duration-[600ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
              }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">Select Payment Method</h2>
              <button
                onClick={closePaymentModal}
                className="glass-btn-icon w-8 h-8 rounded-full flex items-center justify-center text-gray-300 touch-manipulation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-4">
              <button
                onClick={() => handlePaymentSelection('table')}
                className="glass-btn-secondary flex items-center gap-4 p-4 rounded-2xl touch-manipulation text-left w-full hover:border-[#eec777]/50"
              >
                <div className="w-12 h-12 bg-white/[0.08] rounded-full flex items-center justify-center flex-shrink-0 border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]">
                  <Utensils className="w-6 h-6 text-[#eec777]" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-100 text-lg leading-tight">Pay at Table</h3>
                  <p className="text-gray-400 text-sm mt-0.5">Pay with cash when you finish</p>
                </div>
              </button>

              <button
                onClick={() => handlePaymentSelection('card')}
                className="glass-btn-secondary flex items-center gap-4 p-4 rounded-2xl touch-manipulation text-left w-full hover:border-[#eec777]/50"
              >
                <div className="w-12 h-12 bg-white/[0.08] rounded-full flex items-center justify-center flex-shrink-0 border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]">
                  <CreditCard className="w-6 h-6 text-[#eec777]" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-100 text-lg leading-tight">Pay with Card</h3>
                  <p className="text-gray-400 text-sm mt-0.5">Secure online payment now</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
