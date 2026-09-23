import { Sparkles } from "lucide-react";

interface CategoryFilterProps {
  categories: string[];
  activeCategory: string;
  onSelect: (category: string) => void;
}

export function CategoryFilter({ categories, activeCategory, onSelect }: CategoryFilterProps) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide mb-6 relative z-10">


      {categories.map((category, index) => (
        <button 
          key={category}
          type="button"
          onClick={() => onSelect(category)}
          className={`whitespace-nowrap px-6 py-2.5 rounded-full text-sm font-medium transition-all duration-200 cursor-pointer touch-manipulation ${index === 0 ? 'ml-1' : ''} ${index === categories.length - 1 ? 'mr-1' : ''} ${
            activeCategory === category 
              ? 'bg-[#eec777] text-black shadow-md' 
              : 'bg-[#1e1e1e] text-gray-400 border border-[#333] hover:bg-[#2a2a2a] active:bg-[#333] active:scale-95'
          }`}
        >
          {category}
        </button>
      ))}
    </div>
  );
}
