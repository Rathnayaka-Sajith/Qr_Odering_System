'use client';

import React from 'react';

interface SoldOutToggleProps {
  soldOut: boolean;
  onToggle: () => void;
}

export default function SoldOutToggle({ soldOut, onToggle }: SoldOutToggleProps) {
  // If soldOut is true, it means it's OFF the menu (Red / Left)
  // If soldOut is false, it means it's ON the menu (Green / Right)
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!soldOut}
      onClick={onToggle}
      className={`relative w-14 h-8 rounded-full transition-all duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 shadow-inner ${
        soldOut ? 'bg-[#ef4444]' : 'bg-[#22c55e]'
      }`}
    >
      <span
        className={`absolute top-1 left-1 inline-block w-6 h-6 bg-white rounded-full shadow-[0_2px_5px_rgba(0,0,0,0.3)] transform transition-transform duration-300 ease-in-out ${
          soldOut ? 'translate-x-0' : 'translate-x-6'
        }`}
      />
    </button>
  );
}
