'use client';

import { AdminSkeleton } from '@/components/admin/AdminSkeleton';

import { useState, useEffect } from 'react';
import type { RestaurantTable } from '@/lib/admin-data';
import { fetchAdminTables, saveAdminTable } from '@/lib/admin-client';
import { downloadTableQr, tableQrImageUrl } from '@/lib/table-qr';
import TableCard from '@/components/admin/TableCard';
import TableFormModal from '@/components/admin/TableFormModal';
import { useNav } from '@/context/NavContext';
import { Plus, Search, Filter, ChevronDown, ChevronUp } from 'lucide-react';

const TABLES_PER_PAGE = 9;

type StatusFilter = 'all' | 'available' | 'occupied' | 'reserved';

export default function TablesPage() {
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [zoneFilter, setZoneFilter] = useState<string>('All Zones');
  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<RestaurantTable | null>(null);
  const { collapseNav, restoreNav } = useNav();

  useEffect(() => {
    let active = true;
    fetchAdminTables()
      .then((loadedTables) => {
        if (active) {
          setLoadState('ready');
          setTables(loadedTables);
        }
      })
      .catch(() => { if (active) setLoadState('error'); });
    return () => {
      active = false;
    };
  }, []);
  
  // New state for viewing QR code
  const [viewingQR, setViewingQR] = useState<RestaurantTable | null>(null);
  const [downloadingQR, setDownloadingQR] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const isAnyModalOpen = isModalOpen || Boolean(viewingQR);

  useEffect(() => {
    if (isAnyModalOpen) {
      collapseNav();
      return () => {
        restoreNav();
      };
    }
  }, [isAnyModalOpen, collapseNav, restoreNav]);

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

  const handleSave = async (updatedTable: Partial<RestaurantTable>): Promise<boolean> => {
    setSaveError('');
    try {
      const saved = await saveAdminTable(editingTable?.id, updatedTable);
      setTables((prev) =>
        editingTable ? prev.map((t) => (t.id === editingTable.id ? saved : t)) : [...prev, saved]
      );
      setIsModalOpen(false);
      return true;
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save table.');
      return false;
    }
  };

  const handleDownloadQR = async (table: RestaurantTable) => {
    if (downloadingQR) return;
    setDownloadError('');
    setDownloadingQR(true);
    try {
      await downloadTableQr(table.qrCodeUrl, table.name);
    } catch {
      setDownloadError(`Could not download the QR image for ${table.name}. Try again or right-click its preview and choose “Save image as…”.`);
    } finally {
      setDownloadingQR(false);
    }
  };

  const handlePrintQR = () => {
    window.print();
  };

  const totalPages = Math.max(1, Math.ceil(filteredTables.length / TABLES_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const displayTables = filteredTables.slice(
    (safePage - 1) * TABLES_PER_PAGE,
    safePage * TABLES_PER_PAGE
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Table Management</h1>
        </div>
        <button
          onClick={handleAddNew}
          disabled={loadState !== 'ready'}
          className="bg-orange-500 hover:bg-orange-600 text-white rounded-2xl px-5 py-2.5 font-medium flex items-center justify-center gap-2 transition-all duration-300 shadow-lg shadow-orange-500/25 hover:scale-[1.02] active:scale-[0.98]"
        >
          <Plus className="w-5 h-5" />
          Add New Table
        </button>
      </div>

      {saveError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{saveError}</p>}
      {!viewingQR && downloadError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{downloadError}</p>}
      {loadState === 'loading' && <AdminSkeleton view="tables" />}
      {loadState === 'error' && <p role="alert">Could not load tables. Refresh to try again.</p>}
      {loadState === 'ready' && (
        <>
          <div className="mt-6 mb-6">
            <div className="flex flex-col sm:flex-row gap-3 mb-4 max-w-2xl">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by table name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full glass-input border border-white/20 dark:border-white/10 rounded-2xl pl-10 pr-4 py-2.5 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all duration-300"
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl font-medium transition-all duration-300 border ${
                  showFilters
                    ? 'bg-orange-500 text-white border-orange-500 shadow-lg shadow-orange-500/25 hover:bg-orange-600'
                    : 'glass-card border-white/20 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:bg-white/40 dark:hover:bg-white/10'
                }`}
              >
                <Filter className="w-5 h-5" />
                <span>Filters</span>
                {showFilters ? <ChevronUp className="w-4 h-4 ml-1 opacity-70" /> : <ChevronDown className="w-4 h-4 ml-1 opacity-70" />}
              </button>
            </div>

            <div className={`transition-all duration-300 overflow-hidden ${
              showFilters ? 'opacity-100 max-h-[500px]' : 'opacity-0 max-h-0'
            }`}>
              <div className="glass-card rounded-2xl border border-white/20 dark:border-white/10 p-4 flex flex-col gap-3 transition-all duration-300">
              {/* Top Row: Zones */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/20 dark:border-white/10 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  {['All Zones', ...new Set(tables.map(table => table.location).filter(location => location !== 'All Zones'))].map(zone => {
                    const count = zone === 'All Zones'
                      ? tables.length
                      : tables.filter(t => t.location === zone).length;

                    const isActive = zoneFilter === zone;

                    return (
                      <button
                        key={zone}
                        onClick={() => setZoneFilter(zone)}
                        className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                          isActive
                            ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25 hover:scale-[1.02]'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-white/40 dark:hover:bg-white/10 hover:text-gray-900 dark:hover:text-white'
                        }`}
                      >
                        {zone} ({count})
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 font-medium px-2">
                  <input type="checkbox" className="rounded border-white/20 dark:border-white/10 text-orange-500 focus:ring-orange-500" />
                  <span>Select All Filtered</span>
                  <span className="bg-white/40 dark:bg-white/10 backdrop-blur-sm border border-white/20 dark:border-white/10 px-2 py-0.5 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-300 ml-1">
                    0 selected
                  </span>
                </div>
              </div>

              {/* Bottom Row: Status */}
              <div className="flex flex-wrap items-center gap-4 px-1">
                <span className="text-[11px] font-bold text-slate-400 tracking-wider">STATUS:</span>

                <button
                  onClick={() => setStatusFilter('all')}
                  className={`px-3 py-1.5 rounded-xl text-sm font-bold transition-all duration-200 ${
                    statusFilter === 'all'
                      ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/30'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-white/40 dark:hover:bg-white/10 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  All ({tables.filter(t => zoneFilter === 'All Zones' || t.location === zoneFilter).length})
                </button>

                {(['available', 'occupied', 'reserved'] as const).map(status => {
                  const zoneFiltered = tables.filter(t => zoneFilter === 'All Zones' || t.location === zoneFilter);
                  const count = zoneFiltered.filter(t => t.status === status).length;
                  const isActive = statusFilter === status;

                  const dotColor = status === 'available' ? 'bg-emerald-500' : status === 'occupied' ? 'bg-orange-500' : 'bg-slate-400';

                  return (
                    <button
                      key={status}
                      onClick={() => setStatusFilter(status)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm transition-all duration-200 ${
                        isActive
                          ? 'font-bold text-slate-900 dark:text-white bg-white/60 dark:bg-white/10 shadow-sm border border-white/20 dark:border-white/10'
                          : 'text-slate-600 dark:text-slate-400 font-medium hover:bg-white/40 dark:hover:bg-white/10 hover:text-gray-900 dark:hover:text-white'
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
          </div>

          {/* Grid with exactly 3 columns on large screens */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {displayTables.map(table => (
              <TableCard
                key={table.id}
                table={table}
                onEdit={() => handleEdit(table)}
                onDownloadQR={handleDownloadQR}
                downloadingQR={downloadingQR}
                onPrintQR={handlePrintQR}
                onViewQR={() => {
                  setDownloadError('');
                  setViewingQR(table);
                }}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between gap-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Page {safePage} of {totalPages} ({filteredTables.length} tables)
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="glass-card rounded-xl px-4 py-2 text-sm font-medium text-gray-700 disabled:opacity-50 dark:text-gray-300"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="glass-card rounded-xl px-4 py-2 text-sm font-medium text-gray-700 disabled:opacity-50 dark:text-gray-300"
                >
                  Next
                </button>
              </div>
            </div>
          )}

          {filteredTables.length === 0 && (
            <div className="mt-12 text-center py-12 glass-card rounded-2xl border border-white/20 dark:border-white/10">
              <p className="text-gray-500 dark:text-gray-400">{tables.length === 0 ? 'No tables yet.' : 'No tables match your filters.'}</p>
            </div>
          )}
        </>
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
          <div className="absolute inset-0 bg-white/80 dark:bg-black/90 backdrop-blur-3xl" onClick={() => setViewingQR(null)}></div>
          <div className="relative glass-modal rounded-3xl shadow-2xl max-w-sm w-full p-8 text-center animate-scaleIn border border-white/20 dark:border-white/10">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{viewingQR.name}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{viewingQR.qrCodeLabel}</p>
            
            <div className="bg-white p-4 rounded-2xl shadow-inner border border-white/20 inline-block">
              {/* Actual QR image */}
              <img 
                src={tableQrImageUrl(viewingQR.qrCodeUrl, 250)}
                alt={`QR Code for ${viewingQR.name}`}
                className="w-48 h-48 mx-auto"
              />
            </div>
            
            {downloadError && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{downloadError}</p>}
            <div className="mt-8 flex gap-3">
              <button 
                onClick={() => setViewingQR(null)}
                className="flex-1 py-2.5 rounded-2xl border border-white/20 dark:border-white/10 text-gray-700 dark:text-gray-300 font-medium hover:bg-white/40 dark:hover:bg-white/10 transition-all duration-200"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => void handleDownloadQR(viewingQR)}
                disabled={downloadingQR}
                aria-busy={downloadingQR}
                className="flex-1 py-2.5 rounded-2xl bg-orange-500 text-white font-medium hover:bg-orange-600 transition-all duration-200 shadow-lg shadow-orange-500/25 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
              >
                {downloadingQR ? 'Downloading…' : 'Download PNG'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
