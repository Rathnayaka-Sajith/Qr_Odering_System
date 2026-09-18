"use client";

import Link from "next/link";
import { ArrowLeft, Info, CreditCard, Utensils, X } from "lucide-react";
import { useCart } from "../../CartContext";
import { useState } from "react";
import { useRouter, useParams } from "next/navigation";

export default function CheckoutPage() {
  const { cart, getCartTotal, clearCart } = useCart();
  const [tipPercent, setTipPercent] = useState(7);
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
    // In a real app, 'card' might route to a Stripe page. 
    // For now, both will process the order and go to success.
    clearCart();
    closePaymentModal();
    // Use timeout to allow smooth closing of the modal before navigation
    setTimeout(() => {
      router.push(`/${params.restaurantId}/success`);
    }, 300);
  };

  return (
    <div className="min-h-full bg-[#111111] pb-32 font-sans text-white flex flex-col relative">
      {/* Top Navigation */}
      <div className="px-4 py-4 flex items-center bg-[#1e1e1e] border-b border-[#333]">
        <Link href={`/${params.restaurantId}/cart`} className="p-3 -m-3 mr-3">
          <ArrowLeft className="w-6 h-6 text-gray-300" />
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
                className={`px-5 py-2 rounded-full text-sm font-medium touch-manipulation ${tipPercent === percent ? 'bg-[#eec777] text-black shadow-[0_0_15px_rgba(238,199,119,0.3)]' : 'bg-[#1e1e1e] text-gray-400 border border-[#333]'}`}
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
      <div className="sticky bottom-0 left-0 right-0 bg-[#1e1e1e] border-t border-[#333] px-4 py-4 shadow-[0_-4px_15px_rgba(0,0,0,0.5)] z-40">
        <button 
          onClick={openPaymentModal} 
          className="w-full bg-[#eec777] hover:bg-[#d5b062] active:scale-95 text-black font-bold py-3.5 rounded-full flex items-center justify-center gap-2 transition-transform touch-manipulation"
        >
          Pay Rs. {totalBill.toFixed(2)}
        </button>
      </div>

      {/* Payment Method Modal */}
      {isPaymentModalOpen && (
        <div 
          className={`fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex justify-center items-end sm:items-center ${
            isClosingModal ? 'animate-out fade-out duration-[300ms]' : 'animate-in fade-in duration-[400ms]'
          }`}
          onClick={closePaymentModal}
        >
          <div 
            className={`bg-[#111111] w-full sm:w-[450px] rounded-t-3xl sm:rounded-3xl border-t sm:border border-[#333] flex flex-col relative shadow-2xl p-6 ${
              isClosingModal 
                ? 'animate-out slide-out-to-bottom-full sm:slide-out-to-bottom-10 duration-[300ms] ease-in' 
                : 'animate-in slide-in-from-bottom-full sm:slide-in-from-bottom-10 duration-[600ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">Select Payment Method</h2>
              <button 
                onClick={closePaymentModal}
                className="w-8 h-8 rounded-full bg-[#222] flex items-center justify-center text-gray-400 active:scale-90 transition-transform touch-manipulation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex flex-col gap-4">
              <button 
                onClick={() => handlePaymentSelection('table')}
                className="flex items-center gap-4 bg-[#1e1e1e] border border-[#333] p-4 rounded-2xl active:bg-[#252525] active:border-[#eec777]/50 transition-colors touch-manipulation text-left"
              >
                <div className="w-12 h-12 bg-[#2a2a2a] rounded-full flex items-center justify-center flex-shrink-0">
                  <Utensils className="w-6 h-6 text-[#eec777]" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-100 text-lg leading-tight">Pay at Table</h3>
                  <p className="text-gray-400 text-sm mt-0.5">Pay with cash when you finish</p>
                </div>
              </button>

              <button 
                onClick={() => handlePaymentSelection('card')}
                className="flex items-center gap-4 bg-[#1e1e1e] border border-[#333] p-4 rounded-2xl active:bg-[#252525] active:border-[#eec777]/50 transition-colors touch-manipulation text-left"
              >
                <div className="w-12 h-12 bg-[#2a2a2a] rounded-full flex items-center justify-center flex-shrink-0">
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
