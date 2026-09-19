"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Utensils } from "lucide-react";

export default function WelcomePage() {
  const router = useRouter();
  const params = useParams();
  const restaurantId = params.restaurantId as string;
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    if (!restaurantId) return;
    
    // Start prefetching the menu page for an instant transition
    router.prefetch(`/${restaurantId}/menu`);

    // Trigger the fade-out effect slightly before navigation
    const animTimer = setTimeout(() => {
      setIsFadingOut(true);
    }, 2700);

    // Auto-redirect to menu
    const navTimer = setTimeout(() => {
      router.push(`/${restaurantId}/menu`);
    }, 3200);

    return () => {
      clearTimeout(animTimer);
      clearTimeout(navTimer);
    };
  }, [router, restaurantId]);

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
          Colombo
        </h1>
        <h2 className="text-xl font-light text-[#eec777] tracking-[0.2em] uppercase">
          Bistro
        </h2>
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
