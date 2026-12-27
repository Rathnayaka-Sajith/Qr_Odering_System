"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { MenuItem } from "@/lib/data";
import { AI_DEFAULTS, BILLING_CONFIG } from "@/lib/ai/config";
import {
  DEFAULT_TABLE_MEMORY,
  OrderedItemRecord,
  TableAIMemory,
  normalizeTableMemory,
  resolveMealIdFromTitle,
} from "@/lib/ai/types";

export interface ChatMessage {
  id: string;
  role: "ai" | "user";
  text: string;
  suggestions?: MenuItem[];
}

export type { TableAIMemory as SessionMemory, OrderedItemRecord };

interface AIAssistantSharedState {
  sessionId: string;
  guestId: string;
  setGuestId: (id: string) => void;
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  lastViewedMeal: MenuItem | null;
  setLastViewedMeal: (meal: MenuItem | null) => void;
  pendingMealToOpen: MenuItem | null;
  setPendingMealToOpen: (meal: MenuItem | null) => void;
  tipPercent: number;
  setTipPercent: (tip: number) => void;
  paymentState: "idle" | "processing" | "success" | "failure" | "cancelled";
  setPaymentState: (state: "idle" | "processing" | "success" | "failure" | "cancelled") => void;
  paymentError: string;
  setPaymentError: (err: string) => void;
  tableMemory: TableAIMemory;
  setTableMemory: React.Dispatch<React.SetStateAction<TableAIMemory>>;
  sessionMemory: TableAIMemory;
  setSessionMemory: React.Dispatch<React.SetStateAction<TableAIMemory>>;
  adaptiveQuickChips: string[];
  setAdaptiveQuickChips: React.Dispatch<React.SetStateAction<string[]>>;
  recordOrderedItems: (
    cartItems: { id: number; title: string; price: number; quantity: number; guestId?: string }[]
  ) => void;
  refreshAuthoritativeSession: () => Promise<void>;
  resetSession: () => void;
}

const DEFAULT_INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "1",
    role: "ai",
    text: "Hello! I'm your personal dining assistant. What are you in the mood for today?",
  },
];

const AIAssistantContext = createContext<AIAssistantSharedState | undefined>(undefined);

export function AIAssistantProvider({ children }: { children: ReactNode }) {
  const [sessionId, setSessionId] = useState<string>(AI_DEFAULTS.sessionId);
  const [guestId, setGuestId] = useState<string>(AI_DEFAULTS.primaryGuestId);
  const [messages, setMessages] = useState<ChatMessage[]>(DEFAULT_INITIAL_MESSAGES);
  const [lastViewedMeal, setLastViewedMeal] = useState<MenuItem | null>(null);
  const [pendingMealToOpen, setPendingMealToOpen] = useState<MenuItem | null>(null);
  const [tipPercent, setTipPercent] = useState<number>(BILLING_CONFIG.defaultTipPercent);
  const [paymentState, setPaymentState] = useState<
    "idle" | "processing" | "success" | "failure" | "cancelled"
  >("idle");
  const [paymentError, setPaymentError] = useState<string>("");
  const [tableMemory, setTableMemory] = useState<TableAIMemory>(DEFAULT_TABLE_MEMORY);
  const [adaptiveQuickChips, setAdaptiveQuickChips] = useState<string[]>([]);

  const loadFromServer = useCallback(async (sid: string) => {
    try {
      const res = await fetch(`/api/ai-assistant?sessionId=${encodeURIComponent(sid)}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.memory) {
        setTableMemory(normalizeTableMemory(data.memory));
      }
      if (Array.isArray(data.messages) && data.messages.length > 0) {
        setMessages([
          ...DEFAULT_INITIAL_MESSAGES,
          ...data.messages.map((m: { id: string; role: "user" | "ai"; text: string; suggestions?: MenuItem[] }) => ({
            id: m.id,
            role: m.role,
            text: m.text,
            suggestions: m.suggestions,
          })),
        ]);
      }
    } catch (err) {
      console.error("Failed to load authoritative AI session:", err);
    }
  }, []);

  // Resolve optional ?session= / ?guest= from URL and hydrate from Supabase OrderSession
  useEffect(() => {
    let activeSession: string = AI_DEFAULTS.sessionId;
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlSession = params.get("session")?.trim();
      const urlGuest = params.get("guest")?.trim();
      if (urlSession) {
        activeSession = urlSession;
        setSessionId(urlSession);
      }
      if (urlGuest) {
        setGuestId(urlGuest);
      }
    }
    loadFromServer(activeSession);
  }, [loadFromServer]);

  const refreshAuthoritativeSession = useCallback(async () => {
    await loadFromServer(sessionId);
  }, [loadFromServer, sessionId]);

  const recordOrderedItems = useCallback(
    (cartItems: { id: number; title: string; price: number; quantity: number; guestId?: string }[]) => {
      if (!cartItems || cartItems.length === 0) return;
      const nowIso = new Date().toISOString();
      const newRecords: OrderedItemRecord[] = cartItems.map((item) => ({
        mealId: resolveMealIdFromTitle(item.title),
        title: item.title,
        price: item.price,
        quantity: item.quantity,
        guestId: item.guestId || guestId || AI_DEFAULTS.primaryGuestId,
        orderedAt: nowIso,
      }));

      setTableMemory((prev) => ({
        ...prev,
        orderedItems: [...prev.orderedItems, ...newRecords],
      }));

      fetch("/api/ai-assistant", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          items: cartItems.map((cartItem) => ({
            title: cartItem.title,
            price: cartItem.price,
            quantity: cartItem.quantity,
            guestId: cartItem.guestId || guestId || AI_DEFAULTS.primaryGuestId,
          })),
        }),
      }).catch((err) => {
        console.error("Failed to persist ordered items to Supabase:", err);
      });
    },
    [guestId, sessionId]
  );

  const resetSession = useCallback(() => {
    setMessages(DEFAULT_INITIAL_MESSAGES);
    setTableMemory(DEFAULT_TABLE_MEMORY);
    setLastViewedMeal(null);
    setAdaptiveQuickChips([]);
  }, []);

  return (
    <AIAssistantContext.Provider
      value={{
        sessionId,
        guestId,
        setGuestId,
        messages,
        setMessages,
        lastViewedMeal,
        setLastViewedMeal,
        pendingMealToOpen,
        setPendingMealToOpen,
        tipPercent,
        setTipPercent,
        paymentState,
        setPaymentState,
        paymentError,
        setPaymentError,
        tableMemory,
        setTableMemory,
        sessionMemory: tableMemory,
        setSessionMemory: setTableMemory,
        adaptiveQuickChips,
        setAdaptiveQuickChips,
        recordOrderedItems,
        refreshAuthoritativeSession,
        resetSession,
      }}
    >
      {children}
    </AIAssistantContext.Provider>
  );
}

export function useAIAssistant() {
  return useContext(AIAssistantContext);
}
