'use client';

import { AdminMenuItem } from '@/lib/admin-mock-data';
import SoldOutToggle from './SoldOutToggle';
import { Pencil, Trash2, ImageIcon } from 'lucide-react';

interface MenuTableProps {
  items: AdminMenuItem[];
  onEdit: (item: AdminMenuItem) => void;
  onDelete: (item: AdminMenuItem) => void;
  onToggleSoldOut: (item: AdminMenuItem) => void;
}

export default function MenuTable({ items, onEdit, onDelete, onToggleSoldOut }: MenuTableProps) {
  return (
    <div className="glass-card rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-white/30 dark:bg-white/5 backdrop-blur-sm border-b border-white/20 dark:border-white/10">
            <tr>
              <th className="px-6 py-4"></th>
              <th className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-6 py-4">Item Name</th>
              <th className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-6 py-4">Category</th>
              <th className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-6 py-4">Price</th>
              <th className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-6 py-4">Status</th>
              <th className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-6 py-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/20 dark:divide-white/5">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-white/40 dark:hover:bg-white/5 transition-colors duration-200">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="w-10 h-10 rounded-xl bg-white/40 dark:bg-white/10 border border-white/20 dark:border-white/10 overflow-hidden flex items-center justify-center shadow-xs">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <ImageIcon className="text-gray-400" size={20} />
                    )}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="font-medium text-gray-900 dark:text-white">{item.name}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1 mt-0.5">{item.description}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-white/40 dark:bg-white/10 border border-white/20 dark:border-white/10 text-gray-600 dark:text-gray-300">
                    {item.category}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap font-semibold text-gray-900 dark:text-white">
                  Rs. {item.price.toFixed(2)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <SoldOutToggle soldOut={item.soldOut || false} onToggle={() => onToggleSoldOut(item)} />
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => onEdit(item)}
                      className="text-gray-400 hover:text-orange-500 transition-colors p-1 rounded-lg hover:bg-orange-500/10"
                      title="Edit Item"
                    >
                      <Pencil size={18} />
                    </button>
                    <button 
                      onClick={() => onDelete(item)}
                      className="text-gray-400 hover:text-red-500 transition-colors p-1 rounded-lg hover:bg-red-500/10"
                      title="Delete Item"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
