"use client";

import Link from "next/link";
import { ArrowLeft, Minus, Plus } from "lucide-react";
import { useCart } from "../../CartContext";

export default function CartPage() {
  const { cart, updateQuantity, getCartTotal } = useCart();
  const subtotal = getCartTotal() + 1750.00; // adding the mock items' prices (950 + 800) for design consistency

  return (
    <div className="min-h-full bg-white pb-32 font-sans text-gray-900 flex flex-col relative">
      {/* Top Navigation */}
      <div className="px-4 py-4 flex items-center bg-[#f4effc]">
        <Link href="/le-bistro/menu" className="mr-3">
          <ArrowLeft className="w-5 h-5 text-gray-800" />
        </Link>
        <span className="font-bold text-lg">Your Orders</span>
      </div>

      <div className="px-4 py-5 flex-grow">
        {/* Order Info */}
        <div className="flex justify-between items-center mb-6">
          <span className="text-gray-600 font-medium">Your Order Id - #7548214</span>
          <span className="text-gray-600 font-medium">Table - 12</span>
        </div>

        <h2 className="text-2xl font-bold mb-6">Atheeb's Group</h2>

        {/* User Group 1 (You) */}
        <div className="mb-6">
          <h3 className="font-bold mb-4 text-[15px]">Atheeb (you)</h3>
          
          {cart.length === 0 ? (
            <p className="text-sm text-gray-500 mb-4">You haven't added anything yet.</p>
          ) : (
            cart.map((item, index) => (
              <div key={item.id} className={`flex gap-4 mb-4 ${index === cart.length - 1 ? 'border-b border-gray-100 pb-4' : ''}`}>
                <img src={item.image} alt={item.title} className="w-20 h-20 rounded-xl object-cover" />
                <div className="flex flex-col justify-between flex-grow py-0.5">
                  <div>
                    <h4 className="font-bold text-sm">{item.title}</h4>
                    <p className="text-gray-400 text-xs mt-0.5">Price per 1, Rs. {item.price.toFixed(2)}</p>
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <span className="font-semibold text-[#49278a] text-sm">Rs. {(item.price * item.quantity).toFixed(2)}</span>
                    <div className="flex items-center gap-3 bg-gray-50 rounded-full border border-gray-200 px-2 py-1">
                      <button onClick={() => updateQuantity(item.id, -1)} className="text-gray-500"><Minus className="w-4 h-4" /></button>
                      <span className="font-medium text-sm w-4 text-center">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, 1)} className="text-gray-500"><Plus className="w-4 h-4" /></button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
          
          <Link href="/le-bistro/menu" className="border border-[#49278a] text-[#49278a] px-4 py-2 rounded-full text-sm font-medium inline-flex items-center gap-1 mt-2">
            Add Items <Plus className="w-4 h-4" />
          </Link>
        </div>
        
        {/* User Group 2 */}
        <div className="mb-6">
          <h3 className="font-bold mb-4 text-[15px]">Mohamed</h3>
          <div className="flex gap-4 mb-4 border-b border-gray-100 pb-4">
            <img src="https://images.unsplash.com/photo-1563227812-0ea4c22e6cc8?q=80&w=200&auto=format&fit=crop" alt="Devilled Chicken" className="w-20 h-20 rounded-xl object-cover" />
            <div className="flex flex-col justify-between flex-grow py-0.5">
              <div>
                <h4 className="font-bold text-sm">Devilled Chicken</h4>
                <p className="text-gray-400 text-xs mt-0.5">Price per 1, Rs. 950.00</p>
              </div>
              <div className="flex justify-between items-center mt-2">
                <span className="font-semibold text-[#49278a] text-sm">Rs. 950.00</span>
                <div className="flex items-center gap-3 bg-gray-50 rounded-full border border-gray-200 px-2 py-1 opacity-60">
                  <button className="text-gray-500" disabled><Minus className="w-4 h-4" /></button>
                  <span className="font-medium text-sm">1</span>
                  <button className="text-gray-500" disabled><Plus className="w-4 h-4" /></button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* User Group 3 */}
        <div className="mb-6">
          <h3 className="font-bold mb-4 text-[15px]">John</h3>
          <div className="flex gap-4 mb-4">
            <img src="https://images.unsplash.com/photo-1596797038530-2c107229654b?q=80&w=200&auto=format&fit=crop" alt="String Hoppers Set" className="w-20 h-20 rounded-xl object-cover" />
            <div className="flex flex-col justify-between flex-grow py-0.5">
              <div>
                <h4 className="font-bold text-sm">String Hoppers Set</h4>
                <p className="text-gray-400 text-xs mt-0.5">Price per 1, Rs. 400.00</p>
              </div>
              <div className="flex justify-between items-center mt-2">
                <span className="font-semibold text-[#49278a] text-sm">Rs. 800.00</span>
                <div className="flex items-center gap-3 bg-gray-50 rounded-full border border-gray-200 px-2 py-1 opacity-60">
                  <button className="text-gray-500" disabled><Minus className="w-4 h-4" /></button>
                  <span className="font-medium text-sm">2</span>
                  <button className="text-gray-500" disabled><Plus className="w-4 h-4" /></button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Action */}
      <div className="sticky bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-4 py-4 shadow-lg z-50">
        <div className="flex justify-between items-center mb-4">
          <span className="font-bold text-gray-800">Subtotal</span>
          <span className="font-bold text-[#49278a]">Rs. {subtotal.toFixed(2)}</span>
        </div>
        <Link 
          href="/le-bistro/checkout"
          className="w-full bg-[#49278a] hover:bg-[#3d2073] text-white font-bold py-3.5 rounded-full block text-center transition-colors"
        >
          Checkout
        </Link>
      </div>
    </div>
  );
}
