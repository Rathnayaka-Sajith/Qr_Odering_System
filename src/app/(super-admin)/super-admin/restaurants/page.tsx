import React from 'react';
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

export default function RestaurantsPage() {
  const restaurants = [
    { id: '1', name: 'Burger King', location: 'New York, NY', branches: 12, owner: 'John Doe', status: 'Active', added: '2023-01-15' },
    { id: '2', name: 'Pizza Hut', location: 'Chicago, IL', branches: 8, owner: 'Jane Smith', status: 'Active', added: '2023-03-22' },
    { id: '3', name: 'Taco Bell', location: 'Los Angeles, CA', branches: 15, owner: 'Mike Johnson', status: 'Pending POS', added: '2023-06-10' },
    { id: '4', name: 'Subway', location: 'Houston, TX', branches: 22, owner: 'Sarah Williams', status: 'Active', added: '2022-11-05' },
    { id: '5', name: 'KFC', location: 'Miami, FL', branches: 5, owner: 'Robert Brown', status: 'Inactive', added: '2023-08-30' },
    { id: '6', name: 'Domino\'s', location: 'Seattle, WA', branches: 10, owner: 'Emily Davis', status: 'Active', added: '2023-02-14' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Restaurants</h2>
          <p className="text-gray-500 dark:text-gray-400">Manage all registered restaurants and their status.</p>
        </div>
        <button className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors shadow-sm">
          <Plus className="w-4 h-4" />
          Add Restaurant
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input 
            type="text" 
            placeholder="Search restaurants by name or owner..." 
            className="w-full pl-9 pr-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white transition-shadow"
          />
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <select className="px-3 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 flex-1 md:flex-none">
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="pending">Pending POS</option>
          </select>
          <button className="flex items-center gap-2 px-3 py-2 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
            <Filter className="w-4 h-4" />
            <span className="hidden sm:inline">More Filters</span>
          </button>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse whitespace-nowrap">
            <thead>
              <tr className="bg-gray-50/50 dark:bg-gray-800/50 text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider">
                <th className="p-4 font-medium">Restaurant</th>
                <th className="p-4 font-medium">Owner</th>
                <th className="p-4 font-medium">Branches</th>
                <th className="p-4 font-medium">Added On</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-sm">
              {restaurants.map((restaurant) => (
                <tr key={restaurant.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/50 transition-colors group">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-lg">
                        {restaurant.name.charAt(0)}
                      </div>
                      <div>
                        <Link href={`/super-admin/restaurants/${restaurant.id}`} className="font-semibold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                          {restaurant.name}
                        </Link>
                        <p className="text-gray-500 dark:text-gray-400 text-xs">{restaurant.location}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-gray-700 dark:text-gray-300 font-medium">{restaurant.owner}</td>
                  <td className="p-4 text-gray-500 dark:text-gray-400">{restaurant.branches}</td>
                  <td className="p-4 text-gray-500 dark:text-gray-400">{restaurant.added}</td>
                  <td className="p-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                      restaurant.status === 'Active' 
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                        : restaurant.status === 'Inactive'
                        ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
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
                        <button className="px-3 py-1 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/40 rounded-lg transition-colors">
                          Deactivate
                        </button>
                      ) : (
                        <button className="px-3 py-1 text-xs font-medium text-emerald-600 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:hover:bg-emerald-900/40 rounded-lg transition-colors">
                          Activate
                        </button>
                      )}
                      <button className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
          <div>Showing 1 to 6 of 1,248 entries</div>
          <div className="flex gap-1">
            <button className="px-3 py-1 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50">Prev</button>
            <button className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors">1</button>
            <button className="px-3 py-1 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">2</button>
            <button className="px-3 py-1 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">3</button>
            <span className="px-2 py-1">...</span>
            <button className="px-3 py-1 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}
