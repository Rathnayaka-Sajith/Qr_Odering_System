import Image from "next/image";
import { Plus } from "lucide-react";
import { MenuItem } from "@/lib/data";

interface MenuItemCardProps {
  item: MenuItem;
  onClick: () => void;
}

export function MenuItemCard({ item, onClick }: MenuItemCardProps) {
  return (
    <div 
      onClick={onClick}
      className="flex gap-4 bg-[#1e1e1e] p-3 rounded-2xl border border-[#333] cursor-pointer active:bg-[#252525] transition-colors touch-manipulation relative z-10"
    >
      {/* Product Image */}
      <div className="relative w-28 h-28 flex-shrink-0">
        <Image 
          src={item.image} 
          alt={item.title}
          fill 
          sizes="(max-width: 768px) 112px, 112px"
          className="object-cover rounded-xl opacity-90" 
        />
      </div>
      
      {/* Product Info */}
      <div className="flex flex-col justify-between py-1 flex-grow">
        <div>
          <h4 className="font-bold text-sm leading-tight mb-1 text-gray-100">{item.title}</h4>
          <p className="text-gray-400 text-xs line-clamp-2 leading-relaxed">{item.description}</p>
        </div>
        <div className="flex items-center justify-between mt-2">
          <span className="font-semibold text-[#eec777] text-sm">
            Rs. {item.portions[0].price.toFixed(2)}
          </span>
          <div className="w-9 h-9 rounded-full bg-[#333] flex items-center justify-center text-white pointer-events-none transition-transform active:scale-95">
            <Plus className="w-5 h-5" />
          </div>
        </div>
      </div>
    </div>
  );
}
