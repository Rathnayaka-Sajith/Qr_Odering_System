import Image from "next/image";
import { X, Minus, Plus } from "lucide-react";
import { MenuItem } from "@/lib/data";
import { useState, useEffect } from "react";

interface ProductModalProps {
  meal: MenuItem;
  onClose: () => void;
  onAddToCart: (portionIdx: number, quantity: number) => void;
  selectedPortionIdx: number;
  setSelectedPortionIdx: (idx: number) => void;
  quantity: number;
  setQuantity: (qty: number) => void;
}

export function ProductModal({ 
  meal, 
  onClose, 
  onAddToCart,
  selectedPortionIdx,
  setSelectedPortionIdx,
  quantity,
  setQuantity
}: ProductModalProps) {
  const [isClosing, setIsClosing] = useState(false);

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      onClose();
    }, 300); // match animation duration
  };

  const handleAddToCart = () => {
    setIsClosing(true);
    setTimeout(() => {
      onAddToCart(selectedPortionIdx, quantity);
    }, 300);
  };

  return (
    <div 
      className={`fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex justify-center items-end ${
        isClosing ? 'animate-out fade-out duration-[300ms]' : 'animate-in fade-in duration-[400ms]'
      }`} 
      onClick={handleClose}
    >
      <div 
        className={`bg-[#111111] w-full max-w-[400px] max-h-[85vh] rounded-t-3xl border-t border-l border-r border-[#333] flex flex-col relative shadow-2xl ${
          isClosing 
            ? 'animate-out slide-out-to-bottom-full duration-[300ms] ease-in' 
            : 'animate-in slide-in-from-bottom-full duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        
        <button 
          onClick={handleClose}
          className="absolute top-4 right-4 w-10 h-10 bg-black/60 backdrop-blur-md rounded-full flex items-center justify-center text-white z-10 active:scale-90 transition-transform"
        >
          <X className="w-6 h-6" />
        </button>

        {/* Image Header */}
        <div className="h-56 w-full flex-shrink-0 relative">
          <Image 
            src={meal.image} 
            alt={meal.title} 
            fill
            sizes="(max-width: 400px) 100vw, 400px"
            className="object-cover rounded-t-3xl" 
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-transparent to-transparent"></div>
        </div>

        {/* Modal Body */}
        <div className="px-6 py-4 flex-grow overflow-y-auto scrollbar-hide">
          <h2 className="text-2xl font-bold text-white mb-2">{meal.title}</h2>
          <p className="text-gray-400 text-[15px] leading-relaxed mb-6">
            {meal.description}
          </p>

          {/* Portions */}
          <div className="mb-4">
            <h3 className="font-bold text-gray-200 mb-3">Select Portion</h3>
            <div className="flex flex-col gap-3">
              {meal.portions.map((portion, idx) => (
                <label 
                  key={idx}
                  className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all duration-200 touch-manipulation ${
                    selectedPortionIdx === idx 
                      ? 'border-[#eec777] bg-[#eec777]/10' 
                      : 'border-[#333] bg-[#1a1a1a] active:bg-[#252525]'
                  }`}
                  onClick={() => setSelectedPortionIdx(idx)}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${selectedPortionIdx === idx ? 'border-[#eec777]' : 'border-gray-500'}`}>
                      {selectedPortionIdx === idx && <div className="w-2.5 h-2.5 rounded-full bg-[#eec777]"></div>}
                    </div>
                    <span className="font-medium text-gray-100 text-[15px]">{portion.name}</span>
                  </div>
                  <span className="font-bold text-[#eec777] text-[15px]">Rs. {portion.price.toFixed(2)}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-5 border-t border-[#333] bg-[#111111] pb-8">
          <div className="flex items-center gap-4">
            {/* Quantity Selector */}
            <div className="flex items-center justify-between bg-[#1e1e1e] border border-[#333] rounded-full px-2 py-2 w-[120px]">
              <button 
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-10 h-10 flex items-center justify-center text-gray-400 active:scale-90 active:bg-[#333] rounded-full transition-all touch-manipulation"
              >
                <Minus className="w-5 h-5" />
              </button>
              <span className="font-bold text-white text-[15px]">{quantity}</span>
              <button 
                onClick={() => setQuantity(quantity + 1)}
                className="w-10 h-10 flex items-center justify-center text-gray-400 active:scale-90 active:bg-[#333] rounded-full transition-all touch-manipulation"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            {/* Add to Cart Button */}
            <button 
              onClick={handleAddToCart}
              className="flex-grow bg-[#eec777] active:scale-95 text-black font-bold py-4 rounded-full flex items-center justify-between px-6 transition-transform shadow-lg shadow-[#eec777]/20 touch-manipulation"
            >
              <span className="text-[15px]">Add to Cart</span>
              <span className="text-[15px]">Rs. {(meal.portions[selectedPortionIdx].price * quantity).toFixed(2)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
