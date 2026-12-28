"use client";

import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { X, ArrowUp } from "lucide-react";
import { ALL_ITEMS, MenuItem } from "@/lib/data";
import {
  ANIMATION_TIMINGS_MS,
  DEFAULT_RESTAURANT_ID,
} from "@/lib/customer-config";
import { useCart } from "@/app/(customer)/CartContext";
import { useAIAssistant, ChatMessage } from "@/context/AIAssistantContext";
import { usePathname, useParams, useRouter } from "next/navigation";

interface AppContext {
  activeCategory: string;
  searchQuery: string;
  cartItemCount: number;
  selectedMeal: MenuItem | null;
  selectedPortionIdx?: number;
  modalQuantity?: number;
}

interface AIAssistantModalProps {
  onClose: () => void;
  onStartClose: () => void;
  onSelectMeal: (meal: MenuItem) => void;
  currentContext?: AppContext;
  originPos?: { x: number; y: number } | null;
}

export function AIAssistantModal({ onClose, onStartClose, onSelectMeal, currentContext, originPos }: AIAssistantModalProps) {
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [visible, setVisible] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const messageIdRef = useRef(1);

  const nextMessageId = () => {
    messageIdRef.current += 1;
    return `msg-${messageIdRef.current}`;
  };

  const { cart, addToCart } = useCart();
  const sharedAI = useAIAssistant();
  const pathname = usePathname();
  const params = useParams();
  const router = useRouter();

  const [localMessages, setLocalMessages] = useState<ChatMessage[]>([
    {
      id: "1",
      role: "ai",
      text: "Hello! I'm your personal dining assistant. What are you in the mood for today?",
    }
  ]);

  const messages = sharedAI ? sharedAI.messages : localMessages;
  const setMessages = sharedAI ? sharedAI.setMessages : setLocalMessages;

  // Detect current customer route for context awareness
  const getCurrentRoute = (): "menu" | "cart" | "checkout" | "payment" | "order-tracking" | "success" => {
    if (!pathname) return "menu";
    if (pathname.includes("/payment")) return "payment";
    if (pathname.includes("/checkout")) return "checkout";
    if (pathname.includes("/cart")) return "cart";
    if (pathname.includes("/order")) return "order-tracking";
    if (pathname.includes("/success")) return "success";
    return "menu";
  };

  // Trigger the CSS open animation on next frame (so transition fires)
  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Lock body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = "unset"; };
  }, []);

  // Auto scroll to bottom of chat
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  // Close: immediately show FAB, then animate out, then unmount
  const handleClose = () => {
    onStartClose();        // FAB starts fading in right now
    setVisible(false);    // chat starts shrinking right now
    setTimeout(onClose, ANIMATION_TIMINGS_MS.AI_MODAL_CLOSE); // unmount after animation completes
  };

  const getQuickChips = () => {
    const route = getCurrentRoute();
    const activeMeal = currentContext?.selectedMeal;

    if (activeMeal) {
      const mealName = activeMeal.title;
      return [
        `Is the ${mealName} spicy?`,
        `How big is the ${mealName} portion?`,
        `What are the ingredients?`,
        `What pairs well with ${mealName}?`
      ];
    }
    if (route === "checkout" || route === "payment") {
      return [
        `Explain my total bill & taxes`,
        `Split bill for our group`,
        `Pay at Table vs Card?`
      ];
    }
    if (currentContext?.cartItemCount && currentContext.cartItemCount > 0) {
      return [`Suggest a dessert`, `How do I checkout?`, `Are there combos?`, `Split group bill`];
    }
    return ["🔥 Spicy & Heavy", "🥗 Light & Healthy", "🍛 Indian & Sri Lankan Mix", "🚫 Nut Allergy"];
  };

  const handleSend = async (text: string) => {
    if (!text.trim() || isTyping) return;

    const trimmed = text.trim();
    const userMsg: ChatMessage = { id: nextMessageId(), role: "user", text: trimmed };
    const updatedHistory = [...messages, userMsg];

    setMessages(prev => [...prev, userMsg]);
    setInputText("");
    setIsTyping(true);

    try {
      const restaurantId = (params?.restaurantId as string) || DEFAULT_RESTAURANT_ID;
      const urlTableParam = new URLSearchParams(window.location.search).get("table");
      const parsedTableNumber =
        urlTableParam && Number.isInteger(Number(urlTableParam)) && Number(urlTableParam) > 0
          ? Number(urlTableParam)
          : null;
      const response = await fetch("/api/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: updatedHistory.slice(-8).map(m => ({ role: m.role, text: m.text })),
          context: {
            restaurantId,
            tableNumber: parsedTableNumber,
            currentRoute: getCurrentRoute(),
            activeCategory: currentContext?.activeCategory || "All",
            searchQuery: currentContext?.searchQuery || "",
            cartItemCount: cart.reduce((sum, i) => sum + i.quantity, 0),
            selectedMeal: currentContext?.selectedMeal || null,
            selectedMealId: currentContext?.selectedMeal?.id || null,
            selectedPortionIdx: currentContext?.selectedPortionIdx ?? 0,
            modalQuantity: currentContext?.modalQuantity ?? 1,
            lastViewedMealId: sharedAI?.lastViewedMeal?.id || null,
            cart: cart.map(item => ({
              id: item.id,
              title: item.title,
              price: item.price,
              quantity: item.quantity,
            })),
            tipPercent: sharedAI?.tipPercent ?? 7,
            paymentState: sharedAI?.paymentState ?? "idle",
            paymentError: sharedAI?.paymentError ?? "",
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Assistant API error");
      }

      const data = await response.json();

      // Execute validated clientAction if explicitly requested by the user (e.g. "Add Kottu to cart")
      if (data.clientAction && data.clientAction.type === "ADD_TO_CART" && data.clientAction.mealId) {
        const meal = ALL_ITEMS.find(i => i.id === Number(data.clientAction.mealId));
        const restaurantId = params?.restaurantId;
        if (meal && typeof restaurantId === "string") {
          const menuResponse = await fetch(`/api/customer-menu?restaurantId=${encodeURIComponent(restaurantId)}`);
          const menuData = await menuResponse.json();
          const available = menuResponse.ok && menuData.items.find((item: { title: string }) =>
            item.title.toLowerCase() === meal.title.toLowerCase()
          );
          const quantity = Number(data.clientAction.quantity || 1);
          if (available && Number.isInteger(quantity) && quantity > 0 && quantity <= 50) {
            for (let i = 0; i < quantity; i++) {
              addToCart({ id: available.id, restaurantId, title: available.title, price: available.price, image: available.image });
            }
          } else {
            data.reply = 'This item is unavailable on the current restaurant menu.';
            data.message = data.reply;
          }
        }
      } else if (data.clientAction && data.clientAction.type === "NAVIGATE" && data.clientAction.route) {
        const restaurantId = (params?.restaurantId as string) || DEFAULT_RESTAURANT_ID;
        handleClose();
        const currentQuery = new URLSearchParams(window.location.search);
        const table = currentQuery.get("table");
        const qr = currentQuery.get("t");
        const query = new URLSearchParams();
        if (table) query.set("table", table);
        if (qr) query.set("t", qr);
        router.push(`/${restaurantId}/${data.clientAction.route}${query.size ? "?" + query : ""}`);
      }

      setMessages(prev => [
        ...prev,
        {
          id: nextMessageId(),
          role: "ai",
          text: data.reply || "Here are some great options from our menu!",
          suggestions: Array.isArray(data.suggestions) && data.suggestions.length > 0 ? data.suggestions : undefined,
        },
      ]);
    } catch {
      setMessages(prev => [
        ...prev,
        {
          id: nextMessageId(),
          role: "ai",
          text: "Here are some of our signature Sri Lankan dishes you can explore right now!",
          suggestions: ALL_ITEMS.slice(0, 2),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  // Build transform-origin from the exact pixel center of the FAB button
  const transformOrigin = originPos
    ? `${originPos.x}px ${originPos.y}px`
    : "center center";

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[190]"
        style={{
          backgroundColor: "rgba(0,0,0,0.6)",
          backdropFilter: visible ? "blur(4px)" : "blur(0px)",
          opacity: visible ? 1 : 0,
          transition: "opacity 500ms ease, backdrop-filter 500ms ease",
        }}
        onClick={handleClose}
      />

      {/* Full-screen scale wrapper — this is what animates from the button */}
      <div
        className="fixed inset-0 z-[200] flex flex-col justify-end items-center pb-6 px-4 pt-16 pointer-events-none"
        style={{
          transformOrigin,
          transform: visible ? "scale(1)" : "scale(0)",
          opacity: visible ? 1 : 0,
          transition: "transform 500ms cubic-bezier(0.22, 1, 0.36, 1), opacity 400ms ease",
        }}
      >
        {/* HUD Container */}
        <div
          className="w-full max-w-[450px] bg-[#161616]/80 backdrop-blur-xl flex flex-col gap-4 relative max-h-[85vh] rounded-3xl overflow-hidden pointer-events-auto shadow-2xl shadow-black/50 border border-white/10"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Chat History */}
          <div
            ref={scrollRef}
            className="flex flex-col gap-5 overflow-y-auto scrollbar-hide w-full flex-shrink overscroll-contain pt-10 px-4"
            style={{
              WebkitMaskImage: "linear-gradient(to top, black 85%, transparent 100%)",
              maskImage: "linear-gradient(to top, black 85%, transparent 100%)",
            }}
          >
            {messages.map((msg) => (
              <div key={msg.id} className={`flex flex-col w-full flex-shrink-0 ${msg.role === "user" ? "items-end" : "items-start"} animate-in fade-in slide-in-from-bottom-4 duration-500`}>
                <div className={`p-4 rounded-2xl text-[14px] leading-relaxed shadow-lg max-w-[90%] whitespace-pre-line ${
                  msg.role === "user"
                    ? "bg-[#eec777] text-black rounded-tr-sm"
                    : "bg-[#1e1e1e]/90 backdrop-blur-md border border-[#444] text-gray-100 rounded-tl-sm"
                }`}>
                  {msg.text}
                </div>

                {/* Inline Food Suggestions */}
                {msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 mt-3 w-full sm:w-[320px] max-w-[100%]">
                    {msg.suggestions.map(item => (
                      <div
                        key={item.id}
                        onClick={() => { onSelectMeal(item); handleClose(); }}
                        className="bg-[#161616] border border-[#333] rounded-xl overflow-hidden cursor-pointer active:scale-95 transition-transform touch-manipulation flex flex-col relative group"
                      >
                        <div className="absolute inset-0 bg-[#eec777]/10 opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none"></div>
                        <div className="h-20 w-full relative">
                          <Image
                            src={item.image}
                            alt={item.title}
                            fill
                            sizes="160px"
                            className="object-cover"
                            unoptimized
                          />
                          <div className="absolute top-1.5 right-1.5 bg-black/80 px-1.5 py-0.5 rounded border border-[#eec777]/30 z-20">
                            <span className="text-[#eec777] text-[10px] font-bold">Rs. {item.portions[0].price}</span>
                          </div>
                        </div>
                        <div className="p-2 flex-grow flex items-center">
                          <h4 className="text-white text-[11px] font-bold leading-tight line-clamp-2">{item.title}</h4>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="self-start flex-shrink-0 pb-2">
                <div className="bg-[#1e1e1e]/90 border border-[#444] p-4 rounded-2xl rounded-tl-sm flex items-center gap-1.5 shadow-lg">
                  <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
                  <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></div>
                  <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></div>
                </div>
              </div>
            )}
          </div>

          {/* Quick Chips */}
          <div className="flex gap-2 overflow-x-auto scrollbar-hide px-4 flex-shrink-0">
            {getQuickChips().map((chip, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(chip)}
                disabled={isTyping}
                className="whitespace-nowrap px-4 py-2 glass-btn-secondary rounded-full text-xs font-medium transition-all active:scale-95 disabled:opacity-50 touch-manipulation"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Type Bar */}
          <div className="flex items-center gap-2 w-full flex-shrink-0 pb-4 px-4">
            <form
              onSubmit={(e) => { e.preventDefault(); handleSend(inputText); }}
              className="flex-grow flex items-center gap-2 bg-[#1e1e1e]/80 backdrop-blur-md border border-[#444] rounded-full p-1.5 pl-5 focus-within:border-[#eec777] transition-colors shadow-[0_0_20px_rgba(0,0,0,0.5)]"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Ask the AI Assistant..."
                disabled={isTyping}
                className="flex-grow bg-transparent border-none outline-none text-[16px] text-white placeholder-gray-400 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isTyping}
                className="w-10 h-10 rounded-full glass-btn-primary flex items-center justify-center text-current disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-95 touch-manipulation flex-shrink-0 shadow-lg"
              >
                <ArrowUp className="w-5 h-5" />
              </button>
            </form>

            <button
              onClick={handleClose}
              className="glass-btn-icon w-11 h-11 flex-shrink-0 rounded-full flex items-center justify-center text-white active:scale-90 transition-transform touch-manipulation shadow-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
