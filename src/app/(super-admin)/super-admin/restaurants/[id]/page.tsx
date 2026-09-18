import React from 'react';
import Link from 'next/link';
import { 
  ArrowLeft,
  Building2, 
  MapPin, 
  Phone,
  Mail,
  Calendar,
  CheckCircle2,
  Settings,
  Store,
  ActivitySquare
} from 'lucide-react';

export default function RestaurantDetailsPage({ params }: { params: { id: string } }) {
  // Mock data for the specific restaurant
  const restaurant = {
    id: params.id,
    name: 'Burger King',
    status: 'Active',
    owner: 'John Doe',
    email: 'john.doe@burgerking.com',
    phone: '+1 (555) 123-4567',
    address: '123 Main St, New York, NY 10001',
    joined: 'Jan 15, 2023',
    plan: 'Premium Enterprise',
    branches: [
      { id: 'b1', name: 'BK Times Square', location: 'Times Square, NY', posStatus: 'Connected', ordersToday: 342, revenue: '$4,520' },
      { id: 'b2', name: 'BK Brooklyn', location: 'Downtown Brooklyn, NY', posStatus: 'Connected', ordersToday: 215, revenue: '$2,890' },
      { id: 'b3', name: 'BK Queens', location: 'Queens Mall, NY', posStatus: 'Disconnected', ordersToday: 0, revenue: '$0' },
    ],
    activities: [
      { id: 'a1', action: 'Menu updated', user: 'Jane Smith (Manager)', time: '2 hours ago' },
      { id: 'a2', action: 'POS sync failed', user: 'System', time: '5 hours ago', isError: true },
      { id: 'a3', action: 'New branch added', user: 'John Doe (Owner)', time: '2 days ago' },
    ]
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/super-admin/restaurants" className="p-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-500 dark:text-gray-400">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{restaurant.name}</h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {restaurant.status}
            </span>
          </div>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Restaurant ID: #{restaurant.id}</p>
        </div>
        <div className="ml-auto flex gap-3">
          <button className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-2 shadow-sm">
            <Settings className="w-4 h-4" />
            Manage Settings
          </button>
          <button className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-900/20 dark:hover:bg-red-900/40 rounded-lg text-sm font-medium transition-colors">
            Deactivate
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left Column: Details & Overview */}
        <div className="xl:col-span-1 space-y-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Restaurant Info</h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <Building2 className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{restaurant.owner}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Owner</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{restaurant.email}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Email Address</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{restaurant.phone}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Phone Number</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{restaurant.address}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">HQ Address</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{restaurant.joined}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Joined Date</p>
                </div>
              </div>
            </div>
            
            <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-700">
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                <p className="text-sm font-medium text-blue-800 dark:text-blue-300">Subscription Plan</p>
                <p className="text-lg font-bold text-blue-900 dark:text-blue-200 mt-1">{restaurant.plan}</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <ActivitySquare className="w-5 h-5" /> Activity Log
              </h3>
              <button className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">View All</button>
            </div>
            <div className="space-y-4 relative before:absolute before:inset-y-0 before:left-[11px] before:w-px before:bg-gray-200 dark:before:bg-gray-700 ml-2">
              {restaurant.activities.map((activity) => (
                <div key={activity.id} className="relative pl-6">
                  <span className={`absolute left-0 top-1.5 w-2 h-2 rounded-full ring-4 ring-white dark:ring-gray-800 ${activity.isError ? 'bg-red-500' : 'bg-blue-500'}`}></span>
                  <p className={`text-sm font-medium ${activity.isError ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-white'}`}>
                    {activity.action}
                  </p>
                  <div className="flex items-center gap-2 mt-1 text-xs text-gray-500 dark:text-gray-400">
                    <span>{activity.user}</span>
                    <span>•</span>
                    <span>{activity.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Branches */}
        <div className="xl:col-span-2 space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Store className="w-5 h-5" /> Branches ({restaurant.branches.length})
              </h3>
              <button className="text-sm text-blue-600 dark:text-blue-400 font-medium hover:underline">Manage Branches</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse whitespace-nowrap">
                <thead>
                  <tr className="bg-gray-50/50 dark:bg-gray-800/50 text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider">
                    <th className="p-4 font-medium">Branch Name</th>
                    <th className="p-4 font-medium">Location</th>
                    <th className="p-4 font-medium text-center">POS Status</th>
                    <th className="p-4 font-medium text-right">Orders (Today)</th>
                    <th className="p-4 font-medium text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-sm">
                  {restaurant.branches.map((branch) => (
                    <tr key={branch.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/50 transition-colors">
                      <td className="p-4 font-medium text-gray-900 dark:text-white">{branch.name}</td>
                      <td className="p-4 text-gray-500 dark:text-gray-400">{branch.location}</td>
                      <td className="p-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                          branch.posStatus === 'Connected' 
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                            : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                        }`}>
                          {branch.posStatus}
                        </span>
                      </td>
                      <td className="p-4 text-right font-medium text-gray-900 dark:text-white">{branch.ordersToday}</td>
                      <td className="p-4 text-right font-medium text-emerald-600 dark:text-emerald-400">{branch.revenue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
