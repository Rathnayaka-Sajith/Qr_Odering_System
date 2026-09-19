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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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

        {/* Active Branches */}
        <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-xl border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.2)] hover:-translate-y-1 hover:shadow-[0_0_30px_rgba(168,85,247,0.2)] hover:border-purple-500/30 transition-all duration-300 group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-slate-400">Active Branches</p>
              <h3 className="text-3xl font-bold text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.3)] mt-2">3,492</h3>
            </div>
            <div className="p-3 bg-purple-500/10 rounded-lg shadow-[inset_0_0_10px_rgba(168,85,247,0.2)] border border-purple-500/20 group-hover:shadow-[0_0_15px_rgba(168,85,247,0.4)] transition-all">
              <Store className="w-6 h-6 text-purple-400 drop-shadow-[0_0_8px_rgba(192,132,252,0.8)]" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <TrendingUp className="w-4 h-4 text-emerald-400 mr-1 drop-shadow-[0_0_5px_rgba(52,211,153,0.8)]" />
            <span className="text-emerald-400 font-medium">+8%</span>
            <span className="text-slate-500 ml-2">from last month</span>
          </div>
        </div>

        {/* POS Connection Health */}
        <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-xl border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.2)] hover:-translate-y-1 hover:shadow-[0_0_30px_rgba(16,185,129,0.2)] hover:border-emerald-500/30 transition-all duration-300 group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-slate-400">POS Health</p>
              <h3 className="text-3xl font-bold text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.3)] mt-2">99.9%</h3>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-lg shadow-[inset_0_0_10px_rgba(16,185,129,0.2)] border border-emerald-500/20 group-hover:shadow-[0_0_15px_rgba(16,185,129,0.4)] transition-all">
              <WifiHigh className="w-6 h-6 text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-emerald-400 drop-shadow-[0_0_5px_rgba(52,211,153,0.5)]">Optimal connectivity</span>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Onboarded Restaurants */}
        <div className="lg:col-span-2 bg-slate-900/40 backdrop-blur-md rounded-xl border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.2)]">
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

        {/* System Alerts Widget */}
        <div className="bg-slate-900/40 backdrop-blur-md rounded-xl border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.2)] flex flex-col">
          <div className="p-6 border-b border-slate-800/50 flex justify-between items-center bg-slate-800/20">
            <h3 className="text-lg font-semibold text-white drop-shadow-sm">System Alerts</h3>
            <span className="bg-red-500/20 border border-red-500/30 text-red-400 shadow-[0_0_10px_rgba(239,68,68,0.3)] text-xs font-bold px-2 py-1 rounded-full">3 New</span>
          </div>
          <div className="p-0 flex-1 overflow-y-auto custom-scrollbar">
            <div className="divide-y divide-slate-800/50">
              {[
                { title: 'High API Latency', time: '10 mins ago', type: 'error', desc: 'Menu sync API is experiencing >2s latency.' },
                { title: 'POS Disconnection', time: '1 hour ago', type: 'warning', desc: '5 branches of "Burger King" lost POS connection.' },
                { title: 'Database Backup', time: '3 hours ago', type: 'info', desc: 'Automated daily backup completed successfully.' },
                { title: 'New Integrations Added', time: '1 day ago', type: 'info', desc: 'Square POS integration is now globally available.' },
              ].map((alert, i) => (
                <div key={i} className="p-4 hover:bg-slate-800/50 transition-colors group">
                  <div className="flex gap-3">
                    <div className="mt-0.5">
                      {alert.type === 'error' && <AlertTriangle className="w-5 h-5 text-red-400 drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]" />}
                      {alert.type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.8)]" />}
                      {alert.type === 'info' && <div className="w-5 h-5 rounded-full bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.6)] flex items-center justify-center font-bold text-xs">i</div>}
                    </div>
                    <div>
                      <div className="flex justify-between items-start mb-1">
                        <h4 className="text-sm font-semibold text-slate-200 group-hover:text-white transition-colors">{alert.title}</h4>
                        <span className="text-xs text-slate-500">{alert.time}</span>
                      </div>
                      <p className="text-sm text-slate-400 leading-snug">{alert.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="p-4 border-t border-slate-800/50 bg-slate-800/20">
            <Link href="/super-admin/system-monitoring" className="block text-center w-full py-2 text-sm font-medium text-slate-300 bg-slate-800/50 hover:bg-slate-700/80 hover:text-white rounded-lg transition-all border border-slate-700 hover:border-slate-600 shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)]">
              View All Alerts
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
