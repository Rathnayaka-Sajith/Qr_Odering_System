'use client';

import { AdminSkeleton } from '@/components/admin/AdminSkeleton';

import { useState, useEffect } from 'react';
import { Plus, Search } from 'lucide-react';
import type { AdminMenuItem } from '@/lib/admin-data';
import MenuTable from '@/components/admin/MenuTable';
import MenuItemFormModal from '@/components/admin/MenuItemFormModal';
import { useNav } from '@/context/NavContext';

export default function MenuManagementPage() {
  const [items, setItems] = useState<AdminMenuItem[]>([]);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminMenuItem | null>(null);
  const [actionError, setActionError] = useState('');
  const { collapseNav, restoreNav } = useNav();

  useEffect(() => {
    let active = true;
    fetch('/api/admin/menu')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!Array.isArray(data?.items)) throw new Error('Invalid response');
        if (active) {
          setLoadState('ready');
          setItems(data.items);
        }
      })
      .catch(() => { if (active) setLoadState('error'); });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isModalOpen) {
      collapseNav();
      return () => {
        restoreNav();
      };
    }
  }, [isModalOpen, collapseNav, restoreNav]);

  const categories = [...new Set(items.map(item => item.category))].sort();
  const categoryFilter = categories.includes(activeCategory) ? activeCategory : 'All';

  // Filter items based on search and category
  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      categoryFilter === 'All' || item.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const handleEdit = (item: AdminMenuItem) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleDelete = async (item: AdminMenuItem) => {
    if (!confirm(`Are you sure you want to delete "${item.name}"?`)) return;
    setActionError('');
    try {
      const res = await fetch(`/api/admin/menu/${item.id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setActionError(data.error || `Could not delete "${item.name}".`);
        return;
      }
      setItems((prev) => prev.filter((i) => i.id !== item.id));
    } catch {
      setActionError(`Network error while deleting "${item.name}".`);
    }
  };

  const handleToggleSoldOut = async (item: AdminMenuItem) => {
    const nextSoldOut = !item.soldOut;
    setActionError('');
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, soldOut: nextSoldOut } : i))
    );
    try {
      const res = await fetch(`/api/admin/menu/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ soldOut: nextSoldOut }),
      });
      if (!res.ok) {
        throw new Error('Request failed');
      }
    } catch {
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, soldOut: item.soldOut } : i))
      );
      setActionError(`Could not update availability for "${item.name}".`);
    }
  };

  const handleSave = async (data: Partial<AdminMenuItem>) => {
    setActionError('');
    try {
      if (editingItem) {
        const res = await fetch(`/api/admin/menu/${editingItem.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        const result = await res.json().catch(() => ({}));
        if (!res.ok) {
          setActionError(result.error || 'Failed to update menu item.');
          return;
        }
        setItems((prev) => prev.map((i) => (i.id === editingItem.id ? result.item : i)));
      } else {
        const res = await fetch('/api/admin/menu', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        const result = await res.json().catch(() => ({}));
        if (!res.ok) {
          setActionError(result.error || 'Failed to create menu item.');
          return;
        }
        setItems((prev) => [...prev, result.item]);
      }
    } catch {
      setActionError('Network error while saving menu item.');
    }
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const handleAddNew = () => {
    setEditingItem(null);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Menu Management
          </h1>
        </div>
        <button
          onClick={handleAddNew}
          disabled={loadState !== 'ready'}
          className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-2xl font-medium transition-all duration-300 shadow-lg shadow-orange-500/25 hover:scale-[1.02] active:scale-[0.98]"
        >
          <Plus className="w-5 h-5" />
          Add Menu Item
        </button>
      </div>

      {actionError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{actionError}</p>}
      {loadState === 'loading' && <AdminSkeleton view="menu" />}
      {loadState === 'error' && <p role="alert">Could not load menu items. Refresh to try again.</p>}
      {loadState === 'ready' && (
        <>
          {/* Search & Category Filters */}
          <div className="mt-6 space-y-4">
            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search menu items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-2.5 glass-input border border-white/20 dark:border-white/10 rounded-2xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all duration-300"
              />
            </div>

            {/* Category Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {['All', ...categories.filter(category => category !== 'All')].map((category) => (
                <button
                  key={category}
                  onClick={() => setActiveCategory(category)}
                  className={`whitespace-nowrap px-4 py-2 rounded-2xl text-sm font-medium transition-all duration-300 ${
                    categoryFilter === category
                      ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/25 hover:scale-[1.02]'
                      : 'glass-card border border-white/20 dark:border-white/10 text-gray-600 dark:text-gray-300 hover:scale-[1.02]'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {/* Results Summary */}
          <div className="mt-4 mb-2">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Showing {filteredItems.length} of {items.length} items
              {categoryFilter !== 'All' && ` in ${categoryFilter}`}
            </p>
          </div>

          {/* Menu Table */}
          {filteredItems.length > 0 ? (
            <MenuTable
              items={filteredItems}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onToggleSoldOut={handleToggleSoldOut}
            />
          ) : (
            <div className="mt-6 glass-card rounded-2xl border border-white/20 dark:border-white/10 p-12 text-center">
              <p className="text-gray-500 dark:text-gray-400 text-lg">
                {items.length === 0 ? 'No menu items yet.' : 'No menu items match your filters.'}
              </p>
              <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">
                {items.length === 0 ? 'Add a menu item to get started.' : 'Try adjusting your search or category filter.'}
              </p>
            </div>
          )}
        </>
      )}

      {/* Add/Edit Modal */}
      <MenuItemFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
        }}
        item={editingItem}
        onSave={handleSave}
      />
    </div>
  );
}
