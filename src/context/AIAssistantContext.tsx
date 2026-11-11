"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";
import { MenuItem } from "@/lib/data";

export interface ChatMessage {
  id: string;
  role: "ai" | "user";
  text: string;
  suggestions?: MenuItem[];
}

interface AIAssistantSharedState {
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
  const [messages, setMessages] = useState<ChatMessage[]>(DEFAULT_INITIAL_MESSAGES);
  const [lastViewedMeal, setLastViewedMeal] = useState<MenuItem | null>(null);
  const [pendingMealToOpen, setPendingMealToOpen] = useState<MenuItem | null>(null);
  const [tipPercent, setTipPercent] = useState<number>(7);
  const [paymentState, setPaymentState] = useState<
    "idle" | "processing" | "success" | "failure" | "cancelled"
  >("idle");
  const [paymentError, setPaymentError] = useState<string>("");

  return (
    <AIAssistantContext.Provider
      value={{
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
      }}
    >
      {children}
    </AIAssistantContext.Provider>
  );
}

export function useAIAssistant() {
  return useContext(AIAssistantContext);
}
