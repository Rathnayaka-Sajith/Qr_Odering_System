"use client";

import { useState } from "react";
import { usePathname, useParams, useRouter } from "next/navigation";
import { DraggableFAB } from "@/components/DraggableFAB";
import { AIAssistantModal } from "@/components/AIAssistantModal";
import { useCart } from "@/app/(customer)/CartContext";
import { useAIAssistant } from "@/context/AIAssistantContext";
import { MenuItem } from "@/lib/data";

export function GlobalCustomerAssistant() {
  const pathname = usePathname();
  const params = useParams();
  const router = useRouter();
  const { cart } = useCart();
  const sharedAI = useAIAssistant();

  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [isFABHidden, setIsFABHidden] = useState(false);
  const [fabCenter, setFabCenter] = useState<{ x: number; y: number } | null>(null);

  // MenuPage already mounts its own DraggableFAB + AIAssistantModal directly
  if (!pathname || pathname.endsWith("/menu")) {
    return null;
  }

  const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0);
  const restaurantId = (params?.restaurantId as string) || "le-bistro";

  const handleSelectMealFromOtherPage = (meal: MenuItem) => {
    if (sharedAI) {
      sharedAI.setPendingMealToOpen(meal);
      sharedAI.setLastViewedMeal(meal);
    }
    router.push(`/${restaurantId}/menu`);
  };

  return (
    <>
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
          onSelectMeal={handleSelectMealFromOtherPage}
          currentContext={{
            activeCategory: "All",
            searchQuery: "",
            cartItemCount,
            selectedMeal: null,
          }}
        />
      )}
    </>
  );
}
