interface CategoryFilterProps {
  categories: string[];
  activeCategory: string;
  onSelect: (category: string) => void;
}

/**
 * Horizontal scrollable pill bar for filtering menu items by category.
 */
export function CategoryFilter({ categories, activeCategory, onSelect }: CategoryFilterProps) {
  return (
    <div className="flex gap-2.5 overflow-x-auto py-1 scrollbar-hide mb-6 relative z-10">
      {categories.map((category, index) => (
        <button 
          key={category}
          type="button"
          onClick={() => onSelect(category)}
          className={`whitespace-nowrap px-6 py-2.5 rounded-full text-sm cursor-pointer touch-manipulation ${index === 0 ? 'ml-0.5' : ''} ${index === categories.length - 1 ? 'mr-0.5' : ''} ${
            activeCategory === category 
              ? 'glass-btn-primary is-active font-bold' 
              : 'glass-btn-primary font-medium'
          }`}
        >
          {category}
        </button>
      ))}
    </div>
  );
}
