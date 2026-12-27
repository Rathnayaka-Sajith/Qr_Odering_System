"use client";

import { useParams } from "next/navigation";
import React, { createContext, useContext, useState, ReactNode } from "react";

export type CartItem = {
  id: string;
  restaurantId: string;
  title: string;
  price: number;
  image: string;
  quantity: number;
  guestId?: string;
};

interface CartContextType {
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, "quantity">) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, amount: number) => void;
  getCartTotal: () => number;
  clearCart: () => void;
  ready: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { restaurantId } = useParams<{ restaurantId: string }>();
  const [savedItems, setCart] = useState<CartItem[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const cart = savedItems.filter(item => item.restaurantId === restaurantId);

  // Load from localStorage on initial render
  React.useEffect(() => {
    try {
      const savedCart = localStorage.getItem("qmenu_cart_v2");
      if (savedCart) {
        setCart(JSON.parse(savedCart));
      }
    } catch (e) {
      console.error("Failed to load cart from localStorage", e);
    }
    setIsInitialized(true);
  }, []);

  // Save to localStorage whenever cart changes
  React.useEffect(() => {
    if (isInitialized) {
      try {
        localStorage.setItem("qmenu_cart_v2", JSON.stringify(savedItems));
      } catch (e) {
        console.error("Failed to save cart to localStorage", e);
      }
    }
  }, [savedItems, isInitialized]);

  const addToCart = (item: Omit<CartItem, "quantity">) => {
    const targetGuestId = item.guestId || "g1";
    setCart((prev) => {
      const existing = prev.find(
        (i) => i.id === item.id && (i.guestId || "g1") === targetGuestId
      );
      if (existing) {
        return prev.map((i) =>
<<<<<<< HEAD
          i.id === item.id && (i.guestId || "g1") === targetGuestId
            ? { ...i, quantity: i.quantity + 1 }
            : i
=======
          i.id === item.id ? { ...item, quantity: Math.min(50, i.quantity + 1) } : i
>>>>>>> 95ed37b430f892f530c96c1080d7a44082678964
        );
      }
      return [...prev, { ...item, guestId: targetGuestId, quantity: 1 }];
    });
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  const updateQuantity = (id: string, amount: number) => {
    setCart((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, quantity: Math.min(50, Math.max(0, i.quantity + amount)) } : i
      ).filter((i) => i.quantity > 0)
    );
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const clearCart = () => {
    setCart(previous => previous.filter(item => item.restaurantId !== restaurantId));
  };

  return (
    <CartContext.Provider
      value={{ cart, addToCart, removeFromCart, updateQuantity, getCartTotal, clearCart, ready: isInitialized }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
