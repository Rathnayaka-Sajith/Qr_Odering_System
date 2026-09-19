import Image from "next/image";
import { MenuItem } from "@/lib/data";

interface MenuItemCardProps {
  item: MenuItem;
  onClick: () => void;
}

export function MenuItemCard({ item, onClick }: MenuItemCardProps) {
  return (
    <div 
      onClick={onClick}
      className="flex flex-col bg-[#1e1e1e] rounded-2xl border border-[#333] cursor-pointer active:scale-95 transition-transform duration-200 overflow-hidden touch-manipulation relative z-10"
    >
      {/* Product Image */}
      <div className="relative aspect-square w-full">
        {/* Using unoptimized for external URLs or broken images to fallback gracefully like standard img tag */}
        <Image 
          src={item.image} 
          alt={item.title}
          fill
          sizes="(max-width: 768px) 50vw, 33vw"
          className="object-cover opacity-90"
          unoptimized
        />
        
        {/* Price Badge on Image */}
        <div className="absolute top-2 right-2 bg-black/80 backdrop-blur-md px-2.5 py-1 rounded-lg border border-[#333] z-10">
          <span className="font-bold text-[#eec777] text-xs">
            Rs. {item.portions[0].price.toFixed(0)}
          </span>
        </div>
      </div>
      
      {/* Product Info */}
      <div className="p-3">
        <h4 className="font-bold text-sm leading-tight text-gray-100 line-clamp-2">{item.title}</h4>
      </div>
    </div>
  );
}
