"use client";

import Image from "next/image";
import { useState, useEffect, useRef } from "react";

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
  const scrollRef = useRef<HTMLDivElement>(null);
  const isUserScrolling = useRef(false);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const scrollLeft = useRef(0);

  useEffect(() => {
    const timer = setInterval(() => {
      if (isUserScrolling.current || isDragging.current) return;
      setCurrentIndex((prev) => {
        const next = (prev + 1) % PROMOS.length;
        if (scrollRef.current) {
          scrollRef.current.scrollTo({
            left: next * scrollRef.current.clientWidth,
            behavior: "smooth",
          });
        }
        return next;
      });
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const handleScroll = () => {
    if (scrollRef.current) {
      const left = scrollRef.current.scrollLeft;
      const width = scrollRef.current.clientWidth;
      const newIndex = Math.round(left / width);
      if (newIndex !== currentIndex && newIndex >= 0 && newIndex < PROMOS.length) {
        setCurrentIndex(newIndex);
      }
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    isUserScrolling.current = true;
    if (scrollRef.current) {
      startX.current = e.pageX - scrollRef.current.offsetLeft;
      scrollLeft.current = scrollRef.current.scrollLeft;
      // Temporarily disable scroll snapping while dragging
      scrollRef.current.style.scrollSnapType = 'none';
      scrollRef.current.style.scrollBehavior = 'auto';
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startX.current) * 2; // Scroll-fast
    scrollRef.current.scrollLeft = scrollLeft.current - walk;
  };

  const handleMouseUpOrLeave = () => {
    if (!isDragging.current) return;
    isDragging.current = false;
    
    // Re-enable scroll snapping and snap to closest
    if (scrollRef.current) {
      scrollRef.current.style.scrollSnapType = 'x mandatory';
      scrollRef.current.style.scrollBehavior = 'smooth';
      const width = scrollRef.current.clientWidth;
      const closestIndex = Math.round(scrollRef.current.scrollLeft / width);
      scrollRef.current.scrollTo({
        left: closestIndex * width,
        behavior: 'smooth'
      });
    }

    setTimeout(() => { isUserScrolling.current = false; }, 4000);
  };

  return (
    <div className="relative mb-6 group cursor-grab active:cursor-grabbing">
      <div 
        ref={scrollRef}
        className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide rounded-2xl border border-[#333] shadow-2xl h-44"
        onScroll={handleScroll}
        onTouchStart={() => { isUserScrolling.current = true; }}
        onTouchEnd={() => { 
           setTimeout(() => { isUserScrolling.current = false; }, 4000);
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
      >
        {PROMOS.map((promo) => (
          <div 
            key={promo.id}
            className="min-w-full relative h-full snap-center shrink-0 pointer-events-none"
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
                <button className="bg-black/30 backdrop-blur-md text-[#eec777] border border-[#eec777]/50 font-semibold text-sm px-5 py-2.5 rounded-full inline-flex items-center gap-2 pointer-events-auto">
                  {promo.action} <span className="text-lg leading-none">→</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Dots Indicator */}
      <div className="absolute bottom-3 right-5 flex gap-1.5 pointer-events-none">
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
