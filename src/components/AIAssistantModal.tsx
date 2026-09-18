"use client";

import { useState } from "react";
import { X, Bot, Sparkles, Plus, Minus } from "lucide-react";
import { CATEGORIES, ALL_ITEMS, MenuItem } from "@/lib/data";
import { MenuItemCard } from "./MenuItemCard";

interface AIAssistantModalProps {
  onClose: () => void;
  onSelectMeal: (meal: MenuItem) => void;
}

type Step = "questionnaire" | "analyzing" | "results";
type SpiceLevel = "Mild" | "Medium" | "Hot" | "Extra Hot";

export function AIAssistantModal({ onClose, onSelectMeal }: AIAssistantModalProps) {
  const [step, setStep] = useState<Step>("questionnaire");
  const [isClosing, setIsClosing] = useState(false);

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      onClose();
    }, 300);
  };
  
  // Form State
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [spice, setSpice] = useState<SpiceLevel>("Medium");
  const [selectedCats, setSelectedCats] = useState<string[]>([]);
  const [allergies, setAllergies] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  
  // Results
  const [suggestions, setSuggestions] = useState<MenuItem[]>([]);

  const toggleCategory = (cat: string) => {
    setSelectedCats(prev => 
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = () => {
    setStep("analyzing");
    
    // Simulate AI processing delay
    setTimeout(() => {
      let matched = ALL_ITEMS;
      if (selectedCats.length > 0) {
        matched = ALL_ITEMS.filter(item => selectedCats.includes(item.category));
      }
      
      if (matched.length === 0) matched = ALL_ITEMS;
      
      setSuggestions(matched.slice(0, 2));
      setStep("results");
    }, 2500);
  };

  return (
    <div 
      className={`fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex justify-center items-end sm:items-center ${
        isClosing ? 'animate-out fade-out duration-[300ms]' : 'animate-in fade-in duration-[700ms]'
      }`} 
      onClick={handleClose}
    >
      <div 
        className={`bg-[#111111] w-full sm:w-[450px] h-[60vh] sm:h-auto sm:max-h-[90vh] sm:rounded-3xl rounded-t-3xl border-t sm:border border-[#333] flex flex-col relative shadow-2xl overflow-hidden ${
          isClosing 
            ? 'animate-out slide-out-to-bottom-full sm:slide-out-to-bottom-10 duration-[300ms] ease-in' 
            : 'animate-in slide-in-from-bottom-full sm:slide-in-from-bottom-10 duration-[700ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="p-5 border-b border-[#222] flex items-center justify-between bg-[#161616]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#1e1e1e] border border-[#333] flex items-center justify-center shadow-lg">
              <Bot className="w-5 h-5 text-[#eec777]" />
            </div>
            <div>
              <h2 className="font-bold text-white text-lg leading-tight flex items-center gap-2">
                AI Assistant <Sparkles className="w-3.5 h-3.5 text-[#eec777]" />
              </h2>
              <p className="text-xs text-gray-400 font-medium">Your personal dining guide</p>
            </div>
          </div>
          <button 
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-[#222] flex items-center justify-center text-gray-400 active:scale-90 transition-transform touch-manipulation hover:bg-[#333]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-grow overflow-y-auto scrollbar-hide p-6 bg-[#0f0f0f]">
          
          {step === "questionnaire" && (
            <div className="flex flex-col gap-8 animate-in fade-in duration-500">
              {/* Party Size */}
              <div>
                <h3 className="font-semibold text-gray-300 mb-3 text-[13px] tracking-wider uppercase">Party Size</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-[#161616] p-4 rounded-2xl border border-[#222] flex flex-col items-center gap-3">
                    <span className="text-gray-400 text-sm font-medium">Adults</span>
                    <div className="flex items-center gap-4">
                      <button onClick={() => setAdults(Math.max(1, adults - 1))} className="w-10 h-10 rounded-full bg-[#222] hover:bg-[#2a2a2a] flex items-center justify-center touch-manipulation active:scale-95 transition-colors"><Minus className="w-4 h-4 text-white" /></button>
                      <span className="font-bold text-xl w-4 text-center">{adults}</span>
                      <button onClick={() => setAdults(adults + 1)} className="w-10 h-10 rounded-full bg-[#222] hover:bg-[#2a2a2a] flex items-center justify-center touch-manipulation active:scale-95 transition-colors"><Plus className="w-4 h-4 text-white" /></button>
                    </div>
                  </div>
                  <div className="bg-[#161616] p-4 rounded-2xl border border-[#222] flex flex-col items-center gap-3">
                    <span className="text-gray-400 text-sm font-medium">Children</span>
                    <div className="flex items-center gap-4">
                      <button onClick={() => setChildren(Math.max(0, children - 1))} className="w-10 h-10 rounded-full bg-[#222] hover:bg-[#2a2a2a] flex items-center justify-center touch-manipulation active:scale-95 transition-colors"><Minus className="w-4 h-4 text-white" /></button>
                      <span className="font-bold text-xl w-4 text-center">{children}</span>
                      <button onClick={() => setChildren(children + 1)} className="w-10 h-10 rounded-full bg-[#222] hover:bg-[#2a2a2a] flex items-center justify-center touch-manipulation active:scale-95 transition-colors"><Plus className="w-4 h-4 text-white" /></button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Spice Level */}
              <div>
                <h3 className="font-semibold text-gray-300 mb-3 text-[13px] tracking-wider uppercase">Spice Preference</h3>
                <div className="flex gap-2 bg-[#161616] p-1.5 rounded-2xl border border-[#222]">
                  {(["Mild", "Medium", "Hot", "Extra Hot"] as SpiceLevel[]).map(level => (
                    <button 
                      key={level}
                      onClick={() => setSpice(level)}
                      className={`flex-1 py-3 text-xs sm:text-sm font-bold rounded-xl transition-all touch-manipulation ${
                        spice === level ? 'bg-[#eec777] text-black shadow-md' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              {/* Categories */}
              <div>
                <h3 className="font-semibold text-gray-300 mb-3 text-[13px] tracking-wider uppercase">Cravings</h3>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.filter(c => c !== "All").map(cat => (
                    <button 
                      key={cat}
                      onClick={() => toggleCategory(cat)}
                      className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all border touch-manipulation ${
                        selectedCats.includes(cat) 
                          ? 'border-[#eec777] bg-[#eec777]/10 text-[#eec777]' 
                          : 'border-[#333] bg-[#161616] text-gray-400 hover:border-[#444]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Allergies & Notes */}
              <div>
                <h3 className="font-semibold text-gray-300 mb-3 text-[13px] tracking-wider uppercase">Allergies & Special Notes</h3>
                <input 
                  type="text" 
                  placeholder="e.g. No Peanuts, Gluten Free..."
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  className="w-full bg-[#161616] border border-[#222] rounded-xl px-4 py-3.5 text-base text-white placeholder-gray-500 focus:outline-none focus:border-[#eec777]/50 mb-3 transition-colors"
                />
                <textarea 
                  placeholder="Any other preferences? (e.g. low calorie, extra sauce)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-[#161616] border border-[#222] rounded-xl px-4 py-3.5 text-base text-white placeholder-gray-500 focus:outline-none focus:border-[#eec777]/50 h-28 resize-none transition-colors"
                />
              </div>
            </div>
          )}

          {step === "analyzing" && (
            <div className="flex flex-col items-center justify-center h-full min-h-[400px] gap-6 animate-in fade-in duration-300">
              <div className="relative">
                <div className="w-24 h-24 rounded-full border-4 border-[#222] border-t-[#eec777] animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Bot className="w-10 h-10 text-[#eec777] animate-pulse" />
                </div>
              </div>
              <div className="text-center">
                <h3 className="font-bold text-2xl text-white mb-2 tracking-tight">Analyzing Menu...</h3>
                <p className="text-gray-400 text-sm max-w-[250px] mx-auto">Matching your unique preferences with our finest dishes</p>
              </div>
            </div>
          )}

          {step === "results" && (
            <div className="flex flex-col gap-6 animate-in slide-in-from-right-8 duration-500 min-h-[400px]">
              <div className="bg-[#eec777]/10 border border-[#eec777]/30 p-5 rounded-2xl">
                <p className="text-[#eec777] text-sm leading-relaxed font-medium">
                  Based on your party of {adults + children}, craving {selectedCats.length > 0 ? selectedCats.join(" & ") : "something delicious"} with a {spice} spice level, here are my top recommendations for you:
                </p>
              </div>

              <div className="flex flex-col gap-4">
                <h3 className="font-bold text-gray-200 uppercase tracking-wider text-[13px]">Top Matches</h3>
                {suggestions.map(item => (
                  <div key={item.id} className="relative group">
                    <div className="absolute -inset-0.5 bg-[#eec777]/20 rounded-2xl blur opacity-0 group-hover:opacity-100 transition duration-300"></div>
                    <MenuItemCard 
                      item={item} 
                      onClick={() => {
                        onSelectMeal(item);
                        handleClose();
                      }} 
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        {step === "questionnaire" && (
          <div className="p-5 border-t border-[#222] bg-[#161616]">
            <button 
              onClick={handleSubmit}
              className="w-full bg-[#eec777] text-black font-bold py-4 rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-transform shadow-lg shadow-[#eec777]/20 touch-manipulation text-base"
            >
              <Sparkles className="w-5 h-5" />
              Find My Perfect Meal
            </button>
          </div>
        )}
        
        {step === "results" && (
          <div className="p-5 border-t border-[#222] bg-[#161616]">
            <button 
              onClick={() => setStep("questionnaire")}
              className="w-full bg-[#1e1e1e] border border-[#333] text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-transform touch-manipulation text-base"
            >
              Change Preferences
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
