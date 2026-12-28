"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams, useSearchParams } from "next/navigation";
import { UserPlus, Globe, Search, ShoppingBag, Grid2X2, X, AlertCircle } from "lucide-react";
import { useCart } from "../../CartContext";
import { useCallback, useEffect, useState } from "react";
import type { MenuItem } from "@/lib/data";
import { tableSearch } from "@/lib/customer-checkout";
import {
  POLL_INTERVALS_MS,
  buildActiveTableStorageKey,
  extractQrToken,
  getSriLankaGreeting,
  safeParseJson,
} from "@/lib/customer-config";
import { getOrCreateGuestIdentity } from "@/lib/guest-identity";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";
import { MenuItemCard } from "@/components/MenuItemCard";
import { CategoryFilter } from "@/components/CategoryFilter";
import { ProductModal } from "@/components/ProductModal";
import { PromoCarousel } from "@/components/PromoCarousel";
import { AIAssistantModal } from "@/components/AIAssistantModal";
import { DraggableFAB } from "@/components/DraggableFAB";
import { useAIAssistant } from "@/context/AIAssistantContext";

/**
 * Customer menu browsing page with live category filtering, search,
 * promotional banners, shared table cart badge sync, and AI assistant.
 */
export default function MenuPage() {
  const { restaurantId } = useParams<{ restaurantId: string }>();
  const searchParams = useSearchParams();
  const query = tableSearch(searchParams);
  const tableFromUrl = searchParams.get("table");
  const tableIdFromUrl = searchParams.get("tableId");
  const tokenFromUrl = searchParams.get("t");

  const { addToCart, cart } = useCart();
  const sharedAI = useAIAssistant();
  const localCartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const [sharedCartCount, setSharedCartCount] = useState<number | null>(null);
  const cartItemCount = sharedCartCount !== null ? sharedCartCount : localCartCount;

  const [restaurantName, setRestaurantName] = useState("");
  const [tableNumber, setTableNumber] = useState<number | null>(
    tableFromUrl && !Number.isNaN(parseInt(tableFromUrl, 10))
      ? parseInt(tableFromUrl, 10)
      : null
  );
  const [tableQrToken, setTableQrToken] = useState<string | null>(tokenFromUrl);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<string[]>(["All"]);
  const [menuState, setMenuState] = useState<"loading" | "ready" | "error">("loading");
  const [menuError, setMenuError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedMeal, setSelectedMeal] = useState<MenuItem | null>(null);

  // Dynamic greeting based on Sri Lanka Standard Time (Asia/Colombo)
  const [greeting, setGreeting] = useState("Good Evening");

  useEffect(() => {
    let active = true;
    const updateGreeting = () => {
      if (active) setGreeting(getSriLankaGreeting());
    };

    void Promise.resolve().then(updateGreeting);
    const interval = setInterval(updateGreeting, POLL_INTERVALS_MS.GREETING_CLOCK);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  // Search state
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // AI Modal state
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [isFABHidden, setIsFABHidden] = useState(false);
  const [fabCenter, setFabCenter] = useState<{ x: number; y: number } | null>(null);

  // Product Modal state
  const [selectedPortionIdx, setSelectedPortionIdx] = useState(0);
  const [modalQuantity, setModalQuantity] = useState(1);
  const [productModalOrigin, setProductModalOrigin] = useState<{ x: number; y: number } | null>(null);

  // Load restaurant details, active table, and live menu items from Supabase backend
  useEffect(() => {
    if (!restaurantId) return;
    const controller = new AbortController();

    const loadRestaurantAndMenu = async () => {
      await Promise.resolve();
      if (controller.signal.aborted) return;

      setMenuState("loading");
      setMenuError(null);

      try {
        const restParams = new URLSearchParams({ restaurantId });
        if (tableIdFromUrl) {
          restParams.set("tableId", tableIdFromUrl);
        } else if (tableFromUrl) {
          restParams.set("table", tableFromUrl);
        } else {
          try {
            const cached = sessionStorage.getItem(
              buildActiveTableStorageKey(restaurantId)
            );
            if (cached) {
              const parsed = JSON.parse(cached) as { tableId?: string };
              if (parsed?.tableId) {
                restParams.set("tableId", parsed.tableId);
              }
            }
          } catch {
            // ignore storage errors
          }
        }

        const [restaurantRes, menuRes] = await Promise.all([
          fetch(`/api/customer-restaurant?${restParams.toString()}`, {
            signal: controller.signal,
          }),
          fetch(`/api/menu?restaurantId=${encodeURIComponent(restaurantId)}`, {
            signal: controller.signal,
          }),
        ]);

        const [restaurantData, menuData] = await Promise.all([
          safeParseJson<{
            error?: string;
            restaurant?: { name?: string };
            activeTable?: { tableNumber: number; qrCodeString?: string | null };
          }>(restaurantRes),
          safeParseJson<{
            error?: string;
            items?: MenuItem[];
            categories?: string[];
          }>(menuRes),
        ]);

        if (controller.signal.aborted) return;

        if (!restaurantRes.ok || !restaurantData) {
          setMenuError(restaurantData?.error || "Failed to load restaurant");
          setMenuState("error");
          return;
        }

        if (!menuRes.ok || !menuData) {
          setMenuError(menuData?.error || "Failed to load menu");
          setMenuState("error");
          return;
        }

        if (restaurantData.restaurant?.name) {
          setRestaurantName(restaurantData.restaurant.name);
        }
        if (restaurantData.activeTable) {
          setTableNumber(restaurantData.activeTable.tableNumber);
          if (!tokenFromUrl && restaurantData.activeTable.qrCodeString) {
            setTableQrToken(extractQrToken(restaurantData.activeTable.qrCodeString));
          }
          try {
            sessionStorage.setItem(
              buildActiveTableStorageKey(restaurantId),
              JSON.stringify(restaurantData.activeTable)
            );
          } catch {
            // ignore storage errors
          }
        }

        const items: MenuItem[] = menuData.items ?? [];
        setMenuItems(items);
        if (Array.isArray(menuData.categories) && menuData.categories.length > 0) {
          setCategories(menuData.categories);
        } else {
          setCategories([
            "All",
            ...new Set(items.map((item) => item.category).filter((c) => c && c !== "All")),
          ]);
        }
        setMenuState("ready");
      } catch {
        if (!controller.signal.aborted) {
          setMenuError("Unable to reach the server. Please try again.");
          setMenuState("error");
        }
      }
    };

    void loadRestaurantAndMenu();

    return () => controller.abort();
  }, [restaurantId, tableFromUrl, tableIdFromUrl, tokenFromUrl]);

  const filteredItems = menuItems.filter((item) => {
    const matchesCategory = activeCategory === "All" || item.category === activeCategory;
    const matchesSearch =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const openModal = useCallback(
    (meal: MenuItem, e?: React.MouseEvent) => {
      if (e) {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX || rect.left + rect.width / 2;
        const y = e.clientY || rect.top + rect.height / 2;
        setProductModalOrigin({ x, y });
      } else {
        setProductModalOrigin(null);
      }
      setSelectedMeal(meal);
      sharedAI?.setLastViewedMeal(meal);
      setSelectedPortionIdx(0);
      setModalQuantity(1);
    },
    [sharedAI]
  );

  const pendingMealToOpen = sharedAI?.pendingMealToOpen ?? null;
  const setPendingMealToOpen = sharedAI?.setPendingMealToOpen;

  useEffect(() => {
    if (!pendingMealToOpen || !setPendingMealToOpen) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      const match = menuItems.find(
        (item) =>
          item.title.toLowerCase() === pendingMealToOpen.title.toLowerCase()
      );
      if (match) openModal(match);
      setPendingMealToOpen(null);
    });
    return () => {
      active = false;
    };
  }, [pendingMealToOpen, setPendingMealToOpen, menuItems, openModal]);

  const closeModal = () => {
    setSelectedMeal(null);
    setProductModalOrigin(null);
  };

  // Sync badge count with live shared table cart
  useEffect(() => {
    if (!restaurantId || tableNumber == null) return;
    const controller = new AbortController();
    const { guestToken } = getOrCreateGuestIdentity();

    const syncCount = () => {
      fetch(
        `/api/table-cart?restaurantId=${encodeURIComponent(restaurantId)}&table=${tableNumber}&guestToken=${encodeURIComponent(guestToken)}`,
        { signal: controller.signal }
      )
        .then((res) => (res.ok ? safeParseJson<{ totalItems?: number }>(res) : null))
        .then((data) => {
          if (!controller.signal.aborted && typeof data?.totalItems === "number") {
            setSharedCartCount(data.totalItems);
          }
        })
        .catch(() => {
          // Badge sync is periodic; transient failures retry automatically.
        });
    };

    syncCount();
    const timer = setInterval(syncCount, POLL_INTERVALS_MS.MENU_CART_BADGE);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [restaurantId, tableNumber]);

  const handleAddToCart = (portionIdx: number, quantity: number) => {
    const itemId = selectedMeal?.databaseId || selectedMeal?.itemId;
    if (!selectedMeal || !itemId) return;
    const portion = selectedMeal.portions[portionIdx] ?? selectedMeal.portions[0];

    for (let i = 0; i < quantity; i++) {
      addToCart({
        id: itemId,
        restaurantId,
        title: selectedMeal.title,
        price: portion.price,
        image: selectedMeal.image,
      });
    }

    // Sync addition to live shared table cart in Supabase
    if (tableNumber != null) {
      setSyncError(null);
      const { guestToken, guestName } = getOrCreateGuestIdentity();
      fetch("/api/table-cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantId,
          table: tableNumber,
          guestToken,
          guestName,
          itemId,
          deltaQuantity: quantity,
        }),
      })
        .then(async (res) => {
          const data = await safeParseJson<{ totalItems?: number; error?: string }>(res);
          if (!res.ok) {
            setSyncError(
              data?.error ||
                "Item saved locally, but could not sync to your table's shared cart."
            );
            return;
          }
          if (typeof data?.totalItems === "number") {
            setSharedCartCount(data.totalItems);
          }
        })
        .catch(() => {
          setSyncError(
            "Item saved locally, but could not sync to your table's shared cart."
          );
        });
    }

    closeModal();
  };

  const cartQuery = (() => {
    if (query) return query;
    if (tableNumber == null) return "";
    const qs = new URLSearchParams({ table: String(tableNumber) });
    if (tableQrToken) qs.set("t", tableQrToken);
    return `?${qs.toString()}`;
  })();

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
            <span className="font-bold text-sm tracking-wide">
              {restaurantName || "Menu"}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/auth/signin"
            className="glass-btn-icon w-9 h-9 rounded-full flex items-center justify-center"
          >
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
                {tableNumber != null ? `Table ${tableNumber}` : "Table menu"}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsSearchActive(true)}
                className="glass-btn-icon w-11 h-11 rounded-full flex items-center justify-center"
              >
                <Search className="w-5 h-5 text-gray-300" />
              </button>
              <Link
                href={`/${restaurantId}/cart${cartQuery}`}
                className="glass-btn-primary w-11 h-11 rounded-full flex items-center justify-center relative"
              >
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
                <button
                  onClick={() => setSearchQuery("")}
                  className="glass-btn-icon w-6 h-6 rounded-full flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5 text-gray-300" />
                </button>
              )}
            </div>
            <button
              onClick={() => {
                setIsSearchActive(false);
                setSearchQuery("");
              }}
              className="glass-btn-secondary text-sm font-medium px-3.5 py-2 rounded-full"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      <div className="px-4 py-2">
        {syncError && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
          >
            <span>{syncError}</span>
            <button
              type="button"
              aria-label="Dismiss sync warning"
              onClick={() => setSyncError(null)}
              className="text-amber-300 hover:text-white shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Auto-Rolling Promotional Banner */}
        <PromoCarousel restaurantId={restaurantId} />

        {/* Categories */}
        <CategoryFilter
          categories={categories}
          activeCategory={activeCategory}
          onSelect={setActiveCategory}
        />

        {/* Section Title */}
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold tracking-tight">
            {activeCategory === "All" ? "Full Menu" : activeCategory}
          </h3>
          {activeCategory !== "All" && (
            <button
              onClick={() => setActiveCategory("All")}
              className="glass-btn-outline-gold text-xs font-semibold px-3 py-1 rounded-full"
            >
              View All
            </button>
          )}
        </div>

        {/* Menu List */}
        {menuState === "loading" ? (
          <AdminSkeleton view="menu" />
        ) : menuState === "error" ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="w-10 h-10 text-red-400 mb-3" />
            <h3 className="text-lg font-bold text-gray-200 mb-1">Could not load menu</h3>
            <p className="text-gray-400 text-sm max-w-[260px]">
              {menuError || "Could not load the menu. Refresh to try again."}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="glass-btn-outline-gold mt-5 font-medium px-6 py-2 rounded-full"
            >
              Retry
            </button>
          </div>
        ) : menuItems.length === 0 ? (
          <p className="py-8 text-center text-gray-400">
            No items are available right now.
          </p>
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-16 h-16 bg-[#1e1e1e] rounded-full flex items-center justify-center mb-4">
              <Search className="w-8 h-8 text-gray-500" />
            </div>
            <h3 className="text-lg font-bold text-gray-200 mb-2">No meals found</h3>
            <p className="text-gray-400 text-sm max-w-[250px]">
              We couldn&apos;t find anything matching &quot;{searchQuery}&quot;. Try searching for something else.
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
                key={item.databaseId || item.itemId || item.id}
                item={item}
                onClick={(e) => openModal(item, e)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Global AI Assistant */}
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
            modalQuantity,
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
