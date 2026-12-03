'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { mockDashboardStats } from '@/lib/admin-mock-data';
import { useNav } from '@/context/NavContext';
import { 
  LayoutDashboard, 
  Grid3X3, 
  ShoppingCart, 
  UtensilsCrossed, 
  Banknote, 
  ArrowUpRight, 
  ArrowDownRight,
  Upload,
  X
} from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const { collapseNav, restoreNav } = useNav();
  const statIcons = [Grid3X3, ShoppingCart, UtensilsCrossed, Banknote];
  const [statsCards, setStatsCards] = useState(mockDashboardStats.map(card => ({ ...card, value: '...' })));
  const [statsError, setStatsError] = useState('');
  const [tablesDetailedData, setTablesDetailedData] = useState<{ total: number; occupied: string[]; available: string[]; reserved: string[] }>({
    total: 0, occupied: [], available: [], reserved: [],
  });
  const [activeOrdersData, setActiveOrdersData] = useState<{ id: string; table: string; status: string; time: string }[]>([]);
  const [revenueData, setRevenueData] = useState<{ id: string; amount: string; method: string; time: string }[]>([]);
  const todayRevenue = statsCards.find(s => s.label === "Today's Revenue")?.value;

  useEffect(() => {
    let active = true;
    fetch('/api/admin/stats')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (!data?.stats) throw new Error('Statistics unavailable');
        setStatsCards([
          { label: 'Total Tables', value: String(data.stats.totalTables), change: '+0%', changeType: 'neutral', icon: 'Grid3X3' },
          { label: 'Active Orders', value: String(data.stats.activeOrders), change: '+0%', changeType: 'neutral', icon: 'ShoppingCart' },
          { label: 'Menu Items', value: String(data.stats.menuItems), change: '+0%', changeType: 'neutral', icon: 'UtensilsCrossed' },
          { label: "Today's Revenue", value: data.stats.todayRevenue, change: '+0%', changeType: 'neutral', icon: 'DollarSign' },
        ]);
        if (data.tablesDetailed) setTablesDetailedData(data.tablesDetailed);
        if (data.activeOrders) setActiveOrdersData(data.activeOrders);
        if (data.transactions) setRevenueData(data.transactions);
      })
      .catch(() => { if (active) setStatsError('Dashboard totals could not be loaded. Refresh to try again.'); });
    return () => {
      active = false;
    };
  }, []);

  const [greeting, setGreeting] = useState(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  });

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 18) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  }, []);

  const [showTablesPopup, setShowTablesPopup] = useState(false);
  const [showOrdersPopup, setShowOrdersPopup] = useState(false);
  const [showRevenuePopup, setShowRevenuePopup] = useState(false);

  const isAnyPopupOpen = showTablesPopup || showOrdersPopup || showRevenuePopup;

  useEffect(() => {
    if (isAnyPopupOpen) {
      collapseNav();
      return () => {
        restoreNav();
      };
    }
  }, [isAnyPopupOpen, collapseNav, restoreNav]);

  const handleStatClick = (index: number) => {
    if (index === 0) setShowTablesPopup(true);
    if (index === 1) setShowOrdersPopup(true);
    if (index === 2) router.push('/dashboard/menu');
    if (index === 3) setShowRevenuePopup(true);
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {statsError && <p role="alert">{statsError}</p>}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white tracking-tight" suppressHydrationWarning>
          {greeting}, Admin
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsCards.map((stat, index) => {
          const Icon = statIcons[index] || LayoutDashboard;
          const isPositive = stat.change.startsWith('+');

          return (
            <button 
              key={index}
              onClick={() => handleStatClick(index)}
              className="text-left glass-card p-6 hover:scale-[1.03] focus:outline-none focus:ring-2 focus:ring-orange-500/50 rounded-2xl cursor-pointer"
            >
              <div className="flex items-start justify-between">
                <div className="w-12 h-12 rounded-2xl bg-orange-500/10 dark:bg-orange-500/20 border border-orange-500/20 flex items-center justify-center">
                  <Icon className="w-6 h-6 text-orange-500" />
                </div>

              </div>
              <div className="mt-4">
                <h3 className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight">{stat.value}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{stat.label}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link 
            href="/dashboard/tables"
            className="glass-card rounded-2xl hover:scale-[1.02] p-5 group flex items-center gap-4 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 dark:bg-orange-500/20 border border-orange-500/20 flex items-center justify-center group-hover:bg-orange-500/20 dark:group-hover:bg-orange-500/30 transition-colors">
              <Grid3X3 className="w-5 h-5 text-gray-500 dark:text-gray-400 group-hover:text-orange-500 transition-colors" />
            </div>
            <span className="font-medium text-gray-700 dark:text-gray-200 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
              Manage Tables
            </span>
          </Link>

          <Link 
            href="/dashboard/menu"
            className="glass-card rounded-2xl hover:scale-[1.02] p-5 group flex items-center gap-4 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 dark:bg-orange-500/20 border border-orange-500/20 flex items-center justify-center group-hover:bg-orange-500/20 dark:group-hover:bg-orange-500/30 transition-colors">
              <UtensilsCrossed className="w-5 h-5 text-gray-500 dark:text-gray-400 group-hover:text-orange-500 transition-colors" />
            </div>
            <span className="font-medium text-gray-700 dark:text-gray-200 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
              Edit Menu
            </span>
          </Link>

          <Link 
            href="/dashboard/menu-sync"
            className="glass-card rounded-2xl hover:scale-[1.02] p-5 group flex items-center gap-4 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 dark:bg-orange-500/20 border border-orange-500/20 flex items-center justify-center group-hover:bg-orange-500/20 dark:group-hover:bg-orange-500/30 transition-colors">
              <Upload className="w-5 h-5 text-gray-500 dark:text-gray-400 group-hover:text-orange-500 transition-colors" />
            </div>
            <span className="font-medium text-gray-700 dark:text-gray-200 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
              Menu Sync
            </span>
          </Link>
        </div>
      </div>

      {/* Tables Modal */}
      {showTablesPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/80 dark:bg-black/90 backdrop-blur-3xl animate-fadeIn">
          <div className="glass-modal rounded-3xl w-full max-w-5xl border border-white/20 dark:border-white/10 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-scaleIn">
            <div className="px-6 py-4 border-b border-white/20 dark:border-white/10 flex justify-between items-center bg-white/30 dark:bg-white/5">
              <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Grid3X3 className="w-5 h-5 text-orange-500" />
                Table Status Overview
              </h3>
              <button 
                onClick={() => setShowTablesPopup(false)} 
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1 rounded-lg hover:bg-white/20 dark:hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 flex flex-col gap-4 overflow-y-auto">
              <div className="flex justify-between items-center p-4 bg-white/30 dark:bg-white/5 rounded-xl border border-white/20 dark:border-white/10">
                <span className="text-gray-600 dark:text-gray-300 font-medium">Total Tables</span>
                <span className="text-2xl font-bold text-gray-900 dark:text-white">{tablesDetailedData.total}</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1">
                <div className="flex flex-col p-4 bg-blue-50/50 dark:bg-blue-900/20 rounded-xl gap-3 border border-blue-200/50 dark:border-blue-900/30">
                  <div className="flex justify-between items-center text-blue-700 dark:text-blue-400">
                    <span className="font-medium">Occupied</span>
                    <span className="text-xl font-bold">{tablesDetailedData.occupied.length}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {tablesDetailedData.occupied.map(t => (
                      <span key={t} className="px-2.5 py-1 text-xs font-semibold bg-white/80 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 rounded-lg border border-blue-200/60 dark:border-blue-800/50">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col p-4 bg-emerald-50/50 dark:bg-emerald-900/20 rounded-xl gap-3 border border-emerald-200/50 dark:border-emerald-900/30">
                  <div className="flex justify-between items-center text-emerald-700 dark:text-emerald-400">
                    <span className="font-medium">Available</span>
                    <span className="text-xl font-bold">{tablesDetailedData.available.length}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {tablesDetailedData.available.map(t => (
                      <span key={t} className="px-2.5 py-1 text-xs font-semibold bg-white/80 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-300 rounded-lg border border-emerald-200/60 dark:border-emerald-800/50">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col p-4 bg-amber-50/50 dark:bg-amber-900/20 rounded-xl gap-3 border border-amber-200/50 dark:border-amber-900/30">
                  <div className="flex justify-between items-center text-amber-700 dark:text-amber-400">
                    <span className="font-medium">Reserved</span>
                    <span className="text-xl font-bold">{tablesDetailedData.reserved.length}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {tablesDetailedData.reserved.map(t => (
                      <span key={t} className="px-2.5 py-1 text-xs font-semibold bg-white/80 dark:bg-amber-900/40 text-amber-600 dark:text-amber-300 rounded-lg border border-amber-200/60 dark:border-amber-800/50">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-white/20 dark:border-white/10 bg-white/30 dark:bg-white/5">
              <Link href="/dashboard/tables" className="block text-center text-sm font-medium text-orange-600 hover:text-orange-700 dark:text-orange-500 dark:hover:text-orange-400">
                Manage All Tables &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Orders Modal */}
      {showOrdersPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/80 dark:bg-black/90 backdrop-blur-3xl animate-fadeIn">
          <div className="glass-modal rounded-3xl w-full max-w-md border border-white/20 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[80vh] animate-scaleIn">
            <div className="px-6 py-4 border-b border-white/20 dark:border-white/10 flex justify-between items-center bg-white/30 dark:bg-white/5">
              <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-orange-500" />
                Active Orders
              </h3>
              <button 
                onClick={() => setShowOrdersPopup(false)} 
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1 rounded-lg hover:bg-white/20 dark:hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3">
              {activeOrdersData.map((order, i) => (
                <div key={i} className="flex justify-between items-center p-4 border border-white/20 dark:border-white/10 bg-white/20 dark:bg-white/5 rounded-xl hover:border-orange-500/40 hover:bg-white/30 dark:hover:bg-white/10 transition-all duration-200">
                  <div>
                    <p className="font-bold text-gray-900 dark:text-white">{order.id}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{order.table} • {order.time}</p>
                  </div>
                  <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${
                    order.status === 'Ready' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20' :
                    order.status === 'Preparing' ? 'bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20' :
                    'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20'
                  }`}>
                    {order.status}
                  </span>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-white/20 dark:border-white/10 bg-white/30 dark:bg-white/5">
              <Link href="/dashboard/orders" className="block text-center text-sm font-medium text-orange-600 hover:text-orange-700 dark:text-orange-500 dark:hover:text-orange-400">
                View All Orders &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Revenue Modal */}
      {showRevenuePopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/80 dark:bg-black/90 backdrop-blur-3xl animate-fadeIn">
          <div className="glass-modal rounded-3xl w-full max-w-md border border-white/20 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[80vh] animate-scaleIn">
            <div className="px-6 py-4 border-b border-white/20 dark:border-white/10 flex justify-between items-center bg-white/30 dark:bg-white/5">
              <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Banknote className="w-5 h-5 text-orange-500" />
                Today's Revenue
              </h3>
              <button 
                onClick={() => setShowRevenuePopup(false)} 
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1 rounded-lg hover:bg-white/20 dark:hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 bg-orange-500/10 dark:bg-orange-500/20 flex flex-col items-center justify-center border-b border-white/20 dark:border-white/10 backdrop-blur-md">
              <span className="text-sm font-medium text-orange-600 dark:text-orange-400 mb-1">Total Collections</span>
              <span className="text-4xl font-bold text-gray-900 dark:text-white">{todayRevenue}</span>
            </div>
            <div className="p-4 overflow-y-auto space-y-2">
              {revenueData.map((tx, i) => (
                <div key={i} className="flex justify-between items-center p-3 hover:bg-white/30 dark:hover:bg-white/10 rounded-xl transition-colors border border-transparent hover:border-white/20 dark:hover:border-white/10">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border ${
                      tx.method === 'Card' 
                        ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/20' 
                        : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                    }`}>
                      {tx.method}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{tx.id}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{tx.time}</p>
                    </div>
                  </div>
                  <span className="font-bold text-gray-900 dark:text-white">+Rs. {tx.amount}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
