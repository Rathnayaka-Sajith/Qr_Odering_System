import React from 'react';
import Link from 'next/link';
import { 
  Building2, 
  Store, 
  WifiHigh, 
  AlertTriangle, 
  TrendingUp, 
  Users 
} from 'lucide-react';

export default function SuperAdminDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white drop-shadow-md">Platform Overview</h2>
        <p className="text-slate-400">Monitor the overall health and statistics of the Q-Menu platform.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
        {/* Total Restaurants */}
        <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-xl border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.2)] hover:-translate-y-1 hover:shadow-[0_0_30px_rgba(59,130,246,0.2)] hover:border-blue-500/30 transition-all duration-300 group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-slate-400">Total Restaurants</p>
              <h3 className="text-3xl font-bold text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.3)] mt-2">1,248</h3>
            </div>
            <div className="p-3 bg-blue-500/10 rounded-lg shadow-[inset_0_0_10px_rgba(59,130,246,0.2)] border border-blue-500/20 group-hover:shadow-[0_0_15px_rgba(59,130,246,0.4)] transition-all">
              <Building2 className="w-6 h-6 text-blue-400 drop-shadow-[0_0_8px_rgba(96,165,250,0.8)]" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <TrendingUp className="w-4 h-4 text-emerald-400 mr-1 drop-shadow-[0_0_5px_rgba(52,211,153,0.8)]" />
            <span className="text-emerald-400 font-medium">+12%</span>
            <span className="text-slate-500 ml-2">from last month</span>
          </div>
        </div>


        {/* Active Users (Bonus stat) */}
        <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-xl border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.2)] hover:-translate-y-1 hover:shadow-[0_0_30px_rgba(249,115,22,0.2)] hover:border-orange-500/30 transition-all duration-300 group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-slate-400">Active Diners</p>
              <h3 className="text-3xl font-bold text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.3)] mt-2">45.2k</h3>
            </div>
            <div className="p-3 bg-orange-500/10 rounded-lg shadow-[inset_0_0_10px_rgba(249,115,22,0.2)] border border-orange-500/20 group-hover:shadow-[0_0_15px_rgba(249,115,22,0.4)] transition-all">
              <Users className="w-6 h-6 text-orange-400 drop-shadow-[0_0_8px_rgba(251,146,60,0.8)]" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <TrendingUp className="w-4 h-4 text-emerald-400 mr-1 drop-shadow-[0_0_5px_rgba(52,211,153,0.8)]" />
            <span className="text-emerald-400 font-medium">+24%</span>
            <span className="text-slate-500 ml-2">from last month</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* Recent Onboarded Restaurants */}
        <div className="bg-slate-900/40 backdrop-blur-md rounded-xl border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.2)]">
          <div className="p-6 border-b border-slate-800/50 flex justify-between items-center">
            <h3 className="text-lg font-semibold text-white drop-shadow-sm">Recent Onboarded Restaurants</h3>
            <Link href="/super-admin/restaurants" className="text-sm text-cyan-400 font-medium hover:text-cyan-300 hover:drop-shadow-[0_0_5px_rgba(34,211,238,0.5)] transition-all">View All</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-800/30 text-slate-400 text-sm border-b border-slate-800/50">
                  <th className="p-4 font-medium">Restaurant Name</th>
                  <th className="p-4 font-medium">Location</th>
                  <th className="p-4 font-medium">Branches</th>
                  <th className="p-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {[
                  { name: 'Burger King', location: 'New York, NY', branches: 12, status: 'Active' },
                  { name: 'Pizza Hut', location: 'Chicago, IL', branches: 8, status: 'Active' },
                  { name: 'Taco Bell', location: 'Los Angeles, CA', branches: 15, status: 'Pending POS' },
                  { name: 'Subway', location: 'Houston, TX', branches: 22, status: 'Active' },
                ].map((restaurant, i) => (
                  <tr key={i} className="hover:bg-cyan-500/5 hover:shadow-[inset_4px_0_0_rgba(34,211,238,0.8)] transition-all duration-200">
                    <td className="p-4">
                      <div className="font-medium text-slate-200">{restaurant.name}</div>
                    </td>
                    <td className="p-4 text-slate-400">{restaurant.location}</td>
                    <td className="p-4 text-slate-400">{restaurant.branches}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                        restaurant.status === 'Active' 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.1)]'
                      }`}>
                        {restaurant.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
