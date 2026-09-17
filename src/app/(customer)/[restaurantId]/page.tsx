import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";

export default function WelcomePage({ params }: { params: { restaurantId: string } }) {
  return (
    <div className="relative h-full w-full bg-black flex flex-col justify-between">
      {/* Background Image Placeholder */}
      <div 
        className="absolute inset-0 z-0 opacity-60 bg-cover bg-center" 
        style={{ backgroundImage: "url('https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=1000&auto=format&fit=crop')" }}
      ></div>

      {/* Top section with Logo Icon */}
      <div className="z-10 w-full flex justify-center pt-24">
        <div className="bg-white rounded-full p-4 shadow-lg flex items-center justify-center">
          <UtensilsCrossed className="w-8 h-8 text-[#e66a35]" />
        </div>
      </div>

      {/* Bottom section with Welcome Text & Button */}
      <div className="z-10 px-6 pb-12 flex flex-col items-center text-center">
        <h1 className="text-4xl font-serif text-white font-bold mb-4">
          Welcome to Le Bistro
        </h1>
        <p className="text-gray-200 text-lg mb-10 max-w-sm">
          Experience our menu, crafted with care and flavor
        </p>
        
        <Link 
          href={`/le-bistro/menu`}
          className="w-full max-w-md bg-[#e66a35] hover:bg-[#d55822] text-white font-semibold py-4 rounded-3xl transition-colors text-lg text-center"
        >
          See menu
        </Link>
      </div>
    </div>
  );
}
