'use client';

import React, { useState } from 'react';
import { 
  Upload, 
  RefreshCw, 
  PlusCircle, 
  Plus,
  Check, 
  X, 
  Camera, 
  Search, 
  CheckCircle2, 
  Clock, 
  Send,
  Layers,
  TrendingUp,
  SlidersHorizontal
} from 'lucide-react';
import { initialSyncItems, SyncMenuItem, syncCategories, SyncItemType } from '@/lib/menu-sync-mock-data';
import SyncItemModal from '@/components/admin/menu-sync/SyncItemModal';
import NewSyncModal, { SyncMethodType } from '@/components/admin/menu-sync/NewSyncModal';

export default function MenuSyncPage() {
  const [items, setItems] = useState<SyncMenuItem[]>(initialSyncItems);
  const [activeTab, setActiveTab] = useState<SyncItemType | 'ALL'>('NEW');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedItemForModal, setSelectedItemForModal] = useState<SyncMenuItem | null>(null);
  const [isNewSyncModalOpen, setIsNewSyncModalOpen] = useState(false);
  const [publishSuccessMessage, setPublishSuccessMessage] = useState(false);
  const [latestSyncInfo, setLatestSyncInfo] = useState({
    time: 'Today at 2:30 PM',
    source: 'POS API Ingestion',
  });
  const [syncToastMessage, setSyncToastMessage] = useState<string | null>(null);

  // Counts for top cards
  const newItemsCount = items.filter(i => i.type === 'NEW' && !i.rejected).length;
  const newPendingVerification = items.filter(i => i.type === 'NEW' && !i.verified && !i.rejected).length;
  const updatedItemsCount = items.filter(i => i.type === 'UPDATED' && !i.rejected).length;
  const existingItemsCount = items.filter(i => i.type === 'EXISTING').length;

  // Filter items based on active card tab, search, and category
  const filteredItems = items.filter(item => {
    // Tab filter
    if (activeTab !== 'ALL' && item.type !== activeTab) return false;
    
    // Category filter
    if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;

    // Search query
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchesName = item.name.toLowerCase().includes(q);
      const matchesPos = item.rawPosName?.toLowerCase().includes(q) || false;
      const matchesCategory = item.category.toLowerCase().includes(q);
      if (!matchesName && !matchesPos && !matchesCategory) return false;
    }

    return true;
  });

  // Verify / Confirm an item (toggles or confirms)
  const handleVerify = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation(); // Prevent opening modal when clicking confirm button
    setItems(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, verified: !item.verified, rejected: false };
      }
      return item;
    }));
  };

  // Bulk verify all new items
  const handleVerifyAllNew = () => {
    setItems(prev => prev.map(item => 
      item.type === 'NEW' ? { ...item, verified: true, rejected: false } : item
    ));
  };

  // Save updated item from modal
  const handleSaveModalItem = (updated: SyncMenuItem) => {
    setItems(prev => prev.map(item => item.id === updated.id ? updated : item));
    setSelectedItemForModal(null);
  };

  // Handle completion from NewSyncModal
  const handleSyncComplete = (method: SyncMethodType, detail: string) => {
    const methodNames: Record<SyncMethodType, string> = {
      CSV: 'CSV File Upload',
      API: 'API Polling',
      LEGACY: 'Legacy Python Extractor',
    };
    
    setLatestSyncInfo({
      time: 'Just now',
      source: `${methodNames[method]} (${detail})`,
    });

    setSyncToastMessage(`Sync complete via ${methodNames[method]}! Fresh items and price updates loaded.`);
    setTimeout(() => {
      setSyncToastMessage(null);
    }, 4500);
  };

  // Publish changes to live menu
  const handlePublishToMenu = () => {
    setPublishSuccessMessage(true);
    setTimeout(() => {
      setPublishSuccessMessage(false);
    }, 4000);
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* ── Top Header ───────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-orange-500/10 dark:bg-orange-500/20 border border-orange-500/20 flex items-center justify-center text-orange-500 shadow-sm">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
                Menu Sync
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5 mt-0.5">
                <Clock className="w-3.5 h-3.5 text-gray-400" />
                Latest Sync: {latestSyncInfo.time} • Source: {latestSyncInfo.source}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* New Sync Button with Options Modal */}
          <button
            onClick={() => setIsNewSyncModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-gray-200 dark:border-white/10 bg-white/70 dark:bg-white/5 text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-white/10 font-medium text-sm transition-all shadow-sm hover:scale-[1.02] active:scale-[0.98] group"
          >
            <Plus className="w-4 h-4 text-orange-500 group-hover:rotate-90 transition-transform duration-200" />
            <span>New Sync</span>
          </button>

          <button
            onClick={handlePublishToMenu}
            className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-2xl font-semibold text-sm transition-all duration-300 shadow-lg shadow-orange-500/25 hover:scale-[1.02] active:scale-[0.98]"
          >
            <Send className="w-4 h-4" />
            Publish to Live Menu
          </button>
        </div>
      </div>

      {/* Toast message after new sync */}
      {syncToastMessage && (
        <div className="p-4 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-orange-700 dark:text-orange-400 flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2.5 font-medium text-sm">
            <Upload className="w-5 h-5 text-orange-500" />
            <span>{syncToastMessage}</span>
          </div>
          <button onClick={() => setSyncToastMessage(null)} className="text-orange-700 dark:text-orange-400 hover:opacity-70">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Success banner after publish */}
      {publishSuccessMessage && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2.5 font-medium text-sm">
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            <span>Successfully published all verified items and updates to your live customer menu!</span>
          </div>
          <button onClick={() => setPublishSuccessMessage(false)} className="text-emerald-700 dark:text-emerald-400 hover:opacity-70">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Above Boxes: Clickable Section Filter Cards ───────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Box 1: New Items */}
        <button
          onClick={() => setActiveTab('NEW')}
          className={`text-left p-5 rounded-2xl transition-all duration-200 relative overflow-hidden group cursor-pointer border ${
            activeTab === 'NEW'
              ? 'bg-gradient-to-br from-orange-500/15 via-orange-500/5 to-transparent border-orange-500/40 shadow-lg shadow-orange-500/10 ring-2 ring-orange-500/40'
              : 'glass-card border-white/30 dark:border-white/10 hover:border-orange-500/30'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors ${
              activeTab === 'NEW'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/30'
                : 'bg-orange-500/10 text-orange-500'
            }`}>
              <PlusCircle className="w-5 h-5" />
            </div>

            {newPendingVerification > 0 ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                {newPendingVerification} Need Verify
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                <Check className="w-3 h-3" /> All Verified
              </span>
            )}
          </div>

          <div className="mt-3.5">
            <h3 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
              {newItemsCount}
            </h3>
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mt-1">
              New Items
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Click to review new items & add photos.
            </p>
          </div>

          {activeTab === 'NEW' && (
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-orange-500 rounded-b-2xl" />
          )}
        </button>

        {/* Box 2: Updated Items */}
        <button
          onClick={() => setActiveTab('UPDATED')}
          className={`text-left p-5 rounded-2xl transition-all duration-200 relative overflow-hidden group cursor-pointer border ${
            activeTab === 'UPDATED'
              ? 'bg-gradient-to-br from-blue-500/15 via-blue-500/5 to-transparent border-blue-500/40 shadow-lg shadow-blue-500/10 ring-2 ring-blue-500/40'
              : 'glass-card border-white/30 dark:border-white/10 hover:border-blue-500/30'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors ${
              activeTab === 'UPDATED'
                ? 'bg-blue-500 text-white shadow-md shadow-blue-500/30'
                : 'bg-blue-500/10 text-blue-500'
            }`}>
              <TrendingUp className="w-5 h-5" />
            </div>

            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-500/20">
              Price Changes
            </span>
          </div>

          <div className="mt-3.5">
            <h3 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
              {updatedItemsCount}
            </h3>
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mt-1">
              Updated Items
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Changes in POS prices or details.
            </p>
          </div>

          {activeTab === 'UPDATED' && (
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-500 rounded-b-2xl" />
          )}
        </button>

        {/* Box 3: Existing Items */}
        <button
          onClick={() => setActiveTab('EXISTING')}
          className={`text-left p-5 rounded-2xl transition-all duration-200 relative overflow-hidden group cursor-pointer border ${
            activeTab === 'EXISTING'
              ? 'bg-gradient-to-br from-emerald-500/15 via-emerald-500/5 to-transparent border-emerald-500/40 shadow-lg shadow-emerald-500/10 ring-2 ring-emerald-500/40'
              : 'glass-card border-white/30 dark:border-white/10 hover:border-emerald-500/30'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors ${
              activeTab === 'EXISTING'
                ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30'
                : 'bg-emerald-500/10 text-emerald-500'
            }`}>
              <Layers className="w-5 h-5" />
            </div>

            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
              In Sync
            </span>
          </div>

          <div className="mt-3.5">
            <h3 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
              {existingItemsCount}
            </h3>
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mt-1">
              Existing Items
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Current active dishes with no modifications.
            </p>
          </div>

          {activeTab === 'EXISTING' && (
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-emerald-500 rounded-b-2xl" />
          )}
        </button>
      </div>

      {/* ── Search & Filter Controls ─────────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search items by name or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-white/10 bg-white/70 dark:bg-white/5 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/50"
            />
          </div>

          {/* Quick filter tabs / actions */}
          <div className="flex items-center gap-2">
            {activeTab !== 'ALL' && (
              <button
                onClick={() => setActiveTab('ALL')}
                className="text-xs font-semibold px-3 py-2 rounded-xl text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
              >
                Show All ({items.length})
              </button>
            )}

            {activeTab === 'NEW' && newPendingVerification > 0 && (
              <button
                onClick={handleVerifyAllNew}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 transition-all"
              >
                <Check className="w-3.5 h-3.5" />
                Confirm All ({newPendingVerification})
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide text-xs">
          {syncCategories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`whitespace-nowrap px-3 py-1.5 rounded-xl font-medium transition-all ${
                selectedCategory === category
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'bg-white/50 dark:bg-white/5 text-gray-600 dark:text-gray-400 hover:bg-white dark:hover:bg-white/10 border border-gray-200/50 dark:border-white/5'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* ── Main Item List (Clean, Minimalist with Details on Modal Click) ─── */}
      <div className="space-y-2.5">
        {filteredItems.length === 0 ? (
          <div className="glass-card rounded-2xl p-12 text-center border border-white/20 dark:border-white/10">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3 opacity-80" />
            <p className="text-gray-900 dark:text-white font-semibold">No items match your criteria.</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Select another section above or adjust search query.
            </p>
          </div>
        ) : (
          filteredItems.map((item) => {
            const isNew = item.type === 'NEW';
            const isUpdated = item.type === 'UPDATED';
            const hasImage = Boolean(item.image);

            return (
              <div
                key={item.id}
                onClick={() => setSelectedItemForModal(item)}
                className={`glass-card p-3.5 sm:p-4 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-3 sm:gap-4 cursor-pointer hover:border-orange-500/40 hover:shadow-md group ${
                  item.rejected 
                    ? 'opacity-40 border-red-500/20 bg-red-500/5' 
                    : item.verified 
                      ? 'border-emerald-500/20 bg-emerald-500/5' 
                      : 'border-white/30 dark:border-white/10'
                }`}
              >
                {/* Left: Compact Image Icon + Simple Name & Meta */}
                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                  {/* Image Button (Icon Only!) */}
                  <div 
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedItemForModal(item);
                    }}
                    className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl shrink-0 overflow-hidden flex items-center justify-center border transition-all ${
                      hasImage 
                        ? 'border-gray-200 dark:border-white/10' 
                        : 'border-dashed border-orange-500/40 bg-orange-500/10 text-orange-500 hover:bg-orange-500/20 hover:scale-105'
                    }`}
                    title={hasImage ? "Click to view / change photo" : "Add Image"}
                  >
                    {hasImage ? (
                      <img 
                        src={item.image} 
                        alt={item.name} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <Camera className="w-5 h-5 text-orange-500" />
                    )}
                  </div>

                  {/* Simple Name + Type & Sync Tags */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base truncate group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                        {item.name}
                      </h4>

                      {/* Type Badge */}
                      {isNew && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/20 shrink-0">
                          NEW
                        </span>
                      )}

                      {isUpdated && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20 shrink-0">
                          UPDATED
                        </span>
                      )}
                    </div>

                    {/* Simple Category & Status Details */}
                    <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500 dark:text-gray-400 truncate">
                      <span className="text-gray-700 dark:text-gray-300 font-medium">
                        {item.category}
                      </span>
                      {item.posCode && (
                        <span className="text-gray-400 font-mono text-[11px]">
                          • {item.posCode}
                        </span>
                      )}
                      {!hasImage && isNew && (
                        <span className="text-orange-500 text-[11px] font-medium hidden sm:inline">
                          • Needs photo
                        </span>
                      )}
                      {item.changeNote && isUpdated && (
                        <span className="text-blue-600 dark:text-blue-400 text-[11px] font-medium hidden md:inline">
                          • {item.changeNote}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Price + Confirm Button ON THE MOST RIGHT */}
                <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                  {/* Price */}
                  <div className="text-right">
                    {item.oldPrice && item.oldPrice !== item.price ? (
                      <div className="flex items-center gap-1.5 justify-end">
                        <span className="text-xs text-gray-400 line-through hidden sm:inline">
                          Rs. {item.oldPrice}
                        </span>
                        <span className="text-sm sm:text-base font-extrabold text-blue-600 dark:text-blue-400">
                          Rs. {item.price}
                        </span>
                      </div>
                    ) : (
                      <span className="text-sm sm:text-base font-extrabold text-gray-900 dark:text-white">
                        Rs. {item.price}
                      </span>
                    )}
                  </div>

                  {/* Confirm / Verify Button (Stays on the Most Right) */}
                  <button
                    onClick={(e) => handleVerify(item.id, e)}
                    title={item.verified ? "Verified (click to undo)" : "Confirm & Verify Item"}
                    className={`px-3 py-2 sm:px-4 sm:py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm shrink-0 ${
                      item.verified
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25'
                        : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/20 hover:scale-105 active:scale-95'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{item.verified ? 'Verified' : 'Confirm'}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ── Popup Modal for Viewing & Editing All Details ─────────────────── */}
      {selectedItemForModal && (
        <SyncItemModal
          item={selectedItemForModal}
          isOpen={Boolean(selectedItemForModal)}
          onClose={() => setSelectedItemForModal(null)}
          onSave={handleSaveModalItem}
        />
      )}

      {/* ── Modal for Choosing New Sync Method ────────────────────────────── */}
      <NewSyncModal
        isOpen={isNewSyncModalOpen}
        onClose={() => setIsNewSyncModalOpen(false)}
        onSyncComplete={handleSyncComplete}
      />
    </div>
  );
}
