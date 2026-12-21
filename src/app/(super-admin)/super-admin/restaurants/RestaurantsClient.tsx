"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Search, 
  MoreVertical, 
  Plus, 
  CheckCircle2, 
  XCircle, 
  Clock,
  Power,
  Trash2
} from 'lucide-react';
import CustomSelect from '@/components/CustomSelect';
import { getRestaurantData } from './[id]/RestaurantDetailsClient';

type RestaurantData = {
  id: string;
  name: string;
  location: string;
  branches: number;
  owner: string;
  status: string;
  posType?: string;
  added: string;
};

export default function RestaurantsClient({
  restaurants,
  dbError,
}: {
  restaurants: RestaurantData[];
  dbError?: string | null;
}) {
  const router = useRouter();
  const [restaurantList, setRestaurantList] = useState<RestaurantData[]>(restaurants);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setRestaurantList(restaurants);
  }, [restaurants]);

  useEffect(() => {
    let active = true;
    async function refreshFromDb() {
      try {
        const res = await fetch('/api/restaurants', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data.restaurants)) {
          setRestaurantList(data.restaurants);
        }
      } catch {
        // Keep server-rendered list on transient network error
      }
    }
    refreshFromDb();
    return () => {
      active = false;
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const handleToggleStatus = async (id: string, currentStatus: string, name: string) => {
    const nextStatus = currentStatus === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    setRestaurantList((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r))
    );

    try {
      const res = await fetch(`/api/restaurants/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        throw new Error("Failed to update status");
      }
      showToast(`${name} is now ${nextStatus === "ACTIVE" ? "Active" : "Inactive"}`);
    } catch {
      setRestaurantList((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: currentStatus } : r))
      );
      showToast(`Failed to update status for ${name}`);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/restaurants/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error("Failed to delete restaurant");
      }
      setRestaurantList((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      showToast(`Deleted "${deleteTarget.name}" successfully`);
      setDeleteTarget(null);
    } catch {
      showToast(`Failed to delete "${deleteTarget.name}"`);
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredRestaurants = restaurantList.filter(restaurant => {
    const matchesSearch = restaurant.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          restaurant.owner.toLowerCase().includes(searchQuery.toLowerCase());
    
    let matchesStatus = true;
    if (statusFilter === 'active') matchesStatus = restaurant.status === 'ACTIVE';
    else if (statusFilter === 'inactive') matchesStatus = restaurant.status === 'INACTIVE';
    else if (statusFilter === 'pending') matchesStatus = restaurant.status === 'PENDING';

    return matchesSearch && matchesStatus;
  });

  const getPosBadge = (type?: string) => {
    switch (type) {
      case 'CLOUD_POS':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/30">
            Cloud POS
          </span>
        );
      case 'MOCK_POS':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-purple-500/15 text-purple-400 border border-purple-500/30">
            Mock POS
          </span>
        );
      case 'LEGACY_POS':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-teal-500/15 text-teal-400 border border-teal-500/30">
            Legacy POS
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-teal-500/15 text-teal-400 border border-teal-500/30">
            Standard POS
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300 relative z-10">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 animate-in slide-in-from-top-3 fade-in duration-300">
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border backdrop-blur-xl bg-slate-900/90 border-slate-700 text-white">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
            <p className="text-sm font-semibold">{toastMessage}</p>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white drop-shadow-md">Restaurants</h2>
          <p className="text-slate-600 dark:text-slate-300">Manage all registered restaurants and their status.</p>
        </div>
        <Link 
          href="/super-admin/restaurants/register"
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-orange-500 hover:bg-orange-400 text-slate-950 rounded-lg font-bold transition-all shadow-[0_0_15px_rgba(249,115,22,0.4)] hover:shadow-[0_0_25px_rgba(249,115,22,0.8)] border border-orange-400/50 w-full sm:w-auto"
        >
          <Plus className="w-4 h-4" />
          Add Restaurant
        </Link>
      </div>

      {/* Database Error Banner */}
      {dbError && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 dark:text-red-400 text-sm whitespace-pre-wrap break-words">
          <strong>Database Error:</strong> {dbError}
        </div>
      )}

      {/* Filters & Search */}
      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-md p-4 rounded-xl border border-slate-200 dark:border-slate-700/50 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.2)] flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center relative z-20 transition-colors">
        <div className="relative w-full sm:flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search restaurants by name or owner..." 
            className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 text-slate-900 dark:text-slate-200 transition-all shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <CustomSelect
            value={statusFilter}
            onChange={(val) => setStatusFilter(val)}
            options={[
              { value: "", label: "All Statuses" },
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" },
              { value: "pending", label: "Pending" },
            ]}
            className="w-full sm:w-40"
          />
        </div>
      </div>

      {/* Data Table for Tablet & Desktop, Cards for Mobile */}
      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-md rounded-xl border border-slate-200 dark:border-slate-700/50 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.2)] overflow-hidden transition-colors">
        
        {/* Mobile Cards View (Visible on screens < 768px) */}
        <div className="block md:hidden divide-y divide-slate-200 dark:divide-slate-800/60">
          {filteredRestaurants.length > 0 ? (
            filteredRestaurants.map((restaurant) => (
              <div key={restaurant.id} className="p-4 space-y-3 hover:bg-slate-50 dark:hover:bg-slate-800/20 transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 dark:text-orange-400 font-bold text-lg shadow-[0_0_10px_rgba(249,115,22,0.15)] flex-shrink-0">
                      {restaurant.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <Link href={`/super-admin/restaurants/${restaurant.id}`} className="font-semibold text-slate-900 dark:text-slate-200 hover:text-orange-500 dark:hover:text-orange-400 transition-colors text-base truncate block">
                        {restaurant.name}
                      </Link>
                      <p className="text-slate-500 dark:text-slate-400 text-xs truncate">{restaurant.location}</p>
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                      restaurant.status === 'ACTIVE' 
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]'
                        : restaurant.status === 'INACTIVE'
                        ? 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.1)]'
                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.1)]'
                    }`}>
                      {restaurant.status === 'ACTIVE' && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {restaurant.status === 'INACTIVE' && <XCircle className="w-3.5 h-3.5" />}
                      {restaurant.status === 'PENDING' && <Clock className="w-3.5 h-3.5" />}
                      {restaurant.status}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-100 dark:border-slate-800/40">
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block text-[10px] uppercase font-bold tracking-wider">Owner</span>
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate block">{restaurant.owner}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block text-[10px] uppercase font-bold tracking-wider">Branches</span>
                    <span className="font-medium text-slate-800 dark:text-slate-200">{restaurant.branches} {restaurant.branches === 1 ? 'branch' : 'branches'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block text-[10px] uppercase font-bold tracking-wider">POS</span>
                    <div className="mt-0.5">{getPosBadge(restaurant.posType)}</div>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block text-[10px] uppercase font-bold tracking-wider">Added On</span>
                    <span className="text-slate-500 dark:text-slate-400">{restaurant.added}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/40">
                  <Link 
                    href={`/super-admin/restaurants/${restaurant.id}`}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/60 dark:hover:bg-slate-700/80 border border-slate-300 dark:border-slate-600 rounded-lg transition-colors text-center flex-1"
                  >
                    View Details
                  </Link>
                  <button 
                    type="button"
                    onClick={() => handleToggleStatus(restaurant.id, restaurant.status, restaurant.name)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors flex-1 text-center cursor-pointer ${
                      restaurant.status === 'ACTIVE'
                        ? 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/60 dark:hover:bg-slate-700/80 border border-slate-300 dark:border-slate-600'
                        : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 hover:shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                    }`}
                  >
                    {restaurant.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ id: restaurant.id, name: restaurant.name })}
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg text-red-600 dark:text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition-colors cursor-pointer"
                    title="Delete Restaurant"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-sm">
              No restaurants found matching your criteria.
            </div>
          )}
        </div>

        {/* Desktop & Tablet Table View (Visible on screens >= 768px) */}
        <div className="hidden md:block overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse whitespace-nowrap min-w-[700px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300 text-xs uppercase tracking-wider border-b border-slate-200 dark:border-slate-700/50">
                <th className="p-4 font-semibold">Restaurant</th>
                <th className="p-4 font-semibold">POS Integration</th>
                <th className="p-4 font-semibold">Owner</th>
                <th className="p-4 font-semibold">Branches</th>
                <th className="p-4 font-semibold">Added On</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/50 text-sm">
              {filteredRestaurants.length > 0 ? (
                filteredRestaurants.map((restaurant) => (
                  <tr
                    key={restaurant.id}
                    onClick={() => router.push(`/super-admin/restaurants/${restaurant.id}`)}
                    className="hover:bg-orange-500/5 hover:shadow-[inset_4px_0_0_rgba(249,115,22,0.8)] transition-all duration-200 group cursor-pointer"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 dark:text-orange-400 font-bold text-lg shadow-[0_0_10px_rgba(249,115,22,0.15)] group-hover:shadow-[0_0_15px_rgba(249,115,22,0.4)] transition-all">
                          {restaurant.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <Link href={`/super-admin/restaurants/${restaurant.id}`} className="font-semibold text-slate-800 dark:text-slate-200 hover:text-orange-500 dark:hover:text-orange-400 transition-colors drop-shadow-sm">
                            {restaurant.name}
                          </Link>
                          <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">{restaurant.location}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      {getPosBadge(restaurant.posType)}
                    </td>
                    <td className="p-4 text-slate-700 dark:text-slate-300 font-medium">{restaurant.owner}</td>
                    <td className="p-4 text-slate-700 dark:text-slate-300">{restaurant.branches}</td>
                    <td className="p-4 text-slate-500 dark:text-slate-400">{restaurant.added}</td>
                    <td className="p-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                        restaurant.status === 'ACTIVE' 
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]'
                          : restaurant.status === 'INACTIVE'
                          ? 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.1)]'
                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.1)]'
                      }`}>
                        {restaurant.status === 'ACTIVE' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {restaurant.status === 'INACTIVE' && <XCircle className="w-3.5 h-3.5" />}
                        {restaurant.status === 'PENDING' && <Clock className="w-3.5 h-3.5" />}
                        {restaurant.status}
                      </span>
                    </td>
                    <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          type="button"
                          onClick={() => handleToggleStatus(restaurant.id, restaurant.status, restaurant.name)}
                          className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                            restaurant.status === 'ACTIVE'
                              ? 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/60 dark:hover:bg-slate-700/80 border border-slate-300 dark:border-slate-600'
                              : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 hover:shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                          }`}
                        >
                          {restaurant.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ id: restaurant.id, name: restaurant.name })}
                          className="p-1.5 text-red-500 dark:text-red-400 hover:bg-red-500/10 rounded-lg border border-transparent hover:border-red-500/20 transition-colors cursor-pointer"
                          title="Delete Restaurant"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <Link 
                          href={`/super-admin/restaurants/${restaurant.id}`}
                          className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-colors"
                          title="View Details"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500 dark:text-slate-400">
                    No restaurants found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Responsive Pagination Footer */}
        <div className="p-3.5 sm:p-4 border-t border-slate-200 dark:border-slate-700/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/20">
          <div>Showing 1 to {filteredRestaurants.length} of {filteredRestaurants.length} entries</div>
          <div className="flex gap-1.5">
            <button className="px-3 py-1.5 border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-colors disabled:opacity-50 text-xs sm:text-sm" disabled>Prev</button>
            <button className="px-3 py-1.5 bg-orange-500 text-slate-950 font-bold rounded-lg hover:bg-orange-400 transition-colors shadow-[0_0_10px_rgba(249,115,22,0.3)] text-xs sm:text-sm">1</button>
            <button className="px-3 py-1.5 border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-colors disabled:opacity-50 text-xs sm:text-sm" disabled>Next</button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Delete Restaurant</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Are you sure you want to delete <span className="font-semibold text-slate-900 dark:text-white">{deleteTarget.name}</span>? This will permanently remove the restaurant, its branches, admin user, theme, and POS connection from PostgreSQL.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-red-600 hover:bg-red-500 text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
