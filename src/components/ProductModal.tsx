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

  // Lock body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);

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
      className={`fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex justify-center items-end sm:items-center ${
        isClosing ? 'animate-out fade-out duration-[300ms]' : 'animate-in fade-in duration-[700ms]'
      }`} 
      onClick={handleClose}
    >
      <div 
        className={`bg-[#111111] w-full sm:w-[450px] max-h-[85vh] sm:max-h-[90vh] sm:rounded-3xl rounded-t-3xl border-t sm:border border-[#333] flex flex-col relative shadow-2xl ${
          isClosing 
            ? 'animate-out slide-out-to-bottom-full sm:slide-out-to-bottom-10 duration-[300ms] ease-in' 
            : 'animate-in slide-in-from-bottom-full sm:slide-in-from-bottom-10 duration-[700ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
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
        <div className="h-48 sm:h-56 w-full flex-shrink-0 relative">
          <Image 
            src={meal.image} 
            alt={meal.title} 
            fill
            sizes="(max-width: 450px) 100vw, 450px"
            className="object-cover rounded-t-3xl" 
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-transparent to-transparent"></div>
        </div>

        {/* Scrollable Modal Body (Only Description) */}
        <div className="px-5 py-4 flex-grow overflow-y-auto scrollbar-hide">
          <h2 className="text-2xl font-bold text-white mb-2">{meal.title}</h2>
          <p className="text-gray-400 text-[15px] leading-relaxed mb-4">
            {meal.description}
          </p>
        </div>

        {/* Sticky Footer Area (Portions + Add to Cart) */}
        <div className="p-5 border-t border-[#333] bg-[#111111] pb-safe-bottom flex flex-col gap-4">
          
          {/* Sticky Portions */}
          <div>
            <h3 className="font-bold text-gray-200 mb-3 text-sm">Select Portion</h3>
            <div className="flex flex-col gap-2.5">
              {meal.portions.map((portion, idx) => (
                <label 
                  key={idx}
                  className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all duration-200 touch-manipulation ${
                    selectedPortionIdx === idx 
                      ? 'border-[#eec777] bg-[#eec777]/10' 
                      : 'border-[#333] bg-[#1a1a1a] active:bg-[#252525]'
                  }`}
                  onClick={() => setSelectedPortionIdx(idx)}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${selectedPortionIdx === idx ? 'border-[#eec777]' : 'border-gray-500'}`}>
                      {selectedPortionIdx === idx && <div className="w-2 h-2 rounded-full bg-[#eec777]"></div>}
                    </div>
                    <span className="font-medium text-gray-100 text-[14px]">{portion.name}</span>
                  </div>
                  <span className="font-bold text-[#eec777] text-[14px]">Rs. {portion.price.toFixed(2)}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            {/* Quantity Selector */}
            <div className="flex items-center justify-between bg-[#1e1e1e] border border-[#333] rounded-full px-1.5 py-1.5 w-[110px] flex-shrink-0">
              <button 
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-9 h-9 flex items-center justify-center text-gray-400 active:scale-90 active:bg-[#333] rounded-full transition-all touch-manipulation"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-bold text-white text-[15px]">{quantity}</span>
              <button 
                onClick={() => setQuantity(quantity + 1)}
                className="w-9 h-9 flex items-center justify-center text-gray-400 active:scale-90 active:bg-[#333] rounded-full transition-all touch-manipulation"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Add to Cart Button */}
            <button 
              onClick={handleAddToCart}
              className="flex-grow bg-[#eec777] active:scale-95 text-black font-bold py-3.5 rounded-full flex items-center justify-between px-5 transition-transform shadow-lg shadow-[#eec777]/20 touch-manipulation"
            >
              <span className="text-[14px]">Add to Cart</span>
              <span className="text-[14px]">Rs. {(meal.portions[selectedPortionIdx].price * quantity).toFixed(2)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
