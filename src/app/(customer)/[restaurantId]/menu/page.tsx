"use client";

import Link from "next/link";
import { UserPlus, Globe, Search, ShoppingBag, Plus, Grid2X2, X, Minus } from "lucide-react";
import { useCart } from "../../CartContext";
import { useState } from "react";

interface Portion {
  name: string;
  price: number;
}

interface MenuItem {
  id: number;
  title: string;
  description: string;
  category: string;
  portions: Portion[];
  image: string;
}

const ALL_ITEMS: MenuItem[] = [
  {
    id: 1,
    title: "Chicken Cheese Kottu",
    description: "Roasted chicken, melted cheese, vegetables, and chopped roti mixed with Sri Lankan spices. A classic favorite with a cheesy twist.",
    category: "Kottu & Roti",
    portions: [
      { name: "Regular", price: 1200.00 },
      { name: "Large", price: 1600.00 }
    ],
    image: "https://images.unsplash.com/photo-1634789505298-6cecb52b31a8?q=80&w=600&auto=format&fit=crop"
  },
  {
    id: 2,
    title: "Seafood Fried Rice",
    description: "Basmati rice stir-fried with fresh prawns, cuttlefish, egg, and fresh vegetables seasoned with soy and chili.",
    category: "Signature Dishes",
    portions: [
      { name: "Regular", price: 1500.00 },
      { name: "Family Pack", price: 2800.00 }
    ],
    image: "https://images.unsplash.com/photo-1603133872878-f1f510200840?q=80&w=600&auto=format&fit=crop"
  },
  {
    id: 3,
    title: "Rice and Curry (Chicken)",
    description: "Authentic Sri Lankan meal with red or white rice served with spicy chicken curry, creamy dhal, mallum, and crispy papadam.",
    category: "Rice & Curry",
    portions: [
      { name: "Standard", price: 850.00 }
    ],
    image: "https://images.unsplash.com/photo-1596797038530-2c107229654b?q=80&w=600&auto=format&fit=crop"
  },
  {
    id: 4,
    title: "Hot Butter Cuttlefish (HBC)",
    description: "Crispy fried cuttlefish tossed in a sweet, spicy, and buttery sauce with spring onions and chili flakes. The ultimate appetizer.",
    category: "Signature Dishes",
    portions: [
      { name: "Small", price: 1800.00 },
      { name: "Large", price: 3200.00 }
    ],
    image: "https://images.unsplash.com/photo-1599084993091-1cb5c0721cc6?q=80&w=600&auto=format&fit=crop"
  },
  {
    id: 5,
    title: "Chicken Dum Biryani",
    description: "Fragrant basmati rice slow-cooked with marinated chicken and aromatic spices, served with raita and boiled egg.",
    category: "Rice & Curry",
    portions: [
      { name: "Regular", price: 1300.00 },
      { name: "Sawan (For 4)", price: 4800.00 }
    ],
    image: "https://images.unsplash.com/photo-1589302168068-964664d93cb0?q=80&w=600&auto=format&fit=crop"
  },
  {
    id: 6,
    title: "String Hoppers Set",
    description: "15 pieces of soft string hoppers served with creamy potato curry (Kiri Hodi) and spicy coconut sambol.",
    category: "Signature Dishes",
    portions: [
      { name: "Standard", price: 650.00 }
    ],
    image: "https://images.unsplash.com/photo-1626804475297-41609ea064eb?q=80&w=600&auto=format&fit=crop"
  },
  {
    id: 7,
    title: "Beef Curry & Roast Paan",
    description: "Wood-fired crispy roast paan paired with a rich, dark, and deeply spiced traditional beef curry.",
    category: "Signature Dishes",
    portions: [
      { name: "Standard", price: 1100.00 }
    ],
    image: "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?q=80&w=600&auto=format&fit=crop"
  },
  {
    id: 8,
    title: "Crispy Egg Hopper",
    description: "A bowl-shaped thin crispy pancake made from fermented rice flour and coconut milk, baked with a soft egg in the center.",
    category: "Kottu & Roti",
    portions: [
      { name: "Per Piece", price: 150.00 }
    ],
    image: "https://images.unsplash.com/photo-1625937759405-021b339d3cce?q=80&w=600&auto=format&fit=crop"
  },
  {
    id: 9,
    title: "Nasi Goreng",
    description: "Indonesian style fried rice packed with chicken, prawns, and vegetables, topped with a perfect sunny-side-up egg and chicken satay.",
    category: "Signature Dishes",
    portions: [
      { name: "Regular", price: 1650.00 }
    ],
    image: "https://images.unsplash.com/photo-1603133872878-f1f510200840?q=80&w=600&auto=format&fit=crop"
  },
  {
    id: 10,
    title: "Devilled Pork",
    description: "Tender chunks of pork stir-fried with capsicum, tomatoes, and onions in a fiery, sweet and sour chili sauce.",
    category: "Signature Dishes",
    portions: [
      { name: "Regular", price: 1400.00 },
      { name: "Large", price: 2600.00 }
    ],
    image: "https://images.unsplash.com/photo-1544025162-811114215b80?q=80&w=600&auto=format&fit=crop"
  }
];

