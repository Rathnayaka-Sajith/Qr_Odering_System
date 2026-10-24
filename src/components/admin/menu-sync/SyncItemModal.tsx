'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Upload, Check, Camera, TrendingUp, CloudUpload, Image as ImageIcon } from 'lucide-react';
import { SyncMenuItem, syncCategories } from '@/lib/menu-sync-mock-data';

interface SyncItemModalProps {
  item: SyncMenuItem;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedItem: SyncMenuItem) => void;
}

export default function SyncItemModal({ item, isOpen, onClose, onSave }: SyncItemModalProps) {
  const [formData, setFormData] = useState<SyncMenuItem>({ ...item });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setFormData({ ...item });
  }, [item]);

  if (!isOpen || !mounted) return null;

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const url = URL.createObjectURL(file);
      setFormData(prev => ({ ...prev, image: url }));
    }
  };

  const handleRemoveImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFormData(prev => ({ ...prev, image: '' }));
  };

  const handleSaveAndVerify = () => {
    onSave({
      ...formData,
      verified: true,
      rejected: false,
    });
    onClose();
  };

  const handleSaveOnly = () => {
    onSave(formData);
    onClose();
  };

  const isNew = item.type === 'NEW';
  const isUpdated = item.type === 'UPDATED';

  // Modal content teleported to document.body so it covers sidebar, header, and entire viewport
  return createPortal(
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/10 dark:bg-black/20 backdrop-blur-xl sm:backdrop-blur-2xl transition-all duration-300 animate-fadeIn"
      onClick={onClose}
    >
      {/* ── Glassy Frosted Window ───────────────────────────────────────── */}
      <div 
        className="w-full max-w-[540px] rounded-3xl bg-white/80 dark:bg-gray-900/70 backdrop-blur-3xl border border-white/60 dark:border-white/20 shadow-[0_25px_80px_rgba(0,0,0,0.4)] dark:shadow-[0_25px_80px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col max-h-[85vh] animate-scaleIn transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header - Glassy Crystalline Bar */}
        <div className="px-6 py-4 border-b border-white/50 dark:border-white/10 flex justify-between items-center bg-white/40 dark:bg-white/5 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-2xl flex items-center justify-center backdrop-blur-sm ${
              isNew ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/30' : 
              isUpdated ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30' : 
              'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
            }`}>
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-gray-900 dark:text-white text-base tracking-tight truncate max-w-[280px]">
                  {formData.name || 'Food Item Details'}
                </h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  isNew ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30' :
                  isUpdated ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30' :
                  'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                }`}>
                  {item.type}
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                {item.posCode ? `${item.posCode} • ` : ''}POS Raw: {item.rawPosName || item.name}
              </p>
            </div>
          </div>
          
          <button 
            onClick={onClose} 
            className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 p-2 rounded-2xl hover:bg-white/50 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-6 overflow-y-auto space-y-4.5 scrollbar-thin">
          {/* Change Note (for Updated items) */}
          {item.changeNote && (
            <div className="p-3 rounded-2xl bg-blue-500/10 dark:bg-blue-500/15 border border-blue-500/25 flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-blue-300 backdrop-blur-sm">
              <TrendingUp className="w-4 h-4 shrink-0 text-blue-500" />
              <span>{item.changeNote}</span>
            </div>
          )}

          {/* Compact Glassy Image Upload Area */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-orange-500" />
                Food Image
              </label>
              {!formData.image && (
                <span className="text-[11px] text-orange-600 dark:text-orange-400 font-medium">
                  • Required for menu
                </span>
              )}
            </div>

            {formData.image ? (
              /* Image Preview Box */
              <div className="relative w-full h-32 rounded-2xl overflow-hidden border border-white/50 dark:border-white/15 bg-white/40 dark:bg-black/30 backdrop-blur-sm group">
                <img 
                  src={formData.image} 
                  alt={formData.name} 
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <label className="px-3 py-1.5 rounded-xl bg-white/90 text-gray-800 text-xs font-semibold cursor-pointer hover:bg-white transition-all shadow-md">
                    Change Photo
                    <input type="file" accept="image/*" onChange={handleImageFileChange} className="hidden" />
                  </label>
                  <button 
                    type="button"
                    onClick={handleRemoveImage}
                    className="px-3 py-1.5 rounded-xl bg-red-500/90 text-white text-xs font-semibold hover:bg-red-500 transition-all shadow-md"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              /* Compact Dropzone */
              <label className="border-2 border-dashed border-white/60 dark:border-white/20 hover:border-orange-500/60 rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition-all bg-white/40 dark:bg-white/5 hover:bg-orange-500/5 group backdrop-blur-sm">
                <CloudUpload className="w-7 h-7 text-gray-400 group-hover:text-orange-500 transition-colors mb-1" />
                <p className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  Click to browse or drag & drop food photo
                </p>
                <p className="text-[10px] text-gray-400">
                  PNG, JPG up to 5MB
                </p>
                <input type="file" accept="image/*" onChange={handleImageFileChange} className="hidden" />
              </label>
            )}
          </div>

          {/* Cleaned Item Name */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
              Cleaned Item Name (Customer-Facing)
            </label>
            <input 
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/60 dark:bg-white/5 backdrop-blur-sm text-gray-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/50 text-sm shadow-sm transition-all"
              placeholder="e.g. Grilled Chicken Breast with Herb Sauce"
            />
          </div>

          {/* Category & Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                Category
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/60 dark:bg-gray-800/80 backdrop-blur-sm text-gray-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/50 text-sm shadow-sm transition-all"
              >
                {syncCategories.filter(c => c !== 'All').map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                Price (Rs.)
              </label>
              <div className="relative">
                <input 
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                  className="w-full px-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/60 dark:bg-white/5 backdrop-blur-sm text-gray-900 dark:text-white font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/50 text-sm shadow-sm transition-all"
                  placeholder="0"
                />
                {item.oldPrice && item.oldPrice !== formData.price && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 line-through">
                    Old: Rs. {item.oldPrice}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
              Full Food Description
            </label>
            <textarea 
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2.5 rounded-2xl border border-white/60 dark:border-white/10 bg-white/60 dark:bg-white/5 backdrop-blur-sm text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50 resize-none shadow-sm transition-all"
              placeholder="Appetizing description for customers on the mobile menu..."
            />
          </div>
        </div>

        {/* Footer Actions - Glassy Bottom Bar */}
        <div className="p-4 px-6 border-t border-white/50 dark:border-white/10 flex justify-between items-center bg-white/40 dark:bg-white/5 backdrop-blur-md shrink-0">
          <button 
            type="button" 
            onClick={onClose}
            className="px-4 py-2 rounded-2xl text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-white/60 dark:hover:bg-white/10 transition-colors"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2.5">
            <button 
              type="button"
              onClick={handleSaveOnly}
              className="px-4 py-2.5 rounded-2xl text-sm font-medium border border-white/60 dark:border-white/15 bg-white/40 dark:bg-white/5 text-gray-700 dark:text-gray-300 hover:bg-white/80 dark:hover:bg-white/15 transition-all"
            >
              Save Changes
            </button>
            <button 
              type="button"
              onClick={handleSaveAndVerify}
              className="px-5 py-2.5 rounded-2xl text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/25 flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <Check className="w-4 h-4" />
              Verify & Approve
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
