"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingBag,
  Grid2X2,
  Users,
  Pencil,
  Check,
  Sparkles,
} from "lucide-react";
import { useCart } from "../../CartContext";
import { tableSearch } from "@/lib/customer-checkout";
import {
  getOrCreateGuestIdentity,
  updateGuestDisplayName,
  type TableCartResponse,
} from "@/lib/guest-identity";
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

  const [guestToken, setGuestToken] = useState("");
  const [guestName, setGuestName] = useState("Guest");
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [savingName, setSavingName] = useState(false);

  const [tableCart, setTableCart] = useState<TableCartResponse | null>(null);
  const [loadingShared, setLoadingShared] = useState(true);
  const [mutatingItemId, setMutatingItemId] = useState<string | null>(null);

  useEffect(() => {
    const id = getOrCreateGuestIdentity();
    setGuestToken(id.guestToken);
    setGuestName(id.guestName);
    setNameInput(id.guestName === "Guest" ? "" : id.guestName);
  }, []);

  // Resolve active table from URL, sessionStorage, or backend API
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
      // ignore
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

  const fetchSharedCart = useCallback(
    async (signal?: AbortSignal) => {
      if (!restaurantId || !resolvedTable || !guestToken) return;
      try {
        const res = await fetch(
          `/api/table-cart?restaurantId=${encodeURIComponent(restaurantId)}&table=${encodeURIComponent(resolvedTable)}&guestToken=${encodeURIComponent(guestToken)}`,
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
        // keep existing state on transient errors
      } finally {
        if (!signal?.aborted) setLoadingShared(false);
      }
    },
    [restaurantId, resolvedTable, guestToken]
  );

  // Initial load + live 4s polling so other guests' items appear in real time
  useEffect(() => {
    if (!resolvedTable || !guestToken) return;
    const controller = new AbortController();
    void fetchSharedCart(controller.signal);
    const interval = setInterval(() => {
      void fetchSharedCart(controller.signal);
    }, 4000);

    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [resolvedTable, guestToken, fetchSharedCart]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingName(true);
    try {
      const updated = await updateGuestDisplayName(nameInput || "Guest");
      setGuestName(updated.displayName);
      setIsEditingName(false);
      await fetchSharedCart();
    } finally {
      setSavingName(false);
    }
  };

  const handleOwnQuantityChange = async (
    itemId: string,
    currentQty: number,
    delta: number
  ) => {
    const nextQty = Math.min(50, Math.max(0, currentQty + delta));
    updateQuantity(itemId, delta);

    if (!resolvedTable || !guestToken) return;
    setMutatingItemId(itemId);
    try {
      const res = await fetch("/api/table-cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantId,
          table: Number(resolvedTable),
          guestToken,
          itemId,
          quantity: nextQty,
        }),
      });
      if (res.ok) {
        const data: TableCartResponse = await res.json();
        setTableCart(data);
      }
    } finally {
      setMutatingItemId(null);
    }
  };

  const effectiveQuery = (() => {
    if (urlQuery) return urlQuery;
    if (!resolvedTable) return "";
    const qs = new URLSearchParams({ table: resolvedTable });
    if (resolvedToken) qs.set("t", resolvedToken);
    return `?${qs.toString()}`;
  })();

  const sharedGroups = tableCart?.groups ?? [];
  const hasSharedItems = (tableCart?.totalItems ?? 0) > 0;
  const mySharedGroup = sharedGroups.find((g) => g.isCurrentUser);
  const otherGroups = sharedGroups.filter((g) => !g.isCurrentUser);

  // Fallback to local cart if user added items offline before shared cart synced
  const myItems =
    mySharedGroup?.items ??
    (!hasSharedItems
      ? cart.map((c) => ({
          cartItemId: c.id,
          itemId: c.id,
          title: c.title,
          price: c.price,
          image: c.image || "/restaurant-logo.png",
          quantity: c.quantity,
          subtotal: c.price * c.quantity,
          availabilityStatus: "AVAILABLE",
        }))
      : []);

  const totalItems = hasSharedItems
    ? tableCart!.totalItems
    : cart.reduce((sum, i) => sum + i.quantity, 0);
  const groupSubtotal = hasSharedItems ? tableCart!.groupSubtotal : getCartTotal();
  const groupName =
    tableCart?.groupName ||
    (guestName !== "Guest" ? `${guestName}'s Group` : `Table ${resolvedTable ?? ""} Group`.trim());

  const isLoading = !ready || (Boolean(resolvedTable) && loadingShared && !tableCart);

  return (
    <div className="min-h-full bg-[#111111] pb-36 font-sans text-white flex flex-col relative">
      {/* Top Navigation */}
      <div className="px-4 py-4 flex items-center justify-between bg-[#1e1e1e]/80 backdrop-blur-xl border-b border-white/10 sticky top-0 z-20">
        <div className="flex items-center">
          <Link
            href={`/${restaurantId}/menu${effectiveQuery}`}
            aria-label="Back to menu"
            className="glass-btn-icon w-9 h-9 rounded-full flex items-center justify-center mr-3"
          >
            <ArrowLeft className="w-5 h-5 text-gray-300" />
          </Link>
          <span className="font-bold text-lg">Your Orders</span>
        </div>
        <span className="text-[#eec777] font-semibold text-xs bg-[#eec777]/10 border border-[#eec777]/30 px-3 py-1 rounded-full flex items-center gap-1.5">
          <Grid2X2 className="w-3.5 h-3.5" />
          {resolvedTable ? `Table ${resolvedTable}` : "Dine In"}
        </span>
      </div>

      <div className="px-4 py-5 flex-grow">
        {/* Table Session Info Bar */}
        <div className="flex justify-between items-center mb-5 border border-[#333] p-3.5 rounded-xl bg-[#1a1a1a]">
          <div className="flex items-center gap-2 text-sm text-gray-300">
            <Users className="w-4 h-4 text-[#eec777]" />
            <span>
              {Math.max(1, sharedGroups.length)}{" "}
              {Math.max(1, sharedGroups.length) === 1 ? "diner" : "diners"} · {totalItems}{" "}
              {totalItems === 1 ? "item" : "items"}
            </span>
          </div>
          {!isEditingName ? (
            <button
              type="button"
              onClick={() => {
                setNameInput(guestName === "Guest" ? "" : guestName);
                setIsEditingName(true);
              }}
              className="text-xs font-medium text-[#eec777] flex items-center gap-1 hover:underline"
            >
              <span>{guestName === "Guest" ? "Set your name" : guestName}</span>
              <Pencil className="w-3 h-3" />
            </button>
          ) : (
            <form onSubmit={handleSaveName} className="flex items-center gap-1.5">
              <input
                type="text"
                autoFocus
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Your name..."
                maxLength={40}
                className="w-28 bg-[#111] border border-[#eec777]/60 rounded-lg px-2 py-1 text-xs text-white outline-none"
              />
              <button
                type="submit"
                disabled={savingName}
                className="bg-[#eec777] text-black rounded-lg p-1"
                aria-label="Save name"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>

        {/* Group Title */}
        <h2 className="text-2xl font-bold mb-6">{groupName}</h2>

        {isLoading ? (
          <AdminSkeleton view="menu" />
        ) : totalItems === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <div className="w-16 h-16 bg-[#1e1e1e] border border-[#333] rounded-full flex items-center justify-center mb-4">
              <ShoppingBag className="w-7 h-7 text-gray-500" />
            </div>
            <h3 className="text-lg font-bold text-gray-200 mb-1">No items at this table yet</h3>
            <p className="text-sm text-gray-400 mb-6 max-w-[260px]">
              Add dishes from the menu—anyone scanning Table {resolvedTable || ""} will see and share this cart live.
            </p>
            <Link
              href={`/${restaurantId}/menu${effectiveQuery}`}
              className="glass-btn-primary px-6 py-3 rounded-full text-sm font-bold inline-flex items-center gap-2"
            >
              Browse Menu
            </Link>
          </div>
        ) : (
          <>
            {/* Current User's Group */}
            <div className="mb-6">
              <h3 className="font-bold mb-4 text-[15px] text-gray-300">
                {guestName} <span className="text-[#eec777] font-normal">(you)</span>
              </h3>

              {myItems.length === 0 ? (
                <p className="text-sm text-gray-500 mb-4 border-b border-[#333] pb-4">
                  You haven&apos;t added anything yet.
                </p>
              ) : (
                myItems.map((item, index) => (
                  <div
                    key={item.itemId}
                    className={`flex gap-4 mb-4 ${
                      index === myItems.length - 1 ? "border-b border-[#333] pb-4" : ""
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
                        <h4 className="font-bold text-sm text-gray-100 truncate">
                          {item.title}
                        </h4>
                        <p className="text-gray-400 text-xs mt-0.5">
                          Price per 1, Rs. {item.price.toFixed(2)}
                        </p>
                      </div>
                      <div className="flex justify-between items-center mt-2">
                        <span className="font-semibold text-[#eec777] text-sm">
                          Rs. {item.subtotal.toFixed(2)}
                        </span>
                        <div className="flex items-center gap-1 bg-white/[0.06] backdrop-blur-md rounded-full border border-white/10 px-1 py-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
                          <button
                            type="button"
                            disabled={mutatingItemId === item.itemId}
                            aria-label={`Remove one ${item.title}`}
                            onClick={() =>
                              void handleOwnQuantityChange(item.itemId, item.quantity, -1)
                            }
                            className="glass-btn-icon w-8 h-8 flex items-center justify-center rounded-full disabled:opacity-40"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="font-medium text-sm w-6 text-center">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={
                              mutatingItemId === item.itemId || item.quantity >= 50
                            }
                            aria-label={`Add one ${item.title}`}
                            onClick={() =>
                              void handleOwnQuantityChange(item.itemId, item.quantity, 1)
                            }
                            className="glass-btn-icon w-8 h-8 flex items-center justify-center rounded-full disabled:opacity-40"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}

              <Link
                href={`/${restaurantId}/menu${effectiveQuery}`}
                className="glass-btn-outline-gold px-6 py-3 rounded-full text-sm font-medium inline-flex items-center gap-2 mt-1"
              >
                Add Items <Plus className="w-4 h-4" />
              </Link>
            </div>

            {/* Other Diners in the Same Table Session */}
            {otherGroups.map((group) => (
              <div key={group.customerId} className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-[15px] text-gray-300">
                    {group.guestName}
                  </h3>
                  <span className="text-xs text-gray-500">Same table session</span>
                </div>

                {group.items.map((item, idx) => (
                  <div
                    key={item.cartItemId}
                    className={`flex gap-4 mb-4 ${
                      idx === group.items.length - 1 ? "border-b border-[#333] pb-4" : ""
                    }`}
                  >
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-[#1e1e1e] border border-[#333] shrink-0">
                      <Image
                        src={item.image || "/restaurant-logo.png"}
                        alt={item.title}
                        fill
                        sizes="80px"
                        className="object-cover opacity-90"
                        unoptimized
                      />
                    </div>
                    <div className="flex flex-col justify-between flex-grow py-0.5 min-w-0">
                      <div>
                        <h4 className="font-bold text-sm text-gray-100 truncate">
                          {item.title}
                        </h4>
                        <p className="text-gray-400 text-xs mt-0.5">
                          Price per 1, Rs. {item.price.toFixed(2)}
                        </p>
                      </div>
                      <div className="flex justify-between items-center mt-2">
                        <span className="font-semibold text-[#eec777] text-sm">
                          Rs. {item.subtotal.toFixed(2)}
                        </span>
                        <div className="flex items-center gap-3 bg-[#1e1e1e] rounded-full border border-[#444] px-2.5 py-1 opacity-55">
                          <button type="button" className="text-gray-500" disabled>
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-medium text-sm w-4 text-center">
                            {item.quantity}
                          </span>
                          <button type="button" className="text-gray-500" disabled>
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}

            {/* Promo Hint Banner */}
            {tableCart?.eligibleOffer ? (
              <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-center gap-2.5 text-xs text-emerald-300">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  Promo unlocked:{" "}
                  <strong>-Rs. {tableCart.eligibleOffer.discountAmount.toFixed(2)}</strong>{" "}
                  {tableCart.eligibleOffer.criteria ? `(${tableCart.eligibleOffer.criteria})` : ""}
                </span>
              </div>
            ) : tableCart?.nextOffer ? (
              <div className="mb-4 rounded-xl border border-[#eec777]/25 bg-[#eec777]/5 p-3 flex items-center gap-2.5 text-xs text-[#eec777]">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  Add <strong>Rs. {tableCart.nextOffer.remaining.toFixed(2)}</strong> more as a
                  table to save Rs. {tableCart.nextOffer.value.toFixed(0)}!
                </span>
              </div>
            ) : null}
          </>
        )}
      </div>

      {/* Sticky Bottom Action */}
      {!isLoading && totalItems > 0 && (
        <div className="sticky bottom-0 left-0 right-0 bg-[#1e1e1e]/85 backdrop-blur-xl border-t border-white/10 px-4 py-4 z-40 shadow-[0_-8px_30px_rgba(0,0,0,0.5)]">
          <div className="flex justify-between items-center mb-4">
            <span className="font-bold text-gray-300">
              {otherGroups.length > 0 ? "Group Subtotal" : "Subtotal"}
            </span>
            <span className="font-bold text-[#eec777]">Rs. {groupSubtotal.toFixed(2)}</span>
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
