"use client";

import { useState, useEffect, useRef } from "react";
import { X, ArrowUp } from "lucide-react";
import { ALL_ITEMS, MenuItem } from "@/lib/data";

interface AppContext {
  activeCategory: string;
  searchQuery: string;
  cartItemCount: number;
  selectedMeal: MenuItem | null;
}

interface AIAssistantModalProps {
  onClose: () => void;
  onStartClose: () => void;
  onSelectMeal: (meal: MenuItem) => void;
  currentContext?: AppContext;
  originPos?: { x: number; y: number } | null;
}

interface ChatMessage {
  id: string;
  role: "ai" | "user";
  text: string;
  suggestions?: MenuItem[];
}

export function AIAssistantModal({ onClose, onStartClose, onSelectMeal, currentContext, originPos }: AIAssistantModalProps) {
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [visible, setVisible] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "1",
      role: "ai",
      text: "Hello! I'm your personal dining assistant. What are you in the mood for today?",
    }
  ]);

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
    setTimeout(onClose, 500); // unmount after animation completes
  };

  const getQuickChips = () => {
    if (currentContext?.selectedMeal) {
      const mealName = currentContext.selectedMeal.title;
      return [
        `Is the ${mealName} spicy?`,
        `What are the ingredients?`,
        `What drinks pair well?`
      ];
    }
    if (currentContext?.cartItemCount && currentContext.cartItemCount > 0) {
      return [`Suggest a dessert`, `How do I checkout?`, `Are there combos?`];
    }
    return ["🔥 Spicy & Heavy", "🥗 Light & Healthy", "🤝 Can't Decide", "🚫 Nut Allergy"];
  };

  const handleSend = (text: string) => {
    if (!text.trim()) return;

    setMessages(prev => [...prev, { id: Date.now().toString(), role: "user", text }]);
    setInputText("");
    setIsTyping(true);

    setTimeout(() => {
      let aiText = "Here are some great options based on what you asked for!";
      let matchedItems: MenuItem[] = [];
      const query = text.toLowerCase();

      if (query.includes("spicy") || query.includes("🔥")) {
        matchedItems = ALL_ITEMS.filter(i => i.title.includes("Spicy") || i.description.includes("spicy") || i.category === "Mains").slice(0, 2);
      } else if (query.includes("light") || query.includes("healthy") || query.includes("🥗")) {
        matchedItems = ALL_ITEMS.filter(i => i.category === "Salads" || i.category === "Starters").slice(0, 2);
      } else if (query.includes("ingredients") && currentContext?.selectedMeal) {
        aiText = `The ${currentContext.selectedMeal.title} contains fresh, locally sourced ingredients!`;
      } else if (query.includes("checkout")) {
        aiText = "To checkout, just click the golden shopping bag icon in the top right corner!";
      } else if (query.includes("allergy") || query.includes("nut")) {
        aiText = "I've filtered out anything containing nuts. These are completely safe!";
        matchedItems = ALL_ITEMS.slice(1, 3);
      } else {
        matchedItems = ALL_ITEMS.slice(0, 2);
      }

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: "ai",
        text: aiText,
        suggestions: matchedItems.length > 0 ? matchedItems : undefined
      }]);
      setIsTyping(false);
    }, 1500);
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
                <div className={`p-4 rounded-2xl text-[14px] leading-relaxed shadow-lg max-w-[90%] ${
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
                          <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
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
                className="whitespace-nowrap px-4 py-2 bg-[#1e1e1e]/80 backdrop-blur-md hover:bg-[#333]/90 border border-[#444] hover:border-[#eec777]/50 rounded-full text-xs font-medium text-gray-200 transition-all active:scale-95 disabled:opacity-50 shadow-md touch-manipulation"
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
                className="w-10 h-10 rounded-full bg-[#eec777] flex items-center justify-center text-black disabled:opacity-50 disabled:bg-[#333] disabled:text-gray-500 transition-all active:scale-95 touch-manipulation flex-shrink-0 shadow-lg"
              >
                <ArrowUp className="w-5 h-5" />
              </button>
            </form>

            <button
              onClick={handleClose}
              className="w-12 h-12 flex-shrink-0 rounded-full bg-[#1e1e1e]/80 backdrop-blur-md border border-[#444] flex items-center justify-center text-gray-300 active:scale-90 transition-transform touch-manipulation hover:bg-[#333] hover:text-white shadow-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
