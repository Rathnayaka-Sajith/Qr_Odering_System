import { Sparkles } from "lucide-react";

interface CategoryFilterProps {
  categories: string[];
  activeCategory: string;
  onSelect: (category: string) => void;
  onOpenAI: () => void;
}

export function CategoryFilter({ categories, activeCategory, onSelect, onOpenAI }: CategoryFilterProps) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide mb-6 relative z-10">
      {/* Premium Spinning Border Glow AI Button */}
      <div className="relative p-[1.5px] rounded-full overflow-hidden group flex-shrink-0 cursor-pointer active:scale-95 transition-transform touch-manipulation">
        {/* Spinning Conic Gradient */}
        <div className="absolute top-1/2 left-1/2 w-[300%] aspect-square -translate-x-1/2 -translate-y-1/2 animate-[spin_6s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#1e1e1e_0%,#eec777_50%,#1e1e1e_100%)] opacity-80 group-hover:opacity-100 transition-opacity duration-300"></div>
        
        {/* Inner Button Content */}
        <button 
          type="button"
          onClick={onOpenAI}
          className="relative w-full h-full bg-[#1e1e1e] rounded-full px-6 py-2.5 flex items-center gap-2 text-[#eec777] font-medium text-sm z-10 hover:bg-[#252525] transition-colors"
        >
          <Sparkles className="w-4 h-4 text-[#eec777]" />
          <span>AI Assistant</span>
        </button>
      </div>

      {categories.map(category => (
        <button 
          key={category}
          type="button"
          onClick={() => onSelect(category)}
          className={`whitespace-nowrap px-6 py-2.5 rounded-full text-sm font-medium transition-all duration-200 cursor-pointer touch-manipulation ${
            activeCategory === category 
              ? 'bg-[#eec777] text-black shadow-md scale-105' 
              : 'bg-[#1e1e1e] text-gray-400 border border-[#333] hover:bg-[#2a2a2a] active:bg-[#333] active:scale-95'
          }`}
        >
          {category}
        </button>
      ))}
    </div>
  );
}
