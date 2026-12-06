"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, Minus, Plus, ShoppingBag, Grid2X2 } from "lucide-react";
import { useCart } from "../../CartContext";
import { tableSearch } from "@/lib/customer-checkout";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";

export default function CartPage() {
  const { restaurantId } = useParams<{ restaurantId: string }>();
  const params = useSearchParams();
  const urlQuery = tableSearch(params);
  const urlTable = params.get("table");
  const urlToken = params.get("t");

  const { cart, updateQuantity, getCartTotal, ready } = useCart();
  const [resolvedTable, setResolvedTable] = useState<string | null>(urlTable);
  const [resolvedToken, setResolvedToken] = useState<string | null>(urlToken);

  // If ?table= wasn't in the URL, recover the active table from sessionStorage or the API
  useEffect(() => {
    if (urlTable) {
      setResolvedTable(urlTable);
      setResolvedToken(urlToken);
      return;
    }

    try {
      const cached = sessionStorage.getItem(`qmenu_active_table_${restaurantId}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.tableNumber != null) {
          setResolvedTable(String(parsed.tableNumber));
          if (parsed.qrCodeString) {
            try {
              setResolvedToken(
                new URL(parsed.qrCodeString, "https://qmenu.lk").searchParams.get("t")
              );
            } catch {
              // ignore
            }
          }
          return;
        }
      }
    } catch {
      // ignore storage errors
    }

    const controller = new AbortController();
    fetch(`/api/customer-restaurant?restaurantId=${encodeURIComponent(restaurantId)}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!controller.signal.aborted && data?.activeTable?.tableNumber != null) {
          setResolvedTable(String(data.activeTable.tableNumber));
          if (data.activeTable.qrCodeString) {
            try {
              setResolvedToken(
                new URL(
                  data.activeTable.qrCodeString,
                  "https://qmenu.lk"
                ).searchParams.get("t")
              );
            } catch {
              // ignore
            }
          }
          try {
            sessionStorage.setItem(
              `qmenu_active_table_${restaurantId}`,
              JSON.stringify(data.activeTable)
            );
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [restaurantId, urlTable, urlToken]);

  const effectiveQuery = (() => {
    if (urlQuery) return urlQuery;
    if (!resolvedTable) return "";
    const qs = new URLSearchParams({ table: resolvedTable });
    if (resolvedToken) qs.set("t", resolvedToken);
    return `?${qs.toString()}`;
  })();

  const subtotal = getCartTotal();
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-full bg-[#111111] pb-32 font-sans text-white flex flex-col relative">
      {/* Top Navigation */}
      <div className="px-4 py-4 flex items-center bg-[#1e1e1e]/80 backdrop-blur-xl border-b border-white/10 sticky top-0 z-20">
        <Link
          href={`/${restaurantId}/menu${effectiveQuery}`}
          aria-label="Back to menu"
          className="glass-btn-icon w-9 h-9 rounded-full flex items-center justify-center mr-3"
        >
          <ArrowLeft className="w-5 h-5 text-gray-300" />
        </Link>
        <span className="font-bold text-lg">Your Orders</span>
      </div>

      <div className="px-4 py-5 flex-grow">
        {/* Table & Item Count Info Bar */}
        <div className="flex justify-between items-center mb-6 border border-[#333] p-3.5 rounded-xl bg-[#1a1a1a]">
          <span className="text-gray-300 font-medium text-sm flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#eec777]" />
            {totalItems} {totalItems === 1 ? "item" : "items"} selected
          </span>
          <span className="text-[#eec777] font-semibold text-sm flex items-center gap-1.5">
            <Grid2X2 className="w-4 h-4" />
            {resolvedTable ? `Table ${resolvedTable}` : "Dine In"}
          </span>
        </div>

        {!ready ? (
          <AdminSkeleton view="menu" />
        ) : cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 bg-[#1e1e1e] border border-[#333] rounded-full flex items-center justify-center mb-4">
              <ShoppingBag className="w-7 h-7 text-gray-500" />
            </div>
            <h2 className="text-lg font-bold text-gray-200 mb-1">Your cart is empty</h2>
            <p className="text-sm text-gray-400 mb-6 max-w-[240px]">
              Browse the menu and add your favourite dishes to place an order.
            </p>
            <Link
              href={`/${restaurantId}/menu${effectiveQuery}`}
              className="glass-btn-primary px-6 py-3 rounded-full text-sm font-bold inline-flex items-center gap-2"
            >
              Browse Menu
            </Link>
          </div>
        ) : (
          <div className="mb-6">
            <h3 className="font-bold mb-4 text-[15px] text-gray-300">Selected Dishes</h3>

            {cart.map((item, index) => (
              <div
                key={item.id}
                className={`flex gap-4 mb-4 ${
                  index === cart.length - 1 ? "border-b border-[#333] pb-5" : ""
                }`}
              >
                <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-[#1e1e1e] border border-[#333] shrink-0">
                  <Image
                    src={item.image || "/restaurant-logo.png"}
                    alt={item.title}
                    fill
                    sizes="80px"
                    className="object-cover opacity-95"
                    unoptimized
                  />
                </div>
                <div className="flex flex-col justify-between flex-grow py-0.5 min-w-0">
                  <div>
                    <h4 className="font-bold text-sm text-gray-100 truncate">{item.title}</h4>
                    <p className="text-gray-400 text-xs mt-0.5">
                      Price per 1, Rs. {item.price.toFixed(2)}
                    </p>
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <span className="font-semibold text-[#eec777] text-sm">
                      Rs. {(item.price * item.quantity).toFixed(2)}
                    </span>
                    <div className="flex items-center gap-1 bg-white/[0.06] backdrop-blur-md rounded-full border border-white/10 px-1 py-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
                      <button
                        type="button"
                        aria-label={`Remove one ${item.title}`}
                        onClick={() => updateQuantity(item.id, -1)}
                        className="glass-btn-icon w-8 h-8 flex items-center justify-center rounded-full"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="font-medium text-sm w-6 text-center">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={item.quantity >= 50}
                        aria-label={`Add one ${item.title}`}
                        onClick={() => updateQuantity(item.id, 1)}
                        className="glass-btn-icon w-8 h-8 flex items-center justify-center rounded-full disabled:opacity-40"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            <Link
              href={`/${restaurantId}/menu${effectiveQuery}`}
              className="glass-btn-outline-gold px-6 py-3 rounded-full text-sm font-medium inline-flex items-center gap-2 mt-2"
            >
              Add Items <Plus className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>

      {/* Sticky Bottom Action */}
      {ready && cart.length > 0 && (
        <div className="sticky bottom-0 left-0 right-0 bg-[#1e1e1e]/80 backdrop-blur-xl border-t border-white/10 px-4 py-4 z-40 shadow-[0_-8px_30px_rgba(0,0,0,0.5)]">
          <div className="flex justify-between items-center mb-4">
            <span className="font-bold text-gray-300">Subtotal</span>
            <span className="font-bold text-[#eec777]">Rs. {subtotal.toFixed(2)}</span>
          </div>
          {resolvedTable ? (
            <Link
              href={`/${restaurantId}/checkout${effectiveQuery}`}
              className="glass-btn-primary w-full font-bold py-3.5 rounded-full block text-center"
            >
              Checkout
            </Link>
          ) : (
            <p className="text-center text-sm text-amber-300 py-2">
              Scan your table QR code to check out.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