const CATEGORIES = ["All", "Signature Dishes", "Rice & Curry", "Kottu & Roti"];

export default function MenuPage() {
  const { addToCart, cart } = useCart();
  const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0);

  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedMeal, setSelectedMeal] = useState<MenuItem | null>(null);
  
  // Search state
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Modal state
  const [selectedPortionIdx, setSelectedPortionIdx] = useState(0);
  const [modalQuantity, setModalQuantity] = useState(1);

  const filteredItems = ALL_ITEMS.filter(item => {
    const matchesCategory = activeCategory === "All" || item.category === activeCategory;
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const openModal = (meal: MenuItem) => {
    setSelectedMeal(meal);
    setSelectedPortionIdx(0);
    setModalQuantity(1);
  };

  const closeModal = () => {
    setSelectedMeal(null);
  };

  const handleAddToCart = () => {
    if (!selectedMeal) return;
    const portion = selectedMeal.portions[selectedPortionIdx];
    
    // Add to cart with specific portion logic
    for (let i = 0; i < modalQuantity; i++) {
      addToCart({
        id: parseInt(`${selectedMeal.id}${selectedPortionIdx}`), // unique id for portion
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
          <div className="w-10 h-10 bg-[#eec777] rounded-full flex items-center justify-center">
            {/* Pizza Slice Icon placeholder */}
            <span className="text-xl">🍕</span>
          </div>
          <div>
            <p className="text-gray-400 text-xs">Good Evening</p>
            <span className="font-bold text-sm">Colombo Bistro</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/auth/signin" className="p-2 -m-2">
            <UserPlus className="w-6 h-6 text-gray-400 hover:text-white transition-colors" />
          </Link>
          <div className="flex items-center gap-1 bg-[#1e1e1e] px-4 py-2 ml-2 rounded-full border border-[#333] text-sm font-medium">
            <Globe className="w-4 h-4 text-gray-400" />
            <span>EN</span>
          </div>
        </div>
      </div>

      {/* Sub Navigation (Table, Search, Cart) */}
      <div className="px-4 py-4">
        {!isSearchActive ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 bg-[#1e1e1e] px-4 py-2.5 rounded-full border border-[#333]">
              <Grid2X2 className="w-4 h-4 text-[#eec777]" />
              <span className="font-semibold text-sm text-gray-300">Table 12</span>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => setIsSearchActive(true)} className="w-11 h-11 rounded-full border border-[#333] bg-[#1e1e1e] flex items-center justify-center active:bg-[#333] transition-colors">
                <Search className="w-5 h-5 text-gray-400" />
              </button>
              <Link href="/le-bistro/cart" className="w-11 h-11 rounded-full bg-[#eec777] flex items-center justify-center relative active:bg-[#d5b062] transition-colors">
                <ShoppingBag className="w-5 h-5 text-black" />
                {cartItemCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5 rounded-full border-2 border-[#111111] flex items-center justify-center">
                    {cartItemCount}
                  </span>
                )}
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 w-full animate-in fade-in slide-in-from-right-4 duration-200">
            <div className="flex-grow flex items-center bg-[#1e1e1e] rounded-full border border-[#eec777] px-4 py-2.5 shadow-[0_0_10px_rgba(238,199,119,0.1)]">
              <Search className="w-5 h-5 text-[#eec777] mr-2" />
              <input 
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search meals..."
                className="bg-transparent border-none outline-none text-sm text-white w-full placeholder-gray-500"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery("")} className="p-1 -m-1">
                  <X className="w-4 h-4 text-gray-400" />
                </button>
              )}
            </div>
            <button 
              onClick={() => { setIsSearchActive(false); setSearchQuery(""); }} 
              className="text-sm font-medium text-gray-400 p-2 -m-2 active:text-white transition-colors"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      <div className="px-4 py-2">
        {/* Promotional Banner */}
        <div className="relative rounded-2xl overflow-hidden mb-6 h-44 border border-[#333]">
          <img src="https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=600&auto=format&fit=crop" className="w-full h-full object-cover opacity-80" alt="Food Offer" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-transparent p-5 flex flex-col justify-between">
            <span className="bg-[#eec777] text-black text-xs font-bold px-3 py-1.5 rounded w-max uppercase tracking-wider">
              Special Offer
            </span>
            <div>
              <h2 className="text-white text-2xl font-bold leading-tight mb-2">Spend Rs. 3000<br/>save Rs. 500</h2>
              <button className="bg-transparent text-[#eec777] border border-[#eec777] font-medium text-sm px-5 py-2 rounded-full inline-flex items-center gap-1 active:bg-[#eec777] active:text-black transition-colors">
                Browse offer <span>→</span>
              </button>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide mb-6">
          {CATEGORIES.map(category => (
            <button 
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`whitespace-nowrap px-6 py-2.5 rounded-full text-sm font-medium transition-colors ${
                activeCategory === category 
                  ? 'bg-[#eec777] text-black shadow-sm' 
                  : 'bg-[#1e1e1e] text-gray-400 border border-[#333] active:bg-[#333]'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Section Title */}
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold">{activeCategory === "All" ? "Full Menu" : activeCategory}</h3>
          {activeCategory !== "All" && (
            <button onClick={() => setActiveCategory("All")} className="text-sm text-[#eec777] font-medium p-2 -mr-2 active:opacity-70">View All</button>
          )}
        </div>

        {/* Menu List */}
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-16 h-16 bg-[#1e1e1e] rounded-full flex items-center justify-center mb-4">
              <Search className="w-8 h-8 text-gray-500" />
            </div>
            <h3 className="text-lg font-bold text-gray-200 mb-2">No meals found</h3>
            <p className="text-gray-400 text-sm max-w-[250px]">
              We couldn't find anything matching "{searchQuery}". Try searching for something else.
            </p>
            <button 
              onClick={() => {
                setSearchQuery("");
                setActiveCategory("All");
              }} 
              className="mt-6 text-[#eec777] font-medium border border-[#eec777] px-6 py-2 rounded-full"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {filteredItems.map((item) => (
              <div 
                key={item.id} 
                onClick={() => openModal(item)}
                className="flex flex-col bg-[#1e1e1e] rounded-2xl border border-[#333] cursor-pointer active:scale-95 transition-transform duration-200 overflow-hidden"
              >
                {/* Product Image */}
                <div className="relative aspect-square w-full">
                  <img src={item.image} alt={item.title} className="w-full h-full object-cover opacity-90" />
                  
                  {/* Price Badge on Image */}
                  <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-md px-2.5 py-1 rounded-lg border border-[#333]">
                    <span className="font-bold text-[#eec777] text-xs">
                      Rs. {item.portions[0].price.toFixed(0)}
                    </span>
                  </div>
                </div>
                
                {/* Product Info */}
                <div className="p-3">
                  <h4 className="font-bold text-sm leading-tight text-gray-100 text-center line-clamp-2">{item.title}</h4>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        @keyframes slideUpSmooth {
          0% { transform: translateY(100%); }
          100% { transform: translateY(0); }
        }
        @keyframes fadeInSmooth {
          0% { opacity: 0; backdrop-filter: blur(0px); }
          100% { opacity: 1; backdrop-filter: blur(12px); }
        }
        .animate-modal-slide {
          animation: slideUpSmooth 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-backdrop-fade {
          animation: fadeInSmooth 0.3s ease-out forwards;
        }
      `}</style>

      {/* Meal Detail Modal */}
      {selectedMeal && (
        <div className="fixed inset-0 z-[100] bg-black/50 flex justify-center items-end animate-backdrop-fade" onClick={closeModal}>
          <div 
            className="bg-[#111111] w-full max-w-[400px] max-h-[85vh] rounded-t-3xl border-t border-l border-r border-[#333] flex flex-col relative animate-modal-slide shadow-[0_-10px_40px_rgba(0,0,0,0.5)]"
            onClick={(e) => e.stopPropagation()} // Prevent clicking inside modal from closing it
          >
            
            <button 
              onClick={closeModal}
              className="absolute top-4 right-4 w-10 h-10 bg-black/60 backdrop-blur-md rounded-full flex items-center justify-center text-white z-10 active:bg-black/80"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Image Header */}
            <div className="h-48 w-full flex-shrink-0 relative">
              <img src={selectedMeal.image} alt={selectedMeal.title} className="w-full h-full object-cover rounded-t-3xl" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111111] to-transparent"></div>
            </div>

            {/* Modal Body */}
            <div className="px-6 py-4 flex-grow overflow-y-auto scrollbar-hide">
              <h2 className="text-2xl font-bold text-white mb-2">{selectedMeal.title}</h2>
              <p className="text-gray-400 text-[15px] leading-relaxed mb-6">
                {selectedMeal.description}
              </p>

              {/* Portions */}
              <div className="mb-4">
                <h3 className="font-bold text-gray-200 mb-3">Select Portion</h3>
                <div className="flex flex-col gap-3">
                  {selectedMeal.portions.map((portion, idx) => (
                    <label 
                      key={idx}
                      className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-colors ${
                        selectedPortionIdx === idx 
                          ? 'border-[#eec777] bg-[#eec777]/10' 
                          : 'border-[#333] bg-[#1a1a1a] active:bg-[#252525]'
                      }`}
                      onClick={() => setSelectedPortionIdx(idx)}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${selectedPortionIdx === idx ? 'border-[#eec777]' : 'border-gray-500'}`}>
                          {selectedPortionIdx === idx && <div className="w-2.5 h-2.5 rounded-full bg-[#eec777]"></div>}
                        </div>
                        <span className="font-medium text-gray-100 text-[15px]">{portion.name}</span>
                      </div>
                      <span className="font-bold text-[#eec777] text-[15px]">Rs. {portion.price.toFixed(2)}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-5 border-t border-[#333] bg-[#111111] pb-8">
              <div className="flex items-center gap-4">
                {/* Quantity Selector */}
                <div className="flex items-center justify-between bg-[#1e1e1e] border border-[#333] rounded-full px-2 py-2 w-[120px]">
                  <button 
                    onClick={() => setModalQuantity(Math.max(1, modalQuantity - 1))}
                    className="w-10 h-10 flex items-center justify-center text-gray-400 active:text-white active:bg-[#333] rounded-full transition-colors"
                  >
                    <Minus className="w-5 h-5" />
                  </button>
                  <span className="font-bold text-white text-[15px]">{modalQuantity}</span>
                  <button 
                    onClick={() => setModalQuantity(modalQuantity + 1)}
                    className="w-10 h-10 flex items-center justify-center text-gray-400 active:text-white active:bg-[#333] rounded-full transition-colors"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>

                {/* Add to Cart Button */}
                <button 
                  onClick={handleAddToCart}
                  className="flex-grow bg-[#eec777] active:bg-[#d5b062] text-black font-bold py-4 rounded-full flex items-center justify-between px-6 transition-colors"
                >
                  <span className="text-[15px]">Add to Cart</span>
                  <span className="text-[15px]">Rs. {(selectedMeal.portions[selectedPortionIdx].price * modalQuantity).toFixed(2)}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
