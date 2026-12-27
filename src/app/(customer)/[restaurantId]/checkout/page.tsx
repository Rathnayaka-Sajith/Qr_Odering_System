"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CreditCard,
  Utensils,
  X,
  Loader2,
  Grid2X2,
  Info,
  Sparkles,
} from "lucide-react";
import { useCart } from "../../CartContext";
import { tableSearch, type CustomerOrder } from "@/lib/customer-checkout";
import { computeBillBreakdown } from "@/lib/billing";
import {
  getOrCreateGuestIdentity,
  type TableCartResponse,
} from "@/lib/guest-identity";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";

const TIP_OPTIONS = [0, 5, 7, 10, 15] as const;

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
  const [guestToken, setGuestToken] = useState("");
  const [guestName, setGuestName] = useState("Guest");

  const [tableCart, setTableCart] = useState<TableCartResponse | null>(null);
  const [loadingShared, setLoadingShared] = useState(true);

  const [tipPercent, setTipPercent] = useState<number>(7);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isClosingModal, setIsClosingModal] = useState(false);
  const [pending, setPending] = useState<"CASH" | "PAYHERE" | null>(null);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  useEffect(() => {
    const id = getOrCreateGuestIdentity();
    setGuestToken(id.guestToken);
    setGuestName(id.guestName);
  }, []);

  // Resolve restaurant name + active table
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

  const loadTableCart = useCallback(
    async (signal?: AbortSignal) => {
      if (!restaurantId || resolvedTable === null || !guestToken) return;
      try {
        const res = await fetch(
          `/api/table-cart?restaurantId=${encodeURIComponent(restaurantId)}&table=${resolvedTable}&guestToken=${encodeURIComponent(guestToken)}`,
          { signal }
        );
        if (res.ok) {
          const data: TableCartResponse = await res.json();
          if (!signal?.aborted) {
            setTableCart(data);
            if (data.currentGuestName && data.currentGuestName !== "Guest") {
              setGuestName(data.currentGuestName);
            }
          }
        }
      } catch {
        // ignore transient error
      } finally {
        if (!signal?.aborted) setLoadingShared(false);
      }
    },
    [restaurantId, resolvedTable, guestToken]
  );

  useEffect(() => {
    if (resolvedTable === null || !guestToken) return;
    const controller = new AbortController();
    void loadTableCart(controller.signal);
    const interval = setInterval(() => {
      if (!inFlight.current) {
        void loadTableCart(controller.signal);
      }
    }, 5000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [resolvedTable, guestToken, loadTableCart]);

  const effectiveQuery = (() => {
    if (urlQuery) return urlQuery;
    if (!resolvedTable) return "";
    const qs = new URLSearchParams({ table: String(resolvedTable) });
    if (resolvedToken) qs.set("t", resolvedToken);
    return `?${qs.toString()}`;
  })();

  const validTable =
    resolvedTable !== null && Number.isInteger(resolvedTable) && resolvedTable > 0;

  const hasSharedItems = (tableCart?.totalItems ?? 0) > 0;
  const displayGroups = hasSharedItems
    ? tableCart!.groups
    : cart.length > 0
    ? [
        {
          customerId: "local",
          guestName,
          isCurrentUser: true,
          items: cart.map((c) => ({
            cartItemId: c.id,
            itemId: c.id,
            title: c.title,
            price: c.price,
            image: c.image,
            quantity: c.quantity,
            subtotal: c.price * c.quantity,
            availabilityStatus: "AVAILABLE",
          })),
          guestSubtotal: getCartTotal(),
        },
      ]
    : [];

  const subtotal = hasSharedItems ? tableCart!.groupSubtotal : getCartTotal();
  const eligibleOffer = tableCart?.eligibleOffer ?? null;
  const bill = computeBillBreakdown({
    subtotal,
    tipPercent,
    applyTax: true,
    discountAmount: eligibleOffer?.discountAmount ?? 0,
  });

  const groupTitle =
    tableCart?.groupName ||
    (guestName !== "Guest" ? `${guestName}'s Group` : `Table ${resolvedTable ?? ""} Group`.trim());

  const hasAnyItems = displayGroups.some((g) => g.items.length > 0);
  const isLoading = !ready || (validTable && loadingShared && !tableCart);

  const openPaymentModal = () => {
    if (!validTable || !hasAnyItems || pending !== null) return;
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

<<<<<<< HEAD
  const handlePaymentSelection = (method: 'table' | 'card') => {
    closePaymentModal();
    // Use timeout to allow smooth closing of the modal before navigation
    setTimeout(() => {
      if (method === 'card') {
        router.push(`/${params.restaurantId}/payment/card?tip=${tipPercent}`);
      } else {
        sharedAI?.recordOrderedItems(cart);
        clearCart();
        router.push(`/${params.restaurantId}/success`);
=======
  async function checkout(method: "CASH" | "PAYHERE") {
    if (inFlight.current || !validTable || !hasAnyItems || resolvedTable === null) return;
    inFlight.current = true;
    setPending(method);
    setError("");

    try {
      const payloadObj = {
        restaurantId,
        table: resolvedTable,
        qr: resolvedToken,
        method,
        includeTableCart: hasSharedItems,
        guestToken: guestToken || null,
        guestName,
        tipPercent: bill.tipPercent,
        applyTax: true,
        offerId: eligibleOffer?.offerId ?? null,
        expectedAmount: bill.finalAmount.toFixed(2),
        items: hasSharedItems
          ? undefined
          : cart
              .map(({ id, quantity }) => ({ id, quantity }))
              .sort((a, b) => a.id.localeCompare(b.id)),
      };
      const payload = JSON.stringify(payloadObj);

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
        if (response.status === 409) {
          void loadTableCart();
        }
        throw new Error(data.error || "Could not place the order.");
>>>>>>> 95ed37b430f892f530c96c1080d7a44082678964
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
          <span className="text-gray-300 font-medium text-[15px]">
            {restaurantName || "Table Session"}
          </span>
          <span className="text-[#eec777] font-semibold text-[15px] flex items-center gap-1.5">
            <Grid2X2 className="w-4 h-4" />
            {validTable ? `Table ${resolvedTable}` : "No Table"}
          </span>
        </div>

        <h2 className="text-2xl font-bold mb-6">{groupTitle}</h2>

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

        {isLoading ? (
          <AdminSkeleton view="menu" />
        ) : !hasAnyItems ? (
          <div className="rounded-2xl border border-[#333] bg-[#1a1a1a] p-6 text-center">
            <p className="text-gray-400 text-sm mb-4">Your table cart is empty.</p>
            <Link
              href={`/${restaurantId}/menu${effectiveQuery}`}
              className="glass-btn-outline-gold px-5 py-2.5 rounded-full text-sm font-semibold inline-block"
            >
              Return to Menu
            </Link>
          </div>
        ) : (
          <>
            {/* Grouped Diner Orders */}
            {displayGroups.map((group) => (
              <div key={group.customerId} className="mb-4">
                <h3 className="font-bold mb-3 text-[15px] text-gray-300">
                  {group.guestName}{" "}
                  {group.isCurrentUser && (
                    <span className="text-[#eec777] font-normal">(you)</span>
                  )}
                </h3>
                {group.items.map((item, idx) => (
                  <div
                    key={item.cartItemId}
                    className={`flex justify-between items-center mb-3 py-1 ${
                      idx === group.items.length - 1
                        ? "border-b border-[#333] pb-4"
                        : ""
                    }`}
                  >
                    <span className="text-gray-400 text-[15px]">
                      {item.quantity}x{" "}
                      <span className="ml-2 text-gray-100">{item.title}</span>
                    </span>
                    <span className="text-[#eec777] font-medium text-[15px] shrink-0 ml-3">
                      Rs. {item.subtotal.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            ))}

            {/* Food Total Line */}
            <div className="flex justify-between items-center mb-8 bg-[#1e1e1e] p-4 rounded-xl border border-[#333]">
              <span className="font-bold text-gray-100">Total Bill</span>
              <span className="font-bold text-[#eec777]">
                Rs. {bill.subtotal.toFixed(2)}
              </span>
            </div>

            {/* Your Tip Section */}
            <div className="mb-8">
              <h3 className="font-bold mb-4 text-[15px] text-gray-300">Your Tip</h3>
              <div className="flex flex-wrap gap-2.5">
                {TIP_OPTIONS.map((percent) => (
                  <button
                    key={percent}
                    type="button"
                    onClick={() => setTipPercent(percent)}
                    className={`px-4 py-2 rounded-full text-sm cursor-pointer touch-manipulation ${
                      tipPercent === percent
                        ? "glass-btn-primary is-active font-bold"
                        : "glass-btn-primary font-medium"
                    }`}
                  >
                    {percent === 0 ? "No Tip" : `${percent}%`}
                  </button>
                ))}
              </div>
            </div>

            {/* Promotion Unlock Hint */}
            {!eligibleOffer && tableCart?.nextOffer && (
              <div className="mb-4 rounded-xl border border-[#eec777]/25 bg-[#eec777]/5 p-3 flex items-center gap-2 text-xs text-[#eec777]">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  Add <strong>Rs. {tableCart.nextOffer.remaining.toFixed(2)}</strong> more to
                  unlock Rs. {tableCart.nextOffer.value.toFixed(0)} off!
                </span>
              </div>
            )}

            {/* Final Calculation Details */}
            <div className="space-y-3 bg-[#1e1e1e] p-4 rounded-xl border border-[#333]">
              <div className="flex justify-between items-center text-[15px]">
                <span className="text-gray-400">Subtotal</span>
                <span className="font-medium">Rs. {bill.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-[15px]">
                <span className="text-gray-400">
                  Tip Amount {bill.tipPercent > 0 ? `(${bill.tipPercent}%)` : ""}
                </span>
                <span className="font-medium text-[#eec777]">
                  Rs. {bill.tipAmount.toFixed(2)}
                </span>
              </div>
              {bill.discountAmount > 0 && (
                <div className="flex justify-between items-center text-[15px]">
                  <span className="text-gray-400">
                    Promotion
                    {eligibleOffer?.criteria ? (
                      <span className="block text-[11px] text-emerald-400/80">
                        {eligibleOffer.criteria}
                      </span>
                    ) : null}
                  </span>
                  <span className="font-medium text-emerald-400">
                    -Rs. {bill.discountAmount.toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center text-[15px]">
                <span className="text-gray-400 flex items-center gap-1">
                  Taxes (10%) <Info className="w-3.5 h-3.5 text-gray-500" />
                </span>
                <span className="font-medium">Rs. {bill.taxAmount.toFixed(2)}</span>
              </div>
              <div className="border-t border-[#333] pt-3 flex justify-between items-center">
                <span className="font-bold text-white">Final Total</span>
                <span className="font-bold text-[#eec777] text-lg">
                  Rs. {bill.finalAmount.toFixed(2)}
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Sticky Bottom Action */}
      {!isLoading && hasAnyItems && (
        <div className="sticky bottom-0 left-0 right-0 bg-[#1e1e1e]/85 backdrop-blur-xl border-t border-white/10 px-4 py-4 shadow-[0_-8px_30px_rgba(0,0,0,0.5)] z-40">
          <button
            type="button"
            disabled={!validTable || pending !== null}
            onClick={openPaymentModal}
            className="glass-btn-primary w-full font-bold py-3.5 rounded-full flex items-center justify-center gap-2 touch-manipulation disabled:opacity-50"
          >
            Pay Rs. {bill.finalAmount.toFixed(2)}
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
