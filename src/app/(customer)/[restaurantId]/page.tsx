"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Utensils, AlertCircle } from "lucide-react";

export default function WelcomePage() {
  const router = useRouter();
  const params = useParams();
  const restaurantId = params.restaurantId as string;
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [restaurantName, setRestaurantName] = useState("Colombo Bistro");
  const [tableNumber, setTableNumber] = useState<number | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!restaurantId) return;

    let isMounted = true;
    let animTimer: ReturnType<typeof setTimeout> | undefined;
    let navTimer: ReturnType<typeof setTimeout> | undefined;

    const searchParams = new URLSearchParams(window.location.search);
    const tableParam = searchParams.get("table");
    const tableIdParam = searchParams.get("tableId");
    const tokenParam = searchParams.get("t");

    const apiParams = new URLSearchParams({ restaurantId });
    if (tableIdParam) apiParams.set("tableId", tableIdParam);
    else if (tableParam) apiParams.set("table", tableParam);

    const menuParams = new URLSearchParams();
    if (tableParam) menuParams.set("table", tableParam);
    if (tokenParam) menuParams.set("t", tokenParam);
    if (!tableParam && tableIdParam) menuParams.set("tableId", tableIdParam);
    const querySuffix = menuParams.size ? `?${menuParams.toString()}` : "";

    const targetMenuUrl = `/${restaurantId}/menu${querySuffix}`;
    router.prefetch(targetMenuUrl);

    const loadRestaurant = async () => {
      try {
        const res = await fetch(`/api/customer-restaurant?${apiParams.toString()}`);
        const data = await res.json();

        if (!isMounted) return;

        if (!res.ok) {
          setLoadError(data.error || "Restaurant or table not found");
          return;
        }

        if (data.restaurant?.name) {
          setRestaurantName(data.restaurant.name);
        }
        if (data.activeTable?.tableNumber != null) {
          setTableNumber(data.activeTable.tableNumber);
          try {
            sessionStorage.setItem(
              `qmenu_active_table_${restaurantId}`,
              JSON.stringify(data.activeTable)
            );
          } catch {
            // ignore storage errors
          }
        }

        animTimer = setTimeout(() => {
          if (isMounted) setIsFadingOut(true);
        }, 2400);

        navTimer = setTimeout(() => {
          if (isMounted) router.push(targetMenuUrl);
        }, 2900);
      } catch {
        if (isMounted) {
          setLoadError("Unable to connect to restaurant server.");
        }
      }
    };

    loadRestaurant();

    return () => {
      isMounted = false;
      if (animTimer) clearTimeout(animTimer);
      if (navTimer) clearTimeout(navTimer);
    };
  }, [router, restaurantId]);

  const nameParts = restaurantName.trim().split(/\s+/);
  const primaryName = nameParts[0] || restaurantName;
  const secondaryName = nameParts.slice(1).join(" ");

  if (loadError) {
    return (
      <div className="relative min-h-[100dvh] sm:min-h-full w-full bg-[#111111] flex flex-col items-center justify-center p-8 text-center text-white">
        <AlertCircle className="w-12 h-12 text-red-400 mb-4" />
        <h1 className="text-xl font-bold mb-2">Unable to Open Menu</h1>
        <p className="text-gray-400 text-sm mb-6">{loadError}</p>
        <button
          onClick={() => window.location.reload()}
          className="glass-btn-primary px-6 py-2.5 rounded-full font-semibold text-sm"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className={`relative min-h-[100dvh] sm:min-h-full w-full bg-[#111111] flex flex-col justify-between items-center py-10 transition-opacity duration-500 ${isFadingOut ? 'opacity-0' : 'opacity-100'}`}>
      {/* Background Image */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center" 
        style={{ backgroundImage: "url('https://images.unsplash.com/photo-1544148103-0773bf10d330?q=80&w=1000&auto=format&fit=crop')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/70 to-[#111111]/40"></div>
      </div>

      <style>{`
        .animate-reveal {
          animation: reveal 2.2s ease-in-out forwards;
          animation-delay: 0.3s;
          opacity: 0;
        }
        .animate-spoon {
          animation: spoonMove 2.2s ease-in-out forwards;
          animation-delay: 0.3s;
          opacity: 0;
        }
        @keyframes reveal {
          0% { clip-path: inset(0 100% 0 0); opacity: 1; }
          100% { clip-path: inset(0 0 0 0); opacity: 1; }
        }
        @keyframes spoonMove {
          0% { left: 0%; opacity: 1; transform: translate(-50%, -50%) rotate(0deg); }
          50% { transform: translate(-50%, -50%) rotate(15deg); }
          100% { left: 100%; opacity: 1; transform: translate(-50%, -50%) rotate(0deg); }
        }
      `}</style>

      {/* Top Section: Restaurant Logo & Name */}
      <div className="relative z-10 w-full px-8 text-center mt-12 animate-in fade-in slide-in-from-top-4 duration-700">
        <div className="w-16 h-16 bg-[#1e1e1e]/60 border border-[#eec777] rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-md shadow-[0_0_15px_rgba(238,199,119,0.2)]">
           <Utensils className="w-7 h-7 text-[#eec777]" />
        </div>
        <h1 className="text-3xl font-bold text-white tracking-[0.15em] uppercase mb-1 drop-shadow-md">
          {primaryName}
        </h1>
        {secondaryName && (
          <h2 className="text-xl font-light text-[#eec777] tracking-[0.2em] uppercase">
            {secondaryName}
          </h2>
        )}
        {tableNumber != null && (
          <p className="text-xs text-gray-300 tracking-[0.2em] uppercase mt-3">
            Table {tableNumber}
          </p>
        )}
      </div>

      {/* Middle Section: Discover */}
      <div className="relative z-10 px-8 text-center flex-grow flex flex-col justify-center mb-8 animate-in fade-in duration-1000 delay-300">
        <h3 className="text-4xl font-sans text-white font-bold mb-4 leading-tight tracking-widest drop-shadow-lg">
          DISCOVER.<br/>RESERVE.<br/>ENJOY.
        </h3>
      </div>

      {/* Bottom Section: Animation & Powered By */}
      <div className="relative z-10 flex flex-col items-center w-full pb-4">
        
        {/* The Text & Spoon Animation */}
        <div className="relative w-[200px] h-[40px] mb-8">
          {/* Text that gets revealed */}
          <div className="absolute inset-0 flex items-center justify-center animate-reveal">
            <span className="text-gray-200 font-medium tracking-[0.2em] text-sm uppercase whitespace-nowrap">Explore Meals</span>
          </div>
          {/* Spoon moving */}
          <div className="absolute top-1/2 animate-spoon">
            <div className="w-10 h-10 bg-[#1e1e1e]/90 backdrop-blur-md rounded-full border border-[#333] flex items-center justify-center shadow-lg">
              <Utensils className="w-5 h-5 text-[#eec777]" />
            </div>
          </div>
        </div>

        {/* Powered By */}
        <div className="animate-in fade-in duration-1000 delay-500">
          <p className="text-[#666] text-[10px] font-medium tracking-[0.2em] uppercase">
            Powered by <span className="font-bold text-[#888]">group TechNova</span>
          </p>
        </div>
      </div>
    </div>
  );
}
