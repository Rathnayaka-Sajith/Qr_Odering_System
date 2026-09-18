import React from 'react';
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
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Platform Overview</h2>
        <p className="text-gray-500 dark:text-gray-400">Monitor the overall health and statistics of the Q-Menu platform.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Restaurants */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Restaurants</p>
              <h3 className="text-3xl font-bold text-gray-900 dark:text-white mt-2">1,248</h3>
            </div>
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <Building2 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <TrendingUp className="w-4 h-4 text-emerald-500 mr-1" />
            <span className="text-emerald-500 font-medium">+12%</span>
            <span className="text-gray-500 dark:text-gray-400 ml-2">from last month</span>
          </div>
        </div>

        {/* Active Branches */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Active Branches</p>
              <h3 className="text-3xl font-bold text-gray-900 dark:text-white mt-2">3,492</h3>
            </div>
            <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <Store className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <TrendingUp className="w-4 h-4 text-emerald-500 mr-1" />
            <span className="text-emerald-500 font-medium">+8%</span>
            <span className="text-gray-500 dark:text-gray-400 ml-2">from last month</span>
          </div>
        </div>

        {/* POS Connection Health */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">POS Health</p>
              <h3 className="text-3xl font-bold text-gray-900 dark:text-white mt-2">99.9%</h3>
            </div>
            <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
              <WifiHigh className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-gray-500 dark:text-gray-400">Optimal connectivity</span>
          </div>
        </div>

        {/* Active Users (Bonus stat) */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Active Diners</p>
              <h3 className="text-3xl font-bold text-gray-900 dark:text-white mt-2">45.2k</h3>
            </div>
            <div className="p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
              <Users className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <TrendingUp className="w-4 h-4 text-emerald-500 mr-1" />
            <span className="text-emerald-500 font-medium">+24%</span>
            <span className="text-gray-500 dark:text-gray-400 ml-2">from last month</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Onboarded Restaurants */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
          <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Onboarded Restaurants</h3>
            <button className="text-sm text-blue-600 dark:text-blue-400 font-medium hover:underline">View All</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/50 dark:bg-gray-800/50 text-gray-500 dark:text-gray-400 text-sm">
                  <th className="p-4 font-medium">Restaurant Name</th>
                  <th className="p-4 font-medium">Location</th>
                  <th className="p-4 font-medium">Branches</th>
                  <th className="p-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {[
                  { name: 'Burger King', location: 'New York, NY', branches: 12, status: 'Active' },
                  { name: 'Pizza Hut', location: 'Chicago, IL', branches: 8, status: 'Active' },
                  { name: 'Taco Bell', location: 'Los Angeles, CA', branches: 15, status: 'Pending POS' },
                  { name: 'Subway', location: 'Houston, TX', branches: 22, status: 'Active' },
                ].map((restaurant, i) => (
                  <tr key={i} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/50 transition-colors">
                    <td className="p-4">
                      <div className="font-medium text-gray-900 dark:text-white">{restaurant.name}</div>
                    </td>
                    <td className="p-4 text-gray-500 dark:text-gray-400">{restaurant.location}</td>
                    <td className="p-4 text-gray-500 dark:text-gray-400">{restaurant.branches}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        restaurant.status === 'Active' 
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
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
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col">
          <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">System Alerts</h3>
            <span className="bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400 text-xs font-bold px-2 py-1 rounded-full">3 New</span>
          </div>
          <div className="p-0 flex-1 overflow-y-auto">
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              {[
                { title: 'High API Latency', time: '10 mins ago', type: 'error', desc: 'Menu sync API is experiencing >2s latency.' },
                { title: 'POS Disconnection', time: '1 hour ago', type: 'warning', desc: '5 branches of "Burger King" lost POS connection.' },
                { title: 'Database Backup', time: '3 hours ago', type: 'info', desc: 'Automated daily backup completed successfully.' },
                { title: 'New Integrations Added', time: '1 day ago', type: 'info', desc: 'Square POS integration is now globally available.' },
              ].map((alert, i) => (
                <div key={i} className="p-4 hover:bg-gray-50/50 dark:hover:bg-gray-700/50 transition-colors">
                  <div className="flex gap-3">
                    <div className="mt-0.5">
                      {alert.type === 'error' && <AlertTriangle className="w-5 h-5 text-red-500" />}
                      {alert.type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-500" />}
                      {alert.type === 'info' && <div className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs">i</div>}
                    </div>
                    <div>
                      <div className="flex justify-between items-start mb-1">
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">{alert.title}</h4>
                        <span className="text-xs text-gray-400">{alert.time}</span>
                      </div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 leading-snug">{alert.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="p-4 border-t border-gray-100 dark:border-gray-700">
            <button className="w-full py-2 text-sm font-medium text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors border border-gray-200 dark:border-gray-600">
              View All Alerts
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
