import Image from "next/image";
import { X, Minus, Plus } from "lucide-react";
import { MenuItem } from "@/lib/data";
import { ANIMATION_TIMINGS_MS } from "@/lib/customer-config";
import { useState, useEffect } from "react";

interface ProductModalProps {
  meal: MenuItem;
  onClose: () => void;
  onAddToCart: (portionIdx: number, quantity: number) => void;
  selectedPortionIdx: number;
  setSelectedPortionIdx: (idx: number) => void;
  quantity: number;
  setQuantity: (qty: number) => void;
  originPos?: { x: number; y: number } | null;
}

/**
 * Origin-anchored modal for viewing meal details, selecting a portion, and
 * choosing quantity before adding to the cart.
 */
export function ProductModal({ 
  meal, 
  onClose, 
  onAddToCart,
  selectedPortionIdx,
  setSelectedPortionIdx,
  quantity,
  setQuantity,
  originPos,
}: ProductModalProps) {
  const [isClosing, setIsClosing] = useState(false);
  const [visible, setVisible] = useState(false);

  // Lock body scroll and trigger smooth entrance animation from clicking point
  useEffect(() => {
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => {
      setVisible(true);
    });
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = "unset";
    };
  }, []);

  const handleClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    setVisible(false);
    setTimeout(() => {
      onClose();
    }, ANIMATION_TIMINGS_MS.MODAL_CLOSE);
  };

  const handleAddToCart = () => {
    if (isClosing) return;
    setIsClosing(true);
    setVisible(false);
    setTimeout(() => {
      onAddToCart(selectedPortionIdx, quantity);
    }, ANIMATION_TIMINGS_MS.MODAL_CLOSE);
  };

  const transformOrigin = originPos
    ? `${originPos.x}px ${originPos.y}px`
    : "center center";

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-md"
        style={{
          opacity: visible && !isClosing ? 1 : 0,
          transition: "opacity 320ms cubic-bezier(0.16, 1, 0.3, 1)",
          pointerEvents: visible && !isClosing ? "auto" : "none",
        }}
        onClick={handleClose}
      />

      {/* Origin-anchored Expansion Container */}
      <div 
        className="fixed inset-0 z-[101] flex justify-center items-end sm:items-center pointer-events-none p-0 sm:p-4"
        style={{
          transformOrigin,
          transform: visible && !isClosing ? "scale(1)" : "scale(0.25)",
          opacity: visible && !isClosing ? 1 : 0,
          transition: isClosing
            ? "transform 260ms cubic-bezier(0.4, 0, 1, 1), opacity 220ms ease"
            : "transform 380ms cubic-bezier(0.16, 1, 0.3, 1), opacity 280ms cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        <div 
          className="bg-[#111111] w-full sm:w-[450px] max-h-[85vh] sm:max-h-[90vh] sm:rounded-3xl rounded-t-3xl border-t sm:border border-white/10 flex flex-col relative shadow-[0_25px_60px_rgba(0,0,0,0.85)] pointer-events-auto overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
        
        <div className="absolute top-4 right-4 z-20">
          <button
            type="button"
            aria-label="Close dish details"
            onClick={handleClose}
            className="glass-btn-icon w-10 h-10 rounded-full flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Image Header */}
        <div className="h-48 sm:h-56 w-full flex-shrink-0 relative">
          <Image 
            src={meal.image} 
            alt={meal.title} 
            fill
            sizes="(max-width: 450px) 100vw, 450px"
            className="object-cover rounded-t-3xl" 
            unoptimized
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
        <div className="p-5 border-t border-white/10 bg-[#111111]/90 backdrop-blur-xl pb-safe-bottom flex flex-col gap-4">
          
          {/* Sticky Portions */}
          <div>
            <h3 className="font-bold text-gray-200 mb-3 text-sm">Select Portion</h3>
            <div className="flex flex-col gap-2.5">
              {meal.portions.map((portion, idx) => (
                <label 
                  key={idx}
                  className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all duration-200 touch-manipulation ${
                    selectedPortionIdx === idx 
                      ? 'border-[#eec777]/80 bg-[#eec777]/10 backdrop-blur-md shadow-[inset_0_1px_0_rgba(238,199,119,0.3)]' 
                      : 'border-white/10 bg-white/[0.04] backdrop-blur-md hover:bg-white/[0.08] active:bg-white/[0.12]'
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
            <div className="flex items-center justify-between bg-white/[0.06] backdrop-blur-md border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] rounded-full px-1.5 py-1.5 w-[110px] flex-shrink-0">
              <button 
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="glass-btn-icon w-8 h-8 flex items-center justify-center rounded-full touch-manipulation"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-bold text-white text-[15px]">{quantity}</span>
              <button 
                onClick={() => setQuantity(quantity + 1)}
                className="glass-btn-icon w-8 h-8 flex items-center justify-center rounded-full touch-manipulation"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Add to Cart Button */}
            <button 
              onClick={handleAddToCart}
              className="glass-btn-primary flex-grow font-bold py-3.5 rounded-full flex items-center justify-between px-5 touch-manipulation"
            >
              <span className="text-[14px]">Add to Cart</span>
              <span className="text-[14px]">Rs. {(meal.portions[selectedPortionIdx].price * quantity).toFixed(2)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </>
);
}
