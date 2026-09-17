import Link from "next/link";
import { UtensilsCrossed, ChevronRight } from "lucide-react";

export default function WelcomePage({ params }: { params: { restaurantId: string } }) {
  return (
    <div className="relative h-full w-full bg-[#111111] flex flex-col justify-end">
      {/* Background Image with Dark Gradient Overlay */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center" 
        style={{ backgroundImage: "url('https://images.unsplash.com/photo-1544148103-0773bf10d330?q=80&w=1000&auto=format&fit=crop')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/80 to-transparent"></div>
      </div>

      {/* Content Section */}
      <div className="relative z-10 px-6 pb-12 flex flex-col items-start w-full">
        <h1 className="text-4xl font-sans text-white font-bold mb-4 leading-tight tracking-wide">
          DISCOVER.<br/>RESERVE.<br/>ENJOY.
        </h1>
        <p className="text-gray-400 text-sm mb-10 max-w-xs leading-relaxed">
          Find the best meals, order instantly from your table and enjoy exclusive dining experiences.
        </p>
        
        <Link 
          href={`/le-bistro/menu`}
          className="w-full bg-[#333333] hover:bg-[#444] border border-[#444] text-white rounded-full p-2 flex items-center justify-between transition-colors group"
        >
          <div className="w-12 h-12 rounded-full bg-[#eec777] flex items-center justify-center">
            <UtensilsCrossed className="w-5 h-5 text-black" />
          </div>
          <span className="font-semibold text-sm mr-auto ml-4">See Menu</span>
          <ChevronRight className="w-5 h-5 text-gray-400 mr-2 group-hover:text-white" />
        </Link>
      </div>
    </div>
  );
}
