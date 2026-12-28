"use client";

import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import {
  DEFAULT_RESTAURANT_ID,
  POLL_INTERVALS_MS,
  STORAGE_BUCKETS,
  buildSupabasePublicObjectUrl,
  safeParseJson,
} from "@/lib/customer-config";

interface BannerItem {
  id: string | number;
  image: string;
  tag: string;
  title: string;
  action: string;
}

const DEFAULT_PROMOS: BannerItem[] = [
  {
    id: 1,
    image: buildSupabasePublicObjectUrl(
      STORAGE_BUCKETS.BANNERS,
      `${DEFAULT_RESTAURANT_ID}/banner-offer.jpg`
    ),
    tag: "Special Offer",
    title: "Spend Rs. 3000\nsave Rs. 500",
    action: "Browse offer"
  },
  {
    id: 2,
    image: buildSupabasePublicObjectUrl(
      STORAGE_BUCKETS.BANNERS,
      `${DEFAULT_RESTAURANT_ID}/banner-ribs.jpg`
    ),
    tag: "New Arrival",
    title: "Try Our New\nSignature Sawan",
    action: "Order Now"
  },
  {
    id: 3,
    image: buildSupabasePublicObjectUrl(
      STORAGE_BUCKETS.BANNERS,
      `${DEFAULT_RESTAURANT_ID}/banner-pizza.jpg`
    ),
    tag: "Happy Hour",
    title: "20% Off All\nMeals Till 5 P.M",
    action: "Claim Deal"
  }
];

/**
 * Auto-advancing promotional banner carousel loaded from `/api/banners`.
 */
export function PromoCarousel({
  restaurantId = DEFAULT_RESTAURANT_ID,
}: {
  restaurantId?: string;
}) {
  const [promos, setPromos] = useState<BannerItem[]>(
    restaurantId === DEFAULT_RESTAURANT_ID ? DEFAULT_PROMOS : []
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isUserScrolling = useRef(false);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const scrollLeft = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/banners?restaurantId=${encodeURIComponent(restaurantId)}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? safeParseJson<{ banners?: BannerItem[] }>(res) : null))
      .then((data) => {
        if (!controller.signal.aborted && Array.isArray(data?.banners)) {
          if (data.banners.length > 0) {
            setPromos(data.banners);
            setCurrentIndex(0);
          } else if (restaurantId !== DEFAULT_RESTAURANT_ID) {
            setPromos([]);
          }
        }
      })
      .catch(() => {
        // Keep initial fallback banners for the default demo restaurant.
      });
    return () => controller.abort();
  }, [restaurantId]);

  useEffect(() => {
    if (promos.length <= 1) return;
    const timer = setInterval(() => {
      if (isUserScrolling.current || isDragging.current) return;
      setCurrentIndex((prev) => {
        const next = (prev + 1) % promos.length;
        if (scrollRef.current) {
          scrollRef.current.scrollTo({
            left: next * scrollRef.current.clientWidth,
            behavior: "smooth",
          });
        }
        return next;
      });
    }, POLL_INTERVALS_MS.CAROUSEL_AUTO_ADVANCE);
    return () => clearInterval(timer);
  }, [promos.length]);

  const handleScroll = () => {
    if (scrollRef.current) {
      const left = scrollRef.current.scrollLeft;
      const width = scrollRef.current.clientWidth;
      const newIndex = Math.round(left / width);
      if (newIndex !== currentIndex && newIndex >= 0 && newIndex < promos.length) {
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

    setTimeout(() => {
      isUserScrolling.current = false;
    }, POLL_INTERVALS_MS.CAROUSEL_RESUME_DELAY);
  };

  if (promos.length === 0) return null;

  return (
    <div className="relative mb-6 group cursor-grab active:cursor-grabbing">
      <div 
        ref={scrollRef}
        className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide rounded-2xl border border-[#333] shadow-2xl h-44"
        onScroll={handleScroll}
        onTouchStart={() => { isUserScrolling.current = true; }}
        onTouchEnd={() => { 
          setTimeout(() => {
            isUserScrolling.current = false;
          }, POLL_INTERVALS_MS.CAROUSEL_RESUME_DELAY);
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
      >
        {promos.map((promo, idx) => (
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
              unoptimized
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 to-black/20 p-5 flex flex-col justify-between">
              <span className="bg-[#eec777] text-black text-xs font-bold px-3 py-1.5 rounded w-max uppercase tracking-wider shadow-sm">
                {promo.tag}
              </span>
              <div>
                <h2 className="text-white text-2xl font-bold leading-tight mb-3 drop-shadow-md whitespace-pre-line">
                  {promo.title}
                </h2>
                <button className="glass-btn-outline-gold relative overflow-hidden font-semibold text-sm px-5 py-2.5 rounded-full inline-flex items-center gap-2 pointer-events-auto">
                  {/* Glass Shine Sheen Effect Left-to-Right */}
                  {idx === currentIndex && (
                    <span 
                      key={`shine-${idx}-${currentIndex}`}
                      className="absolute inset-0 pointer-events-none animate-glass-shine z-10"
                      style={{
                        background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.08) 20%, rgba(255,255,255,0.65) 50%, rgba(238,199,119,0.5) 70%, transparent 100%)",
                        width: "70%",
                      }}
                    />
                  )}
                  <span className="relative z-20 flex items-center gap-2">
                    {promo.action} <span className="text-lg leading-none">→</span>
                  </span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Dots Indicator */}
      <div className="absolute bottom-3 right-5 flex gap-1.5 pointer-events-none">
        {promos.map((_, idx) => (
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
