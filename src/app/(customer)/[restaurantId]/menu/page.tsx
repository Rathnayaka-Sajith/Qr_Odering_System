"use client";

import Link from "next/link";
import { UserPlus, Globe, Search, ShoppingBag, Grid2X2 } from "lucide-react";
import { useCart } from "../../CartContext";
import { useState } from "react";
import { MenuItem, ALL_ITEMS, CATEGORIES } from "@/lib/data";
import { MenuItemCard } from "@/components/MenuItemCard";
import { CategoryFilter } from "@/components/CategoryFilter";
import { ProductModal } from "@/components/ProductModal";
import { PromoCarousel } from "@/components/PromoCarousel";
import { AIAssistantModal } from "@/components/AIAssistantModal";

export default function MenuPage() {
  const { addToCart, cart } = useCart();
  const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0);

  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedMeal, setSelectedMeal] = useState<MenuItem | null>(null);
  
  // AI Modal state
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  
  // Product Modal state
  const [selectedPortionIdx, setSelectedPortionIdx] = useState(0);
  const [modalQuantity, setModalQuantity] = useState(1);

  const filteredItems = activeCategory === "All" 
    ? ALL_ITEMS 
    : ALL_ITEMS.filter(item => item.category === activeCategory);

  const openModal = (meal: MenuItem) => {
    setSelectedMeal(meal);
    setSelectedPortionIdx(0);
    setModalQuantity(1);
  };

  const closeModal = () => {
    setSelectedMeal(null);
  };

  const handleAddToCart = (portionIdx: number, quantity: number) => {
    if (!selectedMeal) return;
    const portion = selectedMeal.portions[portionIdx];
    
    // Add to cart with specific portion logic
    for (let i = 0; i < quantity; i++) {
      addToCart({
        id: parseInt(`${selectedMeal.id}${portionIdx}`), // unique id for portion
        title: `${selectedMeal.title} (${portion.name})`,
        price: portion.price,
        image: selectedMeal.image
      });
    }
    closeModal();
  };

  return (
    <div className="min-h-full bg-[#111111] pb-24 font-sans text-white relative">
      {/* Top Navigation */}
      <div className="px-4 pt-6 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#eec777] rounded-full flex items-center justify-center shadow-lg shadow-[#eec777]/20">
            <span className="text-xl">🍕</span>
          </div>
          <div>
            <p className="text-gray-400 text-xs font-medium">Good Evening</p>
            <span className="font-bold text-sm tracking-wide">Colombo Bistro</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/auth/signin" className="p-2 -m-2 active:scale-95 transition-transform">
            <UserPlus className="w-6 h-6 text-gray-400 hover:text-white transition-colors" />
          </Link>
          <div className="flex items-center gap-1 bg-[#1e1e1e] px-4 py-2 ml-2 rounded-full border border-[#333] text-sm font-medium cursor-pointer active:scale-95 transition-transform">
            <Globe className="w-4 h-4 text-gray-400" />
            <span>EN</span>
          </div>
        </div>
      </div>

      {/* Sub Navigation (Table, Search, Cart) */}
      <div className="px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2 bg-[#1e1e1e] px-4 py-2.5 rounded-full border border-[#333] shadow-inner">
          <Grid2X2 className="w-4 h-4 text-[#eec777]" />
          <span className="font-semibold text-sm text-gray-300">Table 12</span>
        </div>
        <div className="flex items-center gap-3">
          <button className="w-11 h-11 rounded-full border border-[#333] bg-[#1e1e1e] flex items-center justify-center active:scale-95 transition-transform shadow-md">
            <Search className="w-5 h-5 text-gray-400" />
          </button>
          <Link href="/le-bistro/cart" className="w-11 h-11 rounded-full bg-[#eec777] flex items-center justify-center relative active:scale-95 transition-transform shadow-lg shadow-[#eec777]/20">
            <ShoppingBag className="w-5 h-5 text-black" />
            {cartItemCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5 rounded-full border-2 border-[#111111] flex items-center justify-center animate-in zoom-in duration-300">
                {cartItemCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      <div className="px-4 py-2">
        {/* Auto-Rolling Promotional Banner */}
        <PromoCarousel />

        {/* Categories */}
        <CategoryFilter 
          categories={CATEGORIES} 
          activeCategory={activeCategory} 
          onSelect={setActiveCategory}
          onOpenAI={() => setIsAIModalOpen(true)}
        />

        {/* Section Title */}
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold tracking-tight">{activeCategory === "All" ? "Full Menu" : activeCategory}</h3>
          {activeCategory !== "All" && (
            <button onClick={() => setActiveCategory("All")} className="text-sm text-[#eec777] font-semibold p-2 -mr-2 active:scale-95 transition-transform">View All</button>
          )}
        </div>

        {/* Menu List */}
        <div className="flex flex-col gap-4">
          {filteredItems.map((item) => (
            <MenuItemCard 
              key={item.id} 
              item={item} 
              onClick={() => openModal(item)} 
            />
          ))}
        </div>
      </div>

      {/* AI Assistant Modal */}
      {isAIModalOpen && (
        <AIAssistantModal 
          onClose={() => setIsAIModalOpen(false)} 
          onSelectMeal={(meal) => openModal(meal)}
        />
      )}

      {/* Meal Detail Modal */}
      {selectedMeal && (
        <ProductModal 
          meal={selectedMeal}
          onClose={closeModal}
          onAddToCart={handleAddToCart}
          selectedPortionIdx={selectedPortionIdx}
          setSelectedPortionIdx={setSelectedPortionIdx}
          quantity={modalQuantity}
          setQuantity={setModalQuantity}
        />
      )}
    </div>
  );
}
