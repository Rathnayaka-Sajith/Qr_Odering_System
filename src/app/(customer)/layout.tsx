import { Suspense } from "react";
import { AdminRouteSkeleton } from "@/components/admin/AdminSkeleton";
import { CartProvider } from "./CartContext";
import { AIAssistantProvider } from "@/context/AIAssistantContext";
import { GlobalCustomerAssistant } from "@/components/GlobalCustomerAssistant";

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md p-6"><AdminRouteSkeleton /></div>}>
    <CartProvider>
      <AIAssistantProvider>
        <div className="min-h-screen bg-[#111111] sm:bg-[#0a0a0a] flex items-start sm:items-center justify-center sm:py-8">
          <div className="w-full min-h-screen sm:min-h-0 sm:h-[850px] sm:w-[400px] sm:rounded-[40px] sm:overflow-hidden sm:shadow-2xl bg-[#111111] relative text-white sm:border border-[#222] flex flex-col">
            <div className="flex-1 sm:overflow-y-auto scrollbar-hide relative">
              {children}
              <GlobalCustomerAssistant />
            </div>
          </div>
        </div>
      </AIAssistantProvider>
    </CartProvider>
    </Suspense>
  );
}
