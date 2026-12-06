"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { UserPlus, Globe, Search, ShoppingBag, Grid2X2, X, Loader2, AlertCircle } from "lucide-react";
import { useCart } from "../../CartContext";
import { useState, useEffect } from "react";
import { MenuItem, CATEGORIES } from "@/lib/data";
import type { MenuItem } from "@/lib/data";
import { useParams, useSearchParams } from "next/navigation";
import { tableSearch, type CustomerMenuItem } from "@/lib/customer-checkout";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";
import { MenuItemCard } from "@/components/MenuItemCard";
import { CategoryFilter } from "@/components/CategoryFilter";
import { ProductModal } from "@/components/ProductModal";
import { AIAssistantModal } from "@/components/AIAssistantModal";
import { DraggableFAB } from "@/components/DraggableFAB";
import { AnimatePresence } from "framer-motion";
import { useAIAssistant } from "@/context/AIAssistantContext";

export default function MenuPage() {
  const params = useParams();
  const restaurantId = (params.restaurantId as string) || "le-bistro";

  const { addToCart, cart } = useCart();
  const { restaurantId } = useParams<{ restaurantId: string }>();
  const params = useSearchParams();
  const query = tableSearch(params);
  const table = params.get('table');
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [restaurantName, setRestaurantName] = useState('');
  const [menuState, setMenuState] = useState<'loading' | 'ready' | 'error'>('loading');
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/customer-menu?restaurantId=${encodeURIComponent(restaurantId)}`, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Menu unavailable');
        const data = await response.json();
        if (controller.signal.aborted) return;
        setRestaurantName(data.name);
        setMenu(data.items.map((item: CustomerMenuItem, index: number) => ({
          ...item, id: index, databaseId: item.id,
          image: item.image || '/restaurant-logo.png',
          portions: [{ name: 'Regular', price: item.price }],
        })));
        setMenuState('ready');
      })
      .catch(() => { if (!controller.signal.aborted) setMenuState('error'); });
    return () => controller.abort();
  }, [restaurantId]);
  const categories = ['All', ...new Set(menu.map(item => item.category).filter(category => category !== 'All'))];
  const sharedAI = useAIAssistant();
  const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0);

  const [restaurantName, setRestaurantName] = useState("Colombo Bistro");
  const [tableNumber, setTableNumber] = useState<number | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<string[]>(CATEGORIES);
  const [isMenuLoading, setIsMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);

  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedMeal, setSelectedMeal] = useState<MenuItem | null>(null);
  
  // Dynamic greeting based on Sri Lanka Standard Time (Asia/Colombo)
  const [greeting, setGreeting] = useState("Good Evening");

  useEffect(() => {
    const updateGreeting = () => {
      try {
        const formatter = new Intl.DateTimeFormat("en-US", {
          timeZone: "Asia/Colombo",
          hour: "numeric",
          hourCycle: "h23",
        });
        const hour = parseInt(formatter.format(new Date()), 10);
        if (hour >= 5 && hour < 12) {
          setGreeting("Good Morning");
        } else if (hour >= 12 && hour < 17) {
          setGreeting("Good Afternoon");
        } else {
          setGreeting("Good Evening");
        }
      } catch {
        const now = new Date();
        const utc = now.getTime() + now.getTimezoneOffset() * 60000;
        const slDate = new Date(utc + 5.5 * 3600000);
        const hour = slDate.getHours();
        if (hour >= 5 && hour < 12) {
          setGreeting("Good Morning");
        } else if (hour >= 12 && hour < 17) {
          setGreeting("Good Afternoon");
        } else {
          setGreeting("Good Evening");
        }
      }
    };

    updateGreeting();
    const interval = setInterval(updateGreeting, 60000);
    return () => clearInterval(interval);
  }, []);

  // Search state
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  
  // AI Modal state
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  // Separate: FAB hides when chat opens, reappears immediately when close starts
  const [isFABHidden, setIsFABHidden] = useState(false);
  const [fabCenter, setFabCenter] = useState<{x: number, y: number} | null>(null);
  
  // Product Modal state
  const [selectedPortionIdx, setSelectedPortionIdx] = useState(0);
  const [modalQuantity, setModalQuantity] = useState(1);
  const [productModalOrigin, setProductModalOrigin] = useState<{ x: number; y: number } | null>(null);

  // Load restaurant info, active table, and menu items from backend API
  useEffect(() => {
    let isMounted = true;

    const loadRestaurantAndMenu = async () => {
      setIsMenuLoading(true);
      setMenuError(null);

      try {
        const searchParams = new URLSearchParams(window.location.search);
        const tableParam = searchParams.get("table");
        const tableIdParam = searchParams.get("tableId");
        let tableQuery = "";

        if (tableIdParam) {
          tableQuery = `?tableId=${encodeURIComponent(tableIdParam)}`;
        } else if (tableParam) {
          tableQuery = `?table=${encodeURIComponent(tableParam)}`;
        } else {
          try {
            const cached = sessionStorage.getItem(
              `qmenu_active_table_${restaurantId}`
            );
            if (cached) {
              const parsed = JSON.parse(cached);
              if (parsed?.tableId) {
                tableQuery = `?tableId=${encodeURIComponent(parsed.tableId)}`;
              }
            }
          } catch {
            // ignore storage errors
          }
        }

        const [restaurantRes, menuRes] = await Promise.all([
          fetch(`/api/restaurants/${encodeURIComponent(restaurantId)}${tableQuery}`),
          fetch(`/api/menu?restaurantId=${encodeURIComponent(restaurantId)}`),
        ]);

        const [restaurantData, menuData] = await Promise.all([
          restaurantRes.json(),
          menuRes.json(),
        ]);

        if (!isMounted) return;

        if (!restaurantRes.ok) {
          setMenuError(restaurantData.error || "Failed to load restaurant");
          setIsMenuLoading(false);
          return;
        }

        if (!menuRes.ok) {
          setMenuError(menuData.error || "Failed to load menu");
          setIsMenuLoading(false);
          return;
        }

        if (restaurantData.restaurant?.name) {
          setRestaurantName(restaurantData.restaurant.name);
        }
        if (restaurantData.activeTable) {
          setTableNumber(restaurantData.activeTable.tableNumber);
          try {
            sessionStorage.setItem(
              `qmenu_active_table_${restaurantId}`,
              JSON.stringify(restaurantData.activeTable)
            );
          } catch {
            // ignore storage errors
          }
        }

        setMenuItems(menuData.items ?? []);
        if (Array.isArray(menuData.categories) && menuData.categories.length > 0) {
          setCategories(menuData.categories);
        }
      } catch {
        if (isMounted) {
          setMenuError("Unable to reach the server. Please try again.");
        }
      } finally {
        if (isMounted) setIsMenuLoading(false);
      }
    };

    loadRestaurantAndMenu();

    return () => {
      isMounted = false;
    };
  }, [restaurantId]);

  const filteredItems = menuItems.filter(item => {
  const filteredItems = menu.filter(item => {
    const matchesCategory = activeCategory === "All" || item.category === activeCategory;
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const openModal = (meal: MenuItem, e?: React.MouseEvent) => {
    if (e) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX || (rect.left + rect.width / 2);
      const y = e.clientY || (rect.top + rect.height / 2);
      setProductModalOrigin({ x, y });
    } else {
      setProductModalOrigin(null);
    }
    setSelectedMeal(meal);
    sharedAI?.setLastViewedMeal(meal);
    setSelectedPortionIdx(0);
    setModalQuantity(1);
  };

  useEffect(() => {
    if (sharedAI?.pendingMealToOpen) {
      const match = menu.find(item => item.title.toLowerCase() === sharedAI.pendingMealToOpen?.title.toLowerCase());
      if (match) openModal(match);
      sharedAI.setPendingMealToOpen(null);
    }
  }, [sharedAI?.pendingMealToOpen, menu]);

  const closeModal = () => {
    setSelectedMeal(null);
    setProductModalOrigin(null);
  };

  const handleAddToCart = (portionIdx: number, quantity: number) => {
    if (!selectedMeal?.databaseId) return;
    const portion = selectedMeal.portions[portionIdx];
    
    // Add to cart with specific portion logic
    for (let i = 0; i < quantity; i++) {
      addToCart({
        id: selectedMeal.databaseId,
        restaurantId,
        title: selectedMeal.title,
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
          <div className="w-10 h-10 bg-white rounded-full overflow-hidden border border-[#eec777]/50 shadow-[0_0_12px_rgba(238,199,119,0.25)] flex items-center justify-center flex-shrink-0 relative">
            <Image 
              src="/restaurant-logo.png" 
              alt="Restaurant Logo" 
              width={40} 
              height={40} 
              className="w-full h-full object-cover scale-110"
              priority
            />
          </div>
          <div>
            <p className="text-gray-400 text-xs font-medium">{greeting}</p>
            <span className="font-bold text-sm tracking-wide">{restaurantName}</span>
            <span className="font-bold text-sm tracking-wide">{restaurantName || 'Menu'}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/auth/signin" className="glass-btn-icon w-9 h-9 rounded-full flex items-center justify-center">
            <UserPlus className="w-4 h-4 text-gray-300" />
          </Link>
          <div className="glass-btn-secondary flex items-center gap-1.5 px-3.5 py-1.5 ml-2 rounded-full text-sm font-medium cursor-pointer">
            <Globe className="w-4 h-4 text-gray-400" />
            <span>EN</span>
          </div>
        </div>
      </div>

      {/* Sub Navigation (Table, Search, Cart) */}
      <div className="px-4 py-4">
        {!isSearchActive ? (
          <div className="flex items-center justify-between">
            <div className="glass-btn-secondary flex items-center gap-2 px-4 py-2 rounded-full cursor-default">
              <Grid2X2 className="w-4 h-4 text-[#eec777]" />
              <span className="font-semibold text-sm text-gray-300">
                {tableNumber != null ? `Table ${tableNumber}` : "Dine In"}
              </span>
              <span className="font-semibold text-sm text-gray-300">{table ? `Table ${table}` : 'Table menu'}</span>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => setIsSearchActive(true)} className="glass-btn-icon w-11 h-11 rounded-full flex items-center justify-center">
                <Search className="w-5 h-5 text-gray-300" />
              </button>
              <Link href={`/${restaurantId}/cart`} className="glass-btn-primary w-11 h-11 rounded-full flex items-center justify-center relative">
              <Link href={`/${restaurantId}/cart${query}`} className="glass-btn-primary w-11 h-11 rounded-full flex items-center justify-center relative">
                <ShoppingBag className="w-5 h-5 text-current transition-colors" />
                {cartItemCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5 rounded-full border-2 border-[#111111] flex items-center justify-center animate-in zoom-in duration-300">
                    {cartItemCount}
                  </span>
                )}
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 w-full animate-in fade-in slide-in-from-right-4 duration-200">
            <div className="flex-grow flex items-center bg-white/[0.06] backdrop-blur-md rounded-full border border-[#eec777]/60 px-4 py-2.5 shadow-[0_0_15px_rgba(238,199,119,0.15)]">
              <Search className="w-5 h-5 text-[#eec777] mr-2" />
              <input 
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search meals..."
                className="bg-transparent border-none outline-none text-base text-white w-full placeholder-gray-400"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery("")} className="glass-btn-icon w-6 h-6 rounded-full flex items-center justify-center">
                  <X className="w-3.5 h-3.5 text-gray-300" />
                </button>
              )}
            </div>
            <button 
              onClick={() => { setIsSearchActive(false); setSearchQuery(""); }} 
              className="glass-btn-secondary text-sm font-medium px-3.5 py-2 rounded-full"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      <div className="px-4 py-2">

        {/* Categories */}
        <CategoryFilter 
          categories={categories} 
          categories={categories}
          activeCategory={activeCategory} 
          onSelect={setActiveCategory}
        />

        {/* Section Title */}
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold tracking-tight">{activeCategory === "All" ? "Full Menu" : activeCategory}</h3>
          {activeCategory !== "All" && (
            <button onClick={() => setActiveCategory("All")} className="glass-btn-outline-gold text-xs font-semibold px-3 py-1 rounded-full">View All</button>
          )}
        </div>

        {/* Menu List */}
        {isMenuLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#eec777] mb-3" />
            <p className="text-gray-400 text-sm">Loading menu...</p>
          </div>
        ) : menuError ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="w-10 h-10 text-red-400 mb-3" />
            <h3 className="text-lg font-bold text-gray-200 mb-1">Could not load menu</h3>
            <p className="text-gray-400 text-sm max-w-[260px]">{menuError}</p>
            <button
              onClick={() => window.location.reload()}
              className="glass-btn-outline-gold mt-5 font-medium px-6 py-2 rounded-full"
            >
              Retry
            </button>
          </div>
        {menuState === "loading" ? <AdminSkeleton view="menu" /> : menuState === "error" ? (
          <p role="alert" className="py-8 text-center text-gray-400">Could not load the menu. Refresh to try again.</p>
        ) : menu.length === 0 ? (
          <p className="py-8 text-center text-gray-400">No items are available right now.</p>
        ) : filteredItems.length === 0 ? (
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
              className="glass-btn-outline-gold mt-6 font-medium px-6 py-2 rounded-full"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {filteredItems.map((item) => (
              <MenuItemCard 
                key={item.id} 
                item={item} 
                onClick={(e) => openModal(item, e)} 
              />
            ))}
          </div>
        )}
      </div>

      {/* Global AI Assistant - Pure CSS Transform from Button Center */}
      <DraggableFAB 
        isHidden={isFABHidden}
        onOpen={(center) => {
          setFabCenter(center);
          setIsFABHidden(true);
          setIsAIModalOpen(true);
        }}
      />
      {isAIModalOpen && (
        <AIAssistantModal 
          originPos={fabCenter}
          onStartClose={() => setIsFABHidden(false)}
          onClose={() => setIsAIModalOpen(false)} 
          onSelectMeal={(meal) => openModal(meal)}
          currentContext={{
            activeCategory,
            searchQuery,
            cartItemCount,
            selectedMeal,
            selectedPortionIdx,
            modalQuantity
          }}
        />
      )}

      {/* Meal Detail Modal */}
      {selectedMeal && (
        <ProductModal 
          meal={selectedMeal}
          originPos={productModalOrigin}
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
