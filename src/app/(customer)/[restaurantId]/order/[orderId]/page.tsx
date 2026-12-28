"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Gift, LogIn, Home, CheckCircle2, Clock } from "lucide-react";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";
import { orderStatusLabels } from "@/lib/admin-orders";
import { loadCustomerOrder, type CustomerOrder } from "@/lib/customer-checkout";
import { LOYALTY_CONFIG, POLL_INTERVALS_MS } from "@/lib/customer-config";

const PAYMENT_STATUS_LABELS = {
  PAID: "Paid",
  PENDING: "Unpaid",
  REFUNDED: "Refunded",
  FAILED: "Payment failed",
  CANCELLED: "Payment cancelled",
} as const;

/**
 * Displays live kitchen status, bill breakdown, and loyalty prompt for a placed order.
 */
export default function OrderTrackingPage() {
  const { restaurantId, orderId } = useParams<{
    restaurantId: string;
    orderId: string;
  }>();
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const loaded = await loadCustomerOrder(orderId, controller.signal);
        if (loaded.restaurantId !== restaurantId) {
          throw new Error("Order not found.");
        }
        if (controller.signal.aborted) return;
        setOrder(loaded);
        setError("");
        if (
          loaded.bill?.status === "PENDING" ||
          loaded.items.some(
            (item) => !["SERVED", "CANCELLED"].includes(item.status)
          )
        ) {
          timer = setTimeout(refresh, POLL_INTERVALS_MS.ORDER_STATUS);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : "Could not load the order."
          );
        }
      }
    }
    void refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [orderId, restaurantId]);

  const online = order?.bill?.method === "PAYHERE";
  const paymentStatus = order?.bill?.status;

  const menuHref = `/${restaurantId}/menu${
    order?.table ? `?table=${order.table}` : ""
  }`;
  const earnedPoints = order?.bill
    ? Math.max(
        LOYALTY_CONFIG.MIN_POINTS,
        Math.floor(Number(order.bill.amount) / LOYALTY_CONFIG.CURRENCY_PER_POINT)
      )
    : LOYALTY_CONFIG.FALLBACK_POINTS;

  return (
    <div className="min-h-full bg-[#111111] pb-12 font-sans text-white flex flex-col">
      {/* Top Navigation */}
      <div className="px-4 py-4 flex items-center justify-between bg-[#1e1e1e]/80 backdrop-blur-xl border-b border-white/10 sticky top-0 z-20">
        <div className="flex items-center">
          <Link
            href={menuHref}
            aria-label="Back to menu"
            className="glass-btn-icon w-9 h-9 rounded-full flex items-center justify-center mr-3"
          >
            <ArrowLeft className="w-5 h-5 text-gray-300" />
          </Link>
          <span className="font-bold text-lg">Order Status</span>
        </div>
        {order && (
          <span className="text-xs font-semibold text-[#eec777] bg-[#eec777]/10 border border-[#eec777]/30 px-3 py-1 rounded-full">
            Table {order.table}
          </span>
        )}
      </div>

      <main className="flex-1 space-y-5 px-4 py-5">
        {!order && !error && <AdminSkeleton view="orders" />}

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        {order && (
          <>
            {/* Live Order Status & Receipt Card */}
            <section className="space-y-4 rounded-2xl border border-white/10 bg-[#1a1a1a] p-5 shadow-xl">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {order.items.every((i) => i.status === "SERVED") ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <Clock className="w-5 h-5 text-[#eec777]" />
                  )}
                  <p className="font-semibold text-white" title={order.id}>
                    Order #{order.id.slice(-8)}
                  </p>
                </div>
                <p className="text-[#eec777] font-semibold text-sm">
                  Table {order.table}
                </p>
              </div>

              <ul className="divide-y divide-white/10">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex justify-between gap-3 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-gray-100">
                        {item.quantity} × {item.name}
                        {item.addedByName ? (
                          <span className="ml-2 text-xs text-[#eec777]/80">
                            ({item.addedByName})
                          </span>
                        ) : null}
                      </p>
                      <p className="text-gray-400 text-xs mt-0.5">
                        {online &&
                        paymentStatus !== "PAID" &&
                        item.status === "PLACED"
                          ? "Awaiting payment"
                          : orderStatusLabels[item.status]}
                      </p>
                    </div>
                    <p className="shrink-0 font-medium text-gray-200">
                      Rs. {item.subtotal}
                    </p>
                  </li>
                ))}
              </ul>

              {order.bill && (
                <div className="border-t border-white/10 pt-4 space-y-1.5 text-sm">
                  <p className="flex justify-between text-gray-400">
                    <span>Subtotal</span>
                    <span>Rs. {order.bill.subtotal}</span>
                  </p>
                  {Number(order.bill.tipAmount) > 0 && (
                    <p className="flex justify-between text-gray-400">
                      <span>Tip ({order.bill.tipPercent}%)</span>
                      <span className="text-[#eec777]">
                        Rs. {order.bill.tipAmount}
                      </span>
                    </p>
                  )}
                  {Number(order.bill.discountAmount) > 0 && (
                    <p className="flex justify-between text-emerald-400">
                      <span>Promotion</span>
                      <span>-Rs. {order.bill.discountAmount}</span>
                    </p>
                  )}
                  {Number(order.bill.taxAmount) > 0 && (
                    <p className="flex justify-between text-gray-400">
                      <span>Taxes</span>
                      <span>Rs. {order.bill.taxAmount}</span>
                    </p>
                  )}
                  <p className="flex justify-between font-bold text-base pt-2 border-t border-white/10">
                    <span>Total</span>
                    <span className="text-[#eec777]">
                      Rs. {order.bill.amount}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    {online ? "Card" : "Cash"} · {PAYMENT_STATUS_LABELS[order.bill.status]}
                  </p>
                  {online && paymentStatus === "PENDING" && (
                    <p className="mt-2 text-xs text-gray-400">
                      Waiting for PayHere confirmation. This page updates
                      automatically.
                    </p>
                  )}
                  {online &&
                    (paymentStatus === "FAILED" ||
                      paymentStatus === "CANCELLED") && (
                      <Link
                        href={`/${restaurantId}/payment/card?order=${encodeURIComponent(
                          orderId
                        )}`}
                        className="mt-3 inline-block text-sm text-[#eec777] underline"
                      >
                        Retry payment
                      </Link>
                    )}
                </div>
              )}
            </section>

            {/* Collect Loyalty Points / Sign In Card */}
            <section className="rounded-2xl border border-[#eec777]/25 bg-gradient-to-b from-[#1e1e1e] to-[#161616] p-5 text-center shadow-xl">
              <div className="w-12 h-12 rounded-full bg-[#eec777]/15 border border-[#eec777]/30 flex items-center justify-center mx-auto mb-3 shadow-[0_0_20px_rgba(238,199,119,0.18)]">
                <Gift className="w-6 h-6 text-[#eec777]" />
              </div>
              <h2 className="font-bold text-white text-base mb-1">
                Collect Your Loyalty Points!
              </h2>
              <p className="text-xs text-gray-400 mb-4 leading-relaxed">
                Sign in to earn{" "}
                <span className="text-[#eec777] font-semibold">
                  +{earnedPoints} points
                </span>{" "}
                from this order and unlock exclusive discounts on your next
                visit.
              </p>
              <Link
                href={`/auth/signin?orderId=${encodeURIComponent(
                  order.id
                )}&restaurantId=${encodeURIComponent(restaurantId)}`}
                className="glass-btn-primary w-full font-bold py-3 rounded-full flex items-center justify-center gap-2 text-sm"
              >
                <LogIn className="w-4 h-4" />
                Sign In to Collect Points
              </Link>
              <p className="text-xs text-gray-400 mt-3">
                New here?{" "}
                <Link
                  href="/auth/register"
                  className="text-[#eec777] font-semibold hover:underline"
                >
                  Create an account
                </Link>
              </p>
            </section>
          </>
        )}

        {/* Back to Menu / Homepage Button */}
        <div className="pt-1 flex justify-center">
          <Link
            href={menuHref}
            className="glass-btn-secondary w-full text-sm font-semibold py-3.5 rounded-full flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4 text-[#eec777]" />
            Back to Menu
          </Link>
        </div>
      </main>
    </div>
  );
}
