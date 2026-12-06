"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CreditCard, Utensils, X, Loader2, Grid2X2 } from "lucide-react";
import { useCart } from "../../CartContext";
import { tableSearch, type CustomerOrder } from "@/lib/customer-checkout";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";

export default function CheckoutPage() {
  const { restaurantId } = useParams<{ restaurantId: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const { cart, getCartTotal, clearCart, ready } = useCart();

  const urlQuery = tableSearch(params);
  const urlTable = params.get("table");
  const urlToken = params.get("t");

  const [resolvedTable, setResolvedTable] = useState<number | null>(
    urlTable && Number.isInteger(Number(urlTable)) && Number(urlTable) > 0
      ? Number(urlTable)
      : null
  );
  const [resolvedToken, setResolvedToken] = useState<string | null>(urlToken);
  const [restaurantName, setRestaurantName] = useState("");

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isClosingModal, setIsClosingModal] = useState(false);
  const [pending, setPending] = useState<"CASH" | "PAYHERE" | null>(null);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  // Resolve restaurant name + active table if ?table= was not explicitly in URL
  useEffect(() => {
    const controller = new AbortController();
    const restParams = new URLSearchParams({ restaurantId });
    if (urlTable) restParams.set("table", urlTable);

    fetch(`/api/customer-restaurant?${restParams.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (controller.signal.aborted || !data) return;
        if (data.restaurant?.name) setRestaurantName(data.restaurant.name);
        if (!urlTable && data.activeTable?.tableNumber != null) {
          setResolvedTable(Number(data.activeTable.tableNumber));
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
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [restaurantId, urlTable]);

  const effectiveQuery = (() => {
    if (urlQuery) return urlQuery;
    if (!resolvedTable) return "";
    const qs = new URLSearchParams({ table: String(resolvedTable) });
    if (resolvedToken) qs.set("t", resolvedToken);
    return `?${qs.toString()}`;
  })();

  const validTable = resolvedTable !== null && Number.isInteger(resolvedTable) && resolvedTable > 0;
  const subtotal = getCartTotal();

  const openPaymentModal = () => {
    if (!validTable || !cart.length || pending !== null) return;
    setError("");
    setIsPaymentModalOpen(true);
    setIsClosingModal(false);
  };

  const closePaymentModal = () => {
    if (pending !== null) return;
    setIsClosingModal(true);
    setTimeout(() => {
      setIsPaymentModalOpen(false);
    }, 280);
  };

  async function checkout(method: "CASH" | "PAYHERE") {
    if (inFlight.current || !validTable || !cart.length || resolvedTable === null) return;
    inFlight.current = true;
    setPending(method);
    setError("");

    try {
      const payload = JSON.stringify({
        restaurantId,
        table: resolvedTable,
        qr: resolvedToken,
        method,
        expectedAmount: subtotal.toFixed(2),
        items: cart
          .map(({ id, quantity }) => ({ id, quantity }))
          .sort((a, b) => a.id.localeCompare(b.id)),
      });

      const storageKey = "qmenu-pending-checkout";
      const previous = JSON.parse(sessionStorage.getItem(storageKey) || "null");
      const token =
        previous?.payload === payload ? previous.token : crypto.randomUUID();
      sessionStorage.setItem(storageKey, JSON.stringify({ payload, token }));

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-checkout-token": token,
        },
        body: payload,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not place the order.");
      }

      const order = data as CustomerOrder;
      sessionStorage.setItem(`qmenu-order:${order.id}`, token);
      sessionStorage.removeItem(storageKey);
      clearCart();

      router.replace(
        method === "CASH"
          ? `/${restaurantId}/order/${order.id}`
          : `/${restaurantId}/payment/card?order=${encodeURIComponent(order.id)}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place the order.");
      setPending(null);
      inFlight.current = false;
      setIsPaymentModalOpen(false);
    }
  }

  return (
    <div className="min-h-full bg-[#111111] pb-32 font-sans text-white flex flex-col relative">
      {/* Top Navigation */}
      <div className="px-4 py-4 flex items-center bg-[#1e1e1e]/80 backdrop-blur-xl border-b border-white/10 sticky top-0 z-20">
        <Link
          href={`/${restaurantId}/cart${effectiveQuery}`}
          aria-label="Back to cart"
          className="glass-btn-icon w-9 h-9 rounded-full flex items-center justify-center mr-3"
        >
          <ArrowLeft className="w-5 h-5 text-gray-300" />
        </Link>
        <span className="font-bold text-lg">Checkout</span>
      </div>

      <div className="px-4 py-5 flex-grow">
        {/* Restaurant & Table Info */}
        <div className="flex justify-between items-center mb-6 border border-[#333] p-4 rounded-xl bg-[#1a1a1a]">
          <span className="text-gray-200 font-semibold text-[15px]">
            {restaurantName || "Order Summary"}
          </span>
          <span className="text-[#eec777] font-semibold text-[15px] flex items-center gap-1.5">
            <Grid2X2 className="w-4 h-4" />
            {validTable ? `Table ${resolvedTable}` : "No Table"}
          </span>
        </div>

        {!validTable && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-sm text-amber-300"
          >
            Scan your table QR code to place an order.
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        {!ready ? (
          <AdminSkeleton view="menu" />
        ) : cart.length === 0 ? (
          <div className="rounded-2xl border border-[#333] bg-[#1a1a1a] p-6 text-center">
            <p className="text-gray-400 text-sm mb-4">Your cart is empty.</p>
            <Link
              href={`/${restaurantId}/menu${effectiveQuery}`}
              className="glass-btn-outline-gold px-5 py-2.5 rounded-full text-sm font-semibold inline-block"
            >
              Return to Menu
            </Link>
          </div>
        ) : (
          <>
            {/* Order Items */}
            <div className="mb-6 bg-[#1a1a1a] border border-[#333] rounded-2xl p-4">
              <h3 className="font-bold mb-4 text-[15px] text-gray-300">Your Items</h3>
              <div className="divide-y divide-[#2a2a2a]">
                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-[#111] border border-[#333] shrink-0">
                        <Image
                          src={item.image || "/restaurant-logo.png"}
                          alt={item.title}
                          fill
                          sizes="44px"
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-gray-100 text-sm font-medium truncate">
                          <span className="text-[#eec777] font-bold mr-1.5">
                            {item.quantity}x
                          </span>
                          {item.title}
                        </p>
                        <p className="text-xs text-gray-400">
                          Rs. {item.price.toFixed(2)} each
                        </p>
                      </div>
                    </div>
                    <span className="text-[#eec777] font-semibold text-sm shrink-0">
                      Rs. {(item.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bill Summary */}
            <div className="space-y-3 bg-[#1e1e1e] p-4 rounded-2xl border border-[#333]">
              <div className="flex justify-between items-center text-[15px]">
                <span className="text-gray-400">Subtotal</span>
                <span className="font-medium">Rs. {subtotal.toFixed(2)}</span>
              </div>
              <div className="border-t border-[#333] pt-3 flex justify-between items-center">
                <span className="font-bold text-gray-100">Total Bill</span>
                <span className="font-bold text-[#eec777] text-lg">
                  Rs. {subtotal.toFixed(2)}
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Sticky Bottom Action */}
      {ready && cart.length > 0 && (
        <div className="sticky bottom-0 left-0 right-0 bg-[#1e1e1e]/80 backdrop-blur-xl border-t border-white/10 px-4 py-4 shadow-[0_-8px_30px_rgba(0,0,0,0.5)] z-40">
          <button
            type="button"
            disabled={!validTable || pending !== null}
            onClick={openPaymentModal}
            className="glass-btn-primary w-full font-bold py-3.5 rounded-full flex items-center justify-center gap-2 touch-manipulation disabled:opacity-50"
          >
            Pay Rs. {subtotal.toFixed(2)}
          </button>
        </div>
      )}

      {/* Payment Method Modal */}
      {isPaymentModalOpen && (
        <div
          className={`fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex justify-center items-end sm:items-center ${
            isClosingModal
              ? "animate-out fade-out duration-[280ms]"
              : "animate-in fade-in duration-[350ms]"
          }`}
          onClick={closePaymentModal}
        >
          <div
            className={`bg-[#111111]/95 backdrop-blur-2xl w-full sm:w-[450px] rounded-t-3xl sm:rounded-3xl border-t sm:border border-white/10 flex flex-col relative shadow-2xl p-6 ${
              isClosingModal
                ? "animate-out slide-out-to-bottom-full sm:slide-out-to-bottom-10 duration-[280ms] ease-in"
                : "animate-in slide-in-from-bottom-full sm:slide-in-from-bottom-10 duration-[500ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">Select Payment Method</h2>
              <button
                type="button"
                disabled={pending !== null}
                onClick={closePaymentModal}
                className="glass-btn-icon w-8 h-8 rounded-full flex items-center justify-center text-gray-300 touch-manipulation disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-4">
              <button
                type="button"
                disabled={pending !== null}
                onClick={() => void checkout("CASH")}
                className="glass-btn-secondary flex items-center gap-4 p-4 rounded-2xl touch-manipulation text-left w-full hover:border-[#eec777]/50 disabled:opacity-60"
              >
                <div className="w-12 h-12 bg-white/[0.08] rounded-full flex items-center justify-center flex-shrink-0 border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]">
                  {pending === "CASH" ? (
                    <Loader2 className="w-6 h-6 text-[#eec777] animate-spin" />
                  ) : (
                    <Utensils className="w-6 h-6 text-[#eec777]" />
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-gray-100 text-lg leading-tight">
                    {pending === "CASH" ? "Placing Order..." : "Pay at Table"}
                  </h3>
                  <p className="text-gray-400 text-sm mt-0.5">
                    Pay with cash when you finish
                  </p>
                </div>
              </button>

              <button
                type="button"
                disabled={pending !== null}
                onClick={() => void checkout("PAYHERE")}
                className="glass-btn-secondary flex items-center gap-4 p-4 rounded-2xl touch-manipulation text-left w-full hover:border-[#eec777]/50 disabled:opacity-60"
              >
                <div className="w-12 h-12 bg-white/[0.08] rounded-full flex items-center justify-center flex-shrink-0 border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]">
                  {pending === "PAYHERE" ? (
                    <Loader2 className="w-6 h-6 text-[#eec777] animate-spin" />
                  ) : (
                    <CreditCard className="w-6 h-6 text-[#eec777]" />
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-gray-100 text-lg leading-tight">
                    {pending === "PAYHERE" ? "Preparing Payment..." : "Pay with Card"}
                  </h3>
                  <p className="text-gray-400 text-sm mt-0.5">
                    Secure online payment now
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
