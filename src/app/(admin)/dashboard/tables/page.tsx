'use client';

import { useState } from 'react';
import { mockTables, RestaurantTable } from '@/lib/admin-mock-data';
import TableCard from '@/components/admin/TableCard';
import TableFormModal from '@/components/admin/TableFormModal';
import { Plus, Search } from 'lucide-react';

type StatusFilter = 'all' | 'available' | 'occupied' | 'reserved';

export default function TablesPage() {
  const [tables, setTables] = useState<RestaurantTable[]>(mockTables);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [zoneFilter, setZoneFilter] = useState<string>('All Zones');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<RestaurantTable | null>(null);
  
  // New state for viewing QR code
  const [viewingQR, setViewingQR] = useState<RestaurantTable | null>(null);

  const filteredTables = tables.filter(table => {
    const matchesSearch = table.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || table.status === statusFilter;
    const matchesZone = zoneFilter === 'All Zones' || table.location === zoneFilter;
    return matchesSearch && matchesStatus && matchesZone;
  });

  const handleEdit = (table: RestaurantTable) => {
    setEditingTable(table);
    setIsModalOpen(true);
  };

  const handleAddNew = () => {
    setEditingTable(null);
    setIsModalOpen(true);
  };

  const handleSave = (updatedTable: any) => {
    if (editingTable) {
      setTables(tables.map(t => t.id === editingTable.id ? { ...t, ...updatedTable } : t));
    } else {
      setTables([...tables, { ...updatedTable, id: Date.now().toString(), status: 'available' }]);
    }
    setIsModalOpen(false);
  };

  const handleDownloadQR = (id: string) => {
    alert(`QR Code download simulated for Table ${id}`);
  };

  const handlePrintQR = (id: string) => {
    alert(`QR Code print simulated for Table ${id}`);
  };

  // Restrict to 3 rows of 3 columns = 9 items max per page
  const displayTables = filteredTables.slice(0, 9);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Table Management</h1>
        <button
          onClick={handleAddNew}
          className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl px-5 py-2.5 font-medium flex items-center justify-center gap-2 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add New Table
        </button>
      </div>

      <div className="mt-6 mb-6">
        <div className="relative max-w-md mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by table name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl pl-10 pr-4 py-2.5 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50"
          />
        </div>

        <div className="bg-[#fcfdfd] dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-3 flex flex-col gap-3">
          {/* Top Row: Zones */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 dark:border-gray-800 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              {['All Zones', 'Main Dining', 'Outdoor Patio', 'Cocktail Lounge', 'Private Dining'].map(zone => {
                const count = zone === 'All Zones' 
                  ? tables.length 
                  : tables.filter(t => t.location === zone).length;
                
                const isActive = zoneFilter === zone;
                
                return (
                  <button
                    key={zone}
                    onClick={() => setZoneFilter(zone)}
                    className={`px-3 py-1.5 rounded text-sm font-semibold transition-colors ${
                      isActive 
                        ? 'bg-[#b84a14] text-white' 
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {zone} ({count})
                  </button>
                );
              })}
            </div>
            
            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 font-medium px-2">
              <input type="checkbox" className="rounded border-gray-300 text-orange-500 focus:ring-orange-500" />
              <span>Select All Filtered</span>
              <span className="bg-slate-200/60 dark:bg-slate-800 px-2 py-0.5 rounded text-xs font-bold text-slate-700 dark:text-slate-300 ml-1">
                0 selected
              </span>
            </div>
          </div>

          {/* Bottom Row: Status */}
          <div className="flex flex-wrap items-center gap-4 px-1">
            <span className="text-[11px] font-bold text-slate-400 tracking-wider">STATUS:</span>
            
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1 rounded text-sm font-bold transition-colors ${
                statusFilter === 'all'
                  ? 'bg-blue-100 text-blue-900 dark:bg-blue-900/30 dark:text-blue-300'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              All ({tables.filter(t => zoneFilter === 'All Zones' || t.location === zoneFilter).length})
            </button>

            {(['available', 'occupied', 'reserved'] as const).map(status => {
              const zoneFiltered = tables.filter(t => zoneFilter === 'All Zones' || t.location === zoneFilter);
              const count = zoneFiltered.filter(t => t.status === status).length;
              const isActive = statusFilter === status;
              
              const dotColor = status === 'available' ? 'bg-emerald-600' : status === 'occupied' ? 'bg-orange-700' : 'bg-slate-500';
              
              return (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded text-sm transition-colors ${
                    isActive ? 'font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800' : 'text-slate-600 dark:text-slate-400 font-medium hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${dotColor}`}></span>
                  <span className="capitalize">{status}</span> ({count})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Grid with exactly 3 columns on large screens */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {displayTables.map(table => (
          <TableCard
            key={table.id}
            table={table}
            onEdit={() => handleEdit(table)}
            onDownloadQR={() => handleDownloadQR(table.id)}
            onPrintQR={() => handlePrintQR(table.id)}
            onViewQR={() => setViewingQR(table)}
          />
        ))}
      </div>

      {filteredTables.length === 0 && (
        <div className="mt-12 text-center py-12 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl">
          <p className="text-gray-500 dark:text-gray-400">No tables found matching your criteria.</p>
        </div>
      )}

      {isModalOpen && (
        <TableFormModal
          table={editingTable}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSave}
        />
      )}

      {/* QR Code Viewer Modal */}
      {viewingQR && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setViewingQR(null)}></div>
          <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-sm w-full p-8 text-center animate-in zoom-in-95 duration-200">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{viewingQR.name}</h3>
            <p className="text-sm text-gray-500 mb-6">{viewingQR.qrCodeLabel}</p>
            
            <div className="bg-white p-4 rounded-xl shadow-inner border border-gray-100 inline-block">
              {/* Actual QR image */}
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(viewingQR.name)}`} 
                alt={`QR Code for ${viewingQR.name}`}
                className="w-48 h-48 mx-auto"
              />
            </div>
            
            <div className="mt-8 flex gap-3">
              <button 
                onClick={() => setViewingQR(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              >
                Close
              </button>
              <button 
                onClick={() => {
                  handleDownloadQR(viewingQR.id);
                  setViewingQR(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-orange-500 text-white font-medium hover:bg-orange-600 transition-colors"
              >
                Download
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
