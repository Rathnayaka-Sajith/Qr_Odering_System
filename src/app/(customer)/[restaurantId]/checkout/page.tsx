"use client";

import Link from "next/link";
import { ArrowLeft, Info } from "lucide-react";
import { useCart } from "../../CartContext";
import { useState } from "react";

export default function CheckoutPage() {
  const { cart, getCartTotal } = useCart();
  const [tipPercent, setTipPercent] = useState(7);
  
  const subtotal = getCartTotal() + 1750.00;
  const tipAmount = subtotal * (tipPercent / 100);
  const promotion = 500.00;
  const taxes = subtotal * 0.1; // 10% tax for realism
  const totalBill = subtotal + tipAmount - promotion + taxes;

  return (
    <div className="min-h-full bg-[#111111] pb-32 font-sans text-white flex flex-col relative">
      {/* Top Navigation */}
      <div className="px-4 py-4 flex items-center bg-[#1e1e1e] border-b border-[#333]">
        <Link href="/le-bistro/cart" className="p-3 -m-3 mr-3">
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
                className={`px-5 py-2 rounded-full text-sm font-medium ${tipPercent === percent ? 'bg-[#eec777] text-black shadow-[0_0_15px_rgba(238,199,119,0.3)]' : 'bg-[#1e1e1e] text-gray-400 border border-[#333]'}`}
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
      <div className="sticky bottom-0 left-0 right-0 bg-[#1e1e1e] border-t border-[#333] px-4 py-4 shadow-[0_-4px_15px_rgba(0,0,0,0.5)] z-50">
        <Link href="/le-bistro/success" onClick={useCart().clearCart} className="w-full bg-[#eec777] hover:bg-[#d5b062] text-black font-bold py-3.5 rounded-full flex items-center justify-center gap-2 transition-colors">
          Pay Rs. {totalBill.toFixed(2)}
        </Link>
      </div>
    </div>
  );
}
