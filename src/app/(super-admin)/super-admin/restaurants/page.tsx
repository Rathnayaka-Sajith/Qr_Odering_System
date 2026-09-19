"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Search, 
  Filter, 
  MoreVertical, 
  Plus, 
  CheckCircle2, 
  XCircle,
  Clock
} from 'lucide-react';
import CustomSelect from '@/components/CustomSelect';

export default function RestaurantsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const restaurants = [
    { id: '1', name: 'Burger King', location: 'New York, NY', branches: 12, owner: 'John Doe', status: 'Active', added: '2023-01-15' },
    { id: '2', name: 'Pizza Hut', location: 'Chicago, IL', branches: 8, owner: 'Jane Smith', status: 'Active', added: '2023-03-22' },
    { id: '3', name: 'Taco Bell', location: 'Los Angeles, CA', branches: 15, owner: 'Mike Johnson', status: 'Pending POS', added: '2023-06-10' },
    { id: '4', name: 'Subway', location: 'Houston, TX', branches: 22, owner: 'Sarah Williams', status: 'Active', added: '2022-11-05' },
    { id: '5', name: 'KFC', location: 'Miami, FL', branches: 5, owner: 'Robert Brown', status: 'Inactive', added: '2023-08-30' },
    { id: '6', name: 'Domino\'s', location: 'Seattle, WA', branches: 10, owner: 'Emily Davis', status: 'Active', added: '2023-02-14' },
  ];

  const filteredRestaurants = restaurants.filter(restaurant => {
    const matchesSearch = restaurant.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          restaurant.owner.toLowerCase().includes(searchQuery.toLowerCase());
    
    let matchesStatus = true;
    if (statusFilter === 'active') matchesStatus = restaurant.status === 'Active';
    else if (statusFilter === 'inactive') matchesStatus = restaurant.status === 'Inactive';
    else if (statusFilter === 'pending') matchesStatus = restaurant.status === 'Pending POS';

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white drop-shadow-md">Restaurants</h2>
          <p className="text-slate-400">Manage all registered restaurants and their status.</p>
        </div>
        <Link 
          href="/super-admin/restaurants/register"
          className="flex items-center justify-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg font-bold transition-all shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:shadow-[0_0_25px_rgba(6,182,212,0.8)] border border-cyan-300/50"
        >
          <Plus className="w-4 h-4" />
          Add Restaurant
        </Link>
      </div>

      {/* Filters & Search */}
      <div className="bg-slate-900/40 backdrop-blur-md p-4 rounded-xl border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.2)] flex flex-col md:flex-row gap-4 justify-between items-center relative z-20">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search restaurants by name or owner..." 
            className="w-full pl-9 pr-4 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 text-slate-200 transition-all shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] placeholder:text-slate-500"
          />
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <CustomSelect
            value={statusFilter}
            onChange={(val) => setStatusFilter(val)}
            options={[
              { value: "", label: "All Statuses" },
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" },
              { value: "pending", label: "Pending POS" },
            ]}
            className="flex-1 md:flex-none w-full md:w-40"
          />
          <button className="flex items-center gap-2 px-3 py-2 border border-slate-700/50 text-slate-300 rounded-lg text-sm font-medium hover:bg-slate-800/50 transition-colors shadow-[0_4px_12px_rgba(0,0,0,0.1)]">
            <Filter className="w-4 h-4" />
            <span className="hidden sm:inline">More Filters</span>
          </button>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-slate-900/40 backdrop-blur-md rounded-xl border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.2)] overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse whitespace-nowrap">
            <thead>
              <tr className="bg-slate-800/30 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-700/50">
                <th className="p-4 font-medium">Restaurant</th>
                <th className="p-4 font-medium">Owner</th>
                <th className="p-4 font-medium">Branches</th>
                <th className="p-4 font-medium">Added On</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50 text-sm">
              {filteredRestaurants.length > 0 ? (
                filteredRestaurants.map((restaurant) => (
                  <tr key={restaurant.id} className="hover:bg-cyan-500/5 hover:shadow-[inset_4px_0_0_rgba(34,211,238,0.8)] transition-all duration-200 group">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-cyan-400 font-bold text-lg shadow-[0_0_10px_rgba(6,182,212,0.15)] group-hover:shadow-[0_0_15px_rgba(6,182,212,0.4)] transition-all">
                          {restaurant.name.charAt(0)}
                        </div>
                        <div>
                          <Link href={`/super-admin/restaurants/${restaurant.id}`} className="font-semibold text-slate-200 hover:text-cyan-400 transition-colors drop-shadow-sm">
                            {restaurant.name}
                          </Link>
                          <p className="text-slate-500 text-xs">{restaurant.location}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-slate-300 font-medium">{restaurant.owner}</td>
                    <td className="p-4 text-slate-400">{restaurant.branches}</td>
                    <td className="p-4 text-slate-400">{restaurant.added}</td>
                    <td className="p-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                        restaurant.status === 'Active' 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]'
                          : restaurant.status === 'Inactive'
                          ? 'bg-red-500/10 text-red-400 border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.1)]'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.1)]'
                      }`}>
                        {restaurant.status === 'Active' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {restaurant.status === 'Inactive' && <XCircle className="w-3.5 h-3.5" />}
                        {restaurant.status === 'Pending POS' && <Clock className="w-3.5 h-3.5" />}
                        {restaurant.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {restaurant.status === 'Active' ? (
                          <button className="px-3 py-1 text-xs font-medium text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-lg transition-colors hover:shadow-[0_0_10px_rgba(239,68,68,0.2)]">
                            Deactivate
                          </button>
                        ) : (
                          <button className="px-3 py-1 text-xs font-medium text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-lg transition-colors hover:shadow-[0_0_10px_rgba(16,185,129,0.2)]">
                            Activate
                          </button>
                        )}
                        <button className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800/50 transition-colors">
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    No restaurants found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-slate-700/50 flex items-center justify-between text-sm text-slate-400 bg-slate-800/20">
          <div>Showing 1 to {filteredRestaurants.length} of {filteredRestaurants.length} entries</div>
          <div className="flex gap-1">
            <button className="px-3 py-1 border border-slate-700/50 rounded hover:bg-slate-800/50 transition-colors disabled:opacity-50" disabled>Prev</button>
            <button className="px-3 py-1 bg-cyan-500 text-slate-950 font-medium rounded hover:bg-cyan-400 transition-colors shadow-[0_0_10px_rgba(6,182,212,0.3)]">1</button>
            <button className="px-3 py-1 border border-slate-700/50 rounded hover:bg-slate-800/50 transition-colors disabled:opacity-50" disabled>Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}
