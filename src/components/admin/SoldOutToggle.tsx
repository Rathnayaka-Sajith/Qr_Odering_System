'use client';

import React from 'react';

interface SoldOutToggleProps {
  soldOut: boolean;
  onToggle: () => void;
}

export default function SoldOutToggle({ soldOut, onToggle }: SoldOutToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={soldOut}
      onClick={onToggle}
      className={`relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 ${
        soldOut ? 'bg-red-500' : 'bg-emerald-500'
      }`}
    >
      <span
        className={`inline-block w-5 h-5 bg-white rounded-full shadow-md transform transition-transform duration-200 mt-0.5 ${
          soldOut ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}
