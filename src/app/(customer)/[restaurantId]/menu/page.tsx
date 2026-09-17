"use client";

import Link from "next/link";
import { UserPlus, Globe, Search, ShoppingBag, Plus, Grid2X2 } from "lucide-react";
import { useCart } from "../../CartContext";

export default function MenuPage() {
  const { addToCart, cart } = useCart();
  const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0);

  const menuItems = [
    {
      id: 1,
      title: "Chicken Cheese Kottu",
      description: "Roasted chicken, melted cheese, vegetables, and chopped roti mixed with Sri Lankan spices...",
      price: "1200.00",
      rating: "4.8",
      reviews: "150+",
      image: "https://images.unsplash.com/photo-1634789505298-6cecb52b31a8?q=80&w=200&auto=format&fit=crop"
    },
    {
      id: 2,
      title: "Seafood Fried Rice",
      description: "Basmati rice stir-fried with prawns, cuttlefish, egg, and fresh vegetables...",
      price: "1500.00",
      rating: "4.6",
      reviews: "85+",
      image: "https://images.unsplash.com/photo-1603133872878-f1f510200840?q=80&w=200&auto=format&fit=crop"
    },
    {
      id: 3,
      title: "Rice and Curry (Chicken)",
      description: "Authentic Sri Lankan rice with chicken curry, dhal, mallum, and papadam...",
      price: "850.00",
      rating: "4.9",
      reviews: "210+",
      image: "https://images.unsplash.com/photo-1596797038530-2c107229654b?q=80&w=200&auto=format&fit=crop"
    }
  ];

  return (
    <div className="min-h-full bg-white pb-24 font-sans text-gray-900">
      {/* Top Navigation */}
      <div className="px-4 pt-4 pb-2 flex items-center justify-between bg-[#f4effc]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#ffb822] rounded-full flex items-center justify-center">
            {/* Pizza Slice Icon placeholder */}
            <span className="text-xl">🍕</span>
          </div>
          <span className="font-bold text-lg">Colombo Bistro</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/auth/signin">
            <UserPlus className="w-6 h-6 text-gray-700 hover:text-gray-900 transition-colors" />
          </Link>
          <div className="flex items-center gap-1 bg-white px-3 py-1.5 rounded-full shadow-sm text-sm font-medium">
            <Globe className="w-4 h-4" />
            <span>EN</span>
          </div>
        </div>
      </div>

      {/* Sub Navigation (Table, Search, Cart) */}
      <div className="px-4 py-4 flex items-center justify-between border-b border-gray-100">
        <div className="flex items-center gap-2 bg-[#f4effc] px-4 py-2 rounded-full">
          <Grid2X2 className="w-4 h-4 text-gray-700" />
          <span className="font-semibold text-sm">Table 12</span>
        </div>
        <div className="flex items-center gap-3">
          <button className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center">
            <Search className="w-5 h-5 text-gray-600" />
          </button>
          <Link href="/le-bistro/cart" className="w-10 h-10 rounded-full bg-[#49278a] flex items-center justify-center relative">
            <ShoppingBag className="w-5 h-5 text-white" />
            {cartItemCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
                {cartItemCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      <div className="px-4 py-4">
        {/* Promotional Banner */}
        <div className="relative rounded-xl overflow-hidden mb-6 h-40">
          <img src="https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=600&auto=format&fit=crop" className="w-full h-full object-cover" alt="Food Offer" />
          <div className="absolute inset-0 bg-black/40 p-4 flex flex-col justify-between">
            <span className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded w-max">
              Weekend Special Offer
            </span>
            <div>
              <h2 className="text-white text-2xl font-bold leading-tight mb-2">Spend Rs. 3000<br/>save Rs. 500</h2>
              <button className="bg-white text-[#49278a] font-medium text-sm px-4 py-2 rounded-full inline-flex items-center gap-1">
                Browse offer <span>→</span>
              </button>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide mb-6">
          <button className="whitespace-nowrap px-4 py-2 bg-gray-100 rounded-full text-sm font-medium">Signature Dishes</button>
          <button className="whitespace-nowrap px-4 py-2 bg-gray-50 rounded-full text-sm font-medium text-gray-500 border border-gray-100">Rice & Curry</button>
          <button className="whitespace-nowrap px-4 py-2 bg-gray-50 rounded-full text-sm font-medium text-gray-500 border border-gray-100">Kottu & Roti</button>
        </div>

        {/* Section Title */}
        <h3 className="text-xl font-bold mb-4">Signature Dishes</h3>

        {/* Menu List */}
        <div className="flex flex-col gap-6">
          {menuItems.map((item) => (
            <div key={item.id} className="flex gap-4">
              {/* Product Image */}
              <div className="relative w-32 h-32 flex-shrink-0">
                <img src={item.image} alt={item.title} className="w-full h-full object-cover rounded-xl" />
                <div className="absolute bottom-1 left-1 bg-white px-2 py-0.5 rounded-full flex items-center gap-1 text-xs font-bold shadow-sm">
                  <span>{item.rating}</span>
                  <span className="text-yellow-400">★</span>
                  <span className="text-gray-400 text-[10px]">({item.reviews})</span>
                </div>
              </div>
              
              {/* Product Info */}
              <div className="flex flex-col justify-between py-1 flex-grow">
                <div>
                  <h4 className="font-bold text-[15px] leading-tight mb-1">{item.title}</h4>
                  <p className="text-gray-400 text-xs line-clamp-2 leading-relaxed">{item.description}</p>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="font-semibold text-[#49278a]">Rs. {item.price}</span>
                  <button 
                    onClick={() => addToCart({ id: item.id, title: item.title, price: parseFloat(item.price), image: item.image })}
                    className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200"
                  >
                    <Plus className="w-4 h-4 text-gray-600" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
