"use client";

import Image from "next/image";
import { useState, useEffect } from "react";

const PROMOS = [
  {
    id: 1,
    image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=600&auto=format&fit=crop",
    tag: "Special Offer",
    title: "Spend Rs. 3000\nsave Rs. 500",
    action: "Browse offer"
  },
  {
    id: 2,
    image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=600&auto=format&fit=crop",
    tag: "New Arrival",
    title: "Try Our New\nSpicy BBQ Ribs",
    action: "Order Now"
  },
  {
    id: 3,
    image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?q=80&w=600&auto=format&fit=crop",
    tag: "Happy Hour",
    title: "20% off all\nPizzas till 5PM",
    action: "Claim Deal"
  }
];

export function PromoCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % PROMOS.length);
    }, 4000); // Auto-roll every 4 seconds
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative rounded-2xl overflow-hidden mb-6 h-44 border border-[#333] shadow-2xl group">
      {PROMOS.map((promo, idx) => (
        <div 
          key={promo.id}
          className={`absolute inset-0 transition-opacity duration-1000 ${
            idx === currentIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <Image 
            src={promo.image} 
            alt={promo.title} 
            fill
            sizes="(max-width: 600px) 100vw, 600px"
            className="object-cover opacity-80" 
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 to-black/20 p-5 flex flex-col justify-between">
            <span className="bg-[#eec777] text-black text-xs font-bold px-3 py-1.5 rounded w-max uppercase tracking-wider shadow-sm">
              {promo.tag}
            </span>
            <div>
              <h2 className="text-white text-2xl font-bold leading-tight mb-3 drop-shadow-md whitespace-pre-line">
                {promo.title}
              </h2>
              <button className="bg-black/30 backdrop-blur-md text-[#eec777] border border-[#eec777]/50 font-semibold text-sm px-5 py-2.5 rounded-full inline-flex items-center gap-2 active:bg-[#eec777] active:text-black transition-all touch-manipulation">
                {promo.action} <span className="text-lg leading-none">→</span>
              </button>
            </div>
          </div>
        </div>
      ))}

      {/* Dots Indicator */}
      <div className="absolute bottom-3 right-5 flex gap-1.5">
        {PROMOS.map((_, idx) => (
          <div 
            key={idx} 
            className={`h-1.5 rounded-full transition-all duration-300 ${
              idx === currentIndex ? 'w-4 bg-[#eec777]' : 'w-1.5 bg-white/40'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
