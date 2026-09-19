'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { mockDashboardStats } from '@/lib/admin-mock-data';
import { 
  LayoutDashboard, 
  Grid3X3, 
  ShoppingCart, 
  UtensilsCrossed, 
  DollarSign, 
  ArrowUpRight, 
  ArrowDownRight,
  Upload,
  X
} from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const statIcons = [Grid3X3, ShoppingCart, UtensilsCrossed, DollarSign];

  const [showTablesPopup, setShowTablesPopup] = useState(false);
  const [showOrdersPopup, setShowOrdersPopup] = useState(false);
  const [showRevenuePopup, setShowRevenuePopup] = useState(false);

  // Mock data for popups
  const tablesDetailedData = {
    total: 24,
    occupied: ['Table 4', 'Table 7', 'Table 12', 'Table 15', 'Patio 2', 'Patio 3', 'Booth 1', 'Booth 2'],
    available: ['Table 1', 'Table 2', 'Table 3', 'Table 5', 'Table 6', 'Table 8', 'Table 9', 'Table 10', 'Table 11', 'Table 14', 'Patio 1', 'Patio 4', 'Booth 3', 'Booth 4'],
    reserved: ['Table 13', 'Booth 5']
  };

  const activeOrdersData = [
    { id: 'ORD-1029', table: 'Table 4', status: 'Preparing', time: '10 min ago' },
    { id: 'ORD-1030', table: 'Table 7', status: 'Ready', time: '2 min ago' },
    { id: 'ORD-1031', table: 'Table 12', status: 'Received', time: 'Just now' },
    { id: 'ORD-1032', table: 'Patio 2', status: 'Preparing', time: '15 min ago' },
  ];

  const revenueData = Array.from({ length: 15 }).map((_, i) => ({
    id: `TXN-${9000 + i}`,
    amount: (Math.random() * 50 + 15).toFixed(2),
    method: Math.random() > 0.4 ? 'Card' : 'Cash',
    time: `${Math.floor(Math.random() * 12 + 1)}:${Math.floor(Math.random() * 50 + 10)} PM`
  }));

  const handleStatClick = (index: number) => {
    if (index === 0) setShowTablesPopup(true);
    if (index === 1) setShowOrdersPopup(true);
    if (index === 2) router.push('/dashboard/menu');
    if (index === 3) setShowRevenuePopup(true);
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Good evening, Admin
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Here's what's happening with your restaurant today.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
        {mockDashboardStats.map((stat, index) => {
          const Icon = statIcons[index] || LayoutDashboard;
          const isPositive = stat.change.startsWith('+');

          return (
            <button 
              key={index}
              onClick={() => handleStatClick(index)}
              className="text-left bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm p-6 hover:border-orange-500 dark:hover:border-orange-500 transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <div className="flex items-start justify-between">
                <div className="w-12 h-12 rounded-xl bg-orange-50 dark:bg-orange-500/10 flex items-center justify-center">
                  <Icon className="w-6 h-6 text-orange-500" />
                </div>
                <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                  isPositive 
                    ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10' 
                    : 'text-red-600 bg-red-50 dark:bg-red-500/10'
                }`}>
                  {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                  {stat.change}
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-3xl font-bold text-gray-900 dark:text-white">{stat.value}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{stat.label}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-8">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link 
            href="/dashboard/tables"
            className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 hover:border-orange-300 dark:hover:border-orange-500/30 transition-colors group flex items-center gap-4"
          >
            <div className="w-10 h-10 rounded-lg bg-gray-50 dark:bg-gray-800 flex items-center justify-center group-hover:bg-orange-50 dark:group-hover:bg-orange-500/10 transition-colors">
              <Grid3X3 className="w-5 h-5 text-gray-500 dark:text-gray-400 group-hover:text-orange-500 transition-colors" />
            </div>
            <span className="font-medium text-gray-700 dark:text-gray-200 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
              Manage Tables
            </span>
          </Link>

          <Link 
            href="/dashboard/menu"
            className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 hover:border-orange-300 dark:hover:border-orange-500/30 transition-colors group flex items-center gap-4"
          >
            <div className="w-10 h-10 rounded-lg bg-gray-50 dark:bg-gray-800 flex items-center justify-center group-hover:bg-orange-50 dark:group-hover:bg-orange-500/10 transition-colors">
              <UtensilsCrossed className="w-5 h-5 text-gray-500 dark:text-gray-400 group-hover:text-orange-500 transition-colors" />
            </div>
            <span className="font-medium text-gray-700 dark:text-gray-200 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
              Edit Menu
            </span>
          </Link>

          <Link 
            href="/dashboard/import"
            className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 hover:border-orange-300 dark:hover:border-orange-500/30 transition-colors group flex items-center gap-4"
          >
            <div className="w-10 h-10 rounded-lg bg-gray-50 dark:bg-gray-800 flex items-center justify-center group-hover:bg-orange-50 dark:group-hover:bg-orange-500/10 transition-colors">
              <Upload className="w-5 h-5 text-gray-500 dark:text-gray-400 group-hover:text-orange-500 transition-colors" />
            </div>
            <span className="font-medium text-gray-700 dark:text-gray-200 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
              Import Data
            </span>
          </Link>
        </div>
      </div>

      {/* Tables Modal */}
      {showTablesPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-5xl border border-gray-200 dark:border-gray-800 shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gray-50 dark:bg-gray-900/50">
              <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Grid3X3 className="w-5 h-5 text-orange-500" />
                Table Status Overview
              </h3>
              <button onClick={() => setShowTablesPopup(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 flex flex-col gap-4 overflow-y-auto">
              <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                <span className="text-gray-600 dark:text-gray-300 font-medium">Total Tables</span>
                <span className="text-2xl font-bold text-gray-900 dark:text-white">{tablesDetailedData.total}</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1">
                <div className="flex flex-col p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl gap-3 border border-blue-100 dark:border-blue-900/30">
                  <div className="flex justify-between items-center text-blue-700 dark:text-blue-400">
                    <span className="font-medium">Occupied</span>
                    <span className="text-xl font-bold">{tablesDetailedData.occupied.length}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {tablesDetailedData.occupied.map(t => (
                      <span key={t} className="px-2.5 py-1 text-xs font-semibold bg-white dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 rounded-lg border border-blue-100 dark:border-blue-800/50">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl gap-3 border border-emerald-100 dark:border-emerald-900/30">
                  <div className="flex justify-between items-center text-emerald-700 dark:text-emerald-400">
                    <span className="font-medium">Available</span>
                    <span className="text-xl font-bold">{tablesDetailedData.available.length}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {tablesDetailedData.available.map(t => (
                      <span key={t} className="px-2.5 py-1 text-xs font-semibold bg-white dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-300 rounded-lg border border-emerald-100 dark:border-emerald-800/50">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl gap-3 border border-amber-100 dark:border-amber-900/30">
                  <div className="flex justify-between items-center text-amber-700 dark:text-amber-400">
                    <span className="font-medium">Reserved</span>
                    <span className="text-xl font-bold">{tablesDetailedData.reserved.length}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {tablesDetailedData.reserved.map(t => (
                      <span key={t} className="px-2.5 py-1 text-xs font-semibold bg-white dark:bg-amber-900/40 text-amber-600 dark:text-amber-300 rounded-lg border border-amber-100 dark:border-amber-800/50">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50">
              <Link href="/dashboard/tables" className="block text-center text-sm font-medium text-orange-600 hover:text-orange-700 dark:text-orange-500 dark:hover:text-orange-400">
                Manage All Tables &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Orders Modal */}
      {showOrdersPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md border border-gray-200 dark:border-gray-800 shadow-xl overflow-hidden flex flex-col max-h-[80vh]">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gray-50 dark:bg-gray-900/50">
              <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-orange-500" />
                Active Orders
              </h3>
              <button onClick={() => setShowOrdersPopup(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3">
              {activeOrdersData.map((order, i) => (
                <div key={i} className="flex justify-between items-center p-4 border border-gray-100 dark:border-gray-800 rounded-xl hover:border-orange-200 dark:hover:border-orange-900/50 transition-colors">
                  <div>
                    <p className="font-bold text-gray-900 dark:text-white">{order.id}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{order.table} • {order.time}</p>
                  </div>
                  <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                    order.status === 'Ready' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' :
                    order.status === 'Preparing' ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400' :
                    'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400'
                  }`}>
                    {order.status}
                  </span>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50">
              <Link href="/dashboard/orders" className="block text-center text-sm font-medium text-orange-600 hover:text-orange-700 dark:text-orange-500 dark:hover:text-orange-400">
                View All Orders &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Revenue Modal */}
      {showRevenuePopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md border border-gray-200 dark:border-gray-800 shadow-xl overflow-hidden flex flex-col max-h-[80vh]">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gray-50 dark:bg-gray-900/50">
              <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-orange-500" />
                Today's Revenue
              </h3>
              <button onClick={() => setShowRevenuePopup(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 bg-orange-50 dark:bg-orange-500/10 flex flex-col items-center justify-center border-b border-gray-100 dark:border-gray-800">
              <span className="text-sm font-medium text-orange-600 dark:text-orange-500 mb-1">Total Collections</span>
              <span className="text-4xl font-bold text-gray-900 dark:text-white">$1,248.50</span>
            </div>
            <div className="p-4 overflow-y-auto space-y-2">
              {revenueData.map((tx, i) => (
                <div key={i} className="flex justify-between items-center p-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 rounded-lg transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                      tx.method === 'Card' 
                        ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' 
                        : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'
                    }`}>
                      {tx.method === 'Card' ? 'CC' : '$$'}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{tx.id}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{tx.time}</p>
                    </div>
                  </div>
                  <span className="font-bold text-gray-900 dark:text-white">+${tx.amount}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
