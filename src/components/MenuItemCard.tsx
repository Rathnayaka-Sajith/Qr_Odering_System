import Image from "next/image";
import { MenuItem } from "@/lib/data";

interface MenuItemCardProps {
  item: MenuItem;
  onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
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
      </div>
      
      {/* Product Info - Two lines: Name and Price */}
      <div className="p-3 flex flex-col">
        <h4 className="font-bold text-sm leading-tight text-gray-100 truncate">{item.title}</h4>
        <span className="text-[#eec777] font-bold text-sm mt-1">
          Rs. {item.portions[0].price.toFixed(0)}
        </span>
      </div>
    </div>
  );
}
