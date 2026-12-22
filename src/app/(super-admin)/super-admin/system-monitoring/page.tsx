"use client";

import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Search,
  MessageSquareWarning,
  Eye,
  Clock,
  AlertCircle,
  X,
  Trash2,
} from 'lucide-react';
import CustomSelect from '@/components/CustomSelect';

interface AlertItem {
  id: string;
  type: 'info' | 'warning' | 'error';
  msg: string;
  service: string;
  time: string;
}

interface ComplaintItem {
  id: string;
  ticketCode: string;
  restaurantId?: string | null;
  restaurant: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  date: string;
}

export default function SystemMonitoringPage() {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');
  const [complaintSearch, setComplaintSearch] = useState('');
  const [complaintStatus, setComplaintStatus] = useState('all');

  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);

  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintItem | null>(null);
  const [editStatus, setEditStatus] = useState('Pending');
  const [editPriority, setEditPriority] = useState('Medium');
  const [isSavingComplaint, setIsSavingComplaint] = useState(false);

  const loadMonitoringData = useCallback(async () => {
    try {
      const res = await fetch('/api/super-admin/monitoring', { cache: 'no-store' });
      const data = await res.json();
      if (Array.isArray(data.alerts)) setAlerts(data.alerts);
      if (Array.isArray(data.complaints)) setComplaints(data.complaints);
    } catch (err) {
      console.error('Failed to load monitoring data:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/super-admin/monitoring', { cache: 'no-store' });
        const data = await res.json();
        if (!active) return;
        if (Array.isArray(data.alerts)) setAlerts(data.alerts);
        if (Array.isArray(data.complaints)) setComplaints(data.complaints);
      } catch (err) {
        console.error('Failed to load monitoring data:', err);
      } finally {
        if (active) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadMonitoringData();
  };

  const filteredAlerts = alerts.filter((a) => filterType === 'all' || a.type === filterType);

  const filteredComplaints = complaints.filter((complaint) => {
    const q = complaintSearch.toLowerCase();
    const matchesSearch =
      complaint.restaurant.toLowerCase().includes(q) ||
      complaint.subject.toLowerCase().includes(q) ||
      complaint.ticketCode.toLowerCase().includes(q);
    const matchesStatus =
      complaintStatus === 'all' ||
      complaint.status.toLowerCase() === complaintStatus.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const openComplaintModal = (complaint: ComplaintItem) => {
    setSelectedComplaint(complaint);
    setEditStatus(complaint.status);
    setEditPriority(complaint.priority);
  };

  const handleUpdateComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    setIsSavingComplaint(true);
    try {
      const res = await fetch('/api/super-admin/complaints', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedComplaint.id,
          status: editStatus,
          priority: editPriority,
        }),
      });
      const data = await res.json();
      if (res.ok && data.complaint) {
        setComplaints((prev) =>
          prev.map((c) => (c.id === data.complaint.id ? data.complaint : c))
        );
        setSelectedComplaint(null);
        loadMonitoringData();
      }
    } finally {
      setIsSavingComplaint(false);
    }
  };

  const handleDeleteComplaint = async (id: string) => {
    const res = await fetch(`/api/super-admin/complaints?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setComplaints((prev) => prev.filter((c) => c.id !== id));
      setSelectedComplaint(null);
    }
  };

  return (
    <div className="space-y-6 relative z-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white drop-shadow-md">System Monitoring</h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm">Real-time status of platform infrastructure and services.</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white/80 dark:bg-slate-900/60 backdrop-blur-md border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:text-orange-500 dark:hover:text-orange-400 hover:border-orange-500/50 rounded-lg font-medium transition-all shadow-sm dark:shadow-[0_0_15px_rgba(0,0,0,0.3)] hover:shadow-[0_0_20px_rgba(249,115,22,0.2)] disabled:opacity-50 w-full sm:w-auto text-sm cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-orange-500' : ''}`} />
          {isRefreshing ? 'Refreshing...' : 'Refresh Status'}
        </button>
      </div>

      {/* System Alerts */}
      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.2)] relative z-30 transition-colors">
        <div className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-700/50 bg-slate-50 dark:bg-slate-800/20 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 sm:gap-4 rounded-t-2xl relative z-20">
          <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white drop-shadow-sm">System Alerts Log</h3>
          <div className="w-full sm:w-auto">
            <CustomSelect
              value={filterType}
              onChange={(val) => setFilterType(val)}
              options={[
                { value: 'all', label: 'All Alerts' },
                { value: 'error', label: 'Errors Only' },
                { value: 'warning', label: 'Warnings Only' },
                { value: 'info', label: 'Info Only' },
              ]}
              className="w-full sm:w-40"
            />
          </div>
        </div>

        {/* Mobile Alerts Cards */}
        <div className="block md:hidden divide-y divide-slate-200 dark:divide-slate-800/60">
          {isLoading ? (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-sm">Loading alerts...</div>
          ) : filteredAlerts.length > 0 ? (
            filteredAlerts.map((alert) => (
              <div key={alert.id} className="p-4 space-y-2 hover:bg-slate-50 dark:hover:bg-slate-800/20 transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {alert.type === 'error' && <XCircle className="w-4 h-4 text-red-500 dark:text-red-400 flex-shrink-0" />}
                    {alert.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-500 dark:text-amber-400 flex-shrink-0" />}
                    {alert.type === 'info' && <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 flex-shrink-0" />}
                    <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/50 rounded text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      {alert.service}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">{alert.time}</span>
                </div>
                <p className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200">
                  {alert.msg}
                </p>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-sm">
              No alerts found for this filter type.
            </div>
          )}
        </div>

        {/* Desktop Alerts Table */}
        <div className="hidden md:block overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse whitespace-nowrap min-w-[650px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300 text-xs uppercase tracking-wider border-b border-slate-200 dark:border-slate-700/50">
                <th className="p-4 font-semibold w-10">Type</th>
                <th className="p-4 font-semibold">Message</th>
                <th className="p-4 font-semibold">Service</th>
                <th className="p-4 font-semibold text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/50 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-500 dark:text-slate-400">
                    Loading alerts from database...
                  </td>
                </tr>
              ) : filteredAlerts.length > 0 ? (
                filteredAlerts.map((alert) => (
                  <tr key={alert.id} className="hover:bg-orange-500/5 transition-colors group">
                    <td className="p-4 text-center">
                      {alert.type === 'error' && <XCircle className="w-5 h-5 text-red-500 dark:text-red-400 mx-auto drop-shadow-[0_0_8px_rgba(239,68,68,0.8)] group-hover:scale-110 transition-transform" />}
                      {alert.type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-500 dark:text-amber-400 mx-auto drop-shadow-[0_0_8px_rgba(245,158,11,0.8)] group-hover:scale-110 transition-transform" />}
                      {alert.type === 'info' && <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400 mx-auto drop-shadow-[0_0_8px_rgba(16,185,129,0.8)] group-hover:scale-110 transition-transform" />}
                    </td>
                    <td className="p-4">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {alert.msg}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/50 rounded-md text-xs font-medium text-slate-700 dark:text-slate-300 shadow-sm dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)]">
                        {alert.service}
                      </span>
                    </td>
                    <td className="p-4 text-right text-slate-500 dark:text-slate-400 group-hover:text-orange-500 dark:group-hover:text-orange-400/80 transition-colors">{alert.time}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-500 dark:text-slate-400">
                    No alerts found for this filter type.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Restaurant Complaints */}
      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.2)] relative z-20 mt-6 transition-colors">
        <div className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-700/50 bg-slate-50 dark:bg-slate-800/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 rounded-t-2xl relative z-20">
          <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white drop-shadow-sm flex items-center gap-2">
            <MessageSquareWarning className="w-5 h-5 text-orange-500 dark:text-orange-400" />
            Restaurant Admin Complaints
          </h3>
          <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search complaints..."
                value={complaintSearch}
                onChange={(e) => setComplaintSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-sm text-slate-900 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/40 transition-all shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.1)]"
              />
            </div>
            <CustomSelect
              value={complaintStatus}
              onChange={(val) => setComplaintStatus(val)}
              options={[
                { value: 'all', label: 'All Statuses' },
                { value: 'pending', label: 'Pending' },
                { value: 'in progress', label: 'In Progress' },
                { value: 'resolved', label: 'Resolved' },
              ]}
              className="w-full sm:w-40"
            />
          </div>
        </div>

        {/* Mobile Complaints Cards */}
        <div className="block md:hidden divide-y divide-slate-200 dark:divide-slate-800/60">
          {filteredComplaints.length > 0 ? (
            filteredComplaints.map((complaint) => (
              <div
                key={complaint.id}
                onClick={() => openComplaintModal(complaint)}
                className="p-4 space-y-3 hover:bg-slate-50 dark:hover:bg-slate-800/20 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 block">{complaint.ticketCode}</span>
                    <h4 className="font-semibold text-slate-900 dark:text-slate-200 text-sm mt-0.5">{complaint.restaurant}</h4>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                    complaint.status === 'Resolved'
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                      : complaint.status === 'In Progress'
                      ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
                      : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                  }`}>
                    {complaint.status}
                  </span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">{complaint.subject}</p>
                <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-slate-800/40">
                  <div className="flex items-center gap-1.5">
                    {complaint.priority === 'High' && <AlertCircle className="w-3.5 h-3.5 text-red-500 dark:text-red-400" />}
                    {complaint.priority === 'Medium' && <Clock className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />}
                    {complaint.priority === 'Low' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />}
                    <span className={`text-[11px] font-medium ${
                      complaint.priority === 'High' ? 'text-red-600 dark:text-red-400' :
                      complaint.priority === 'Medium' ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                    }`}>
                      {complaint.priority} Priority
                    </span>
                  </div>
                  <span className="text-slate-500 dark:text-slate-400 text-[11px]">{new Date(complaint.date).toLocaleDateString()}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-sm">
              <MessageSquareWarning className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto mb-2" />
              <p>No complaints found in the database.</p>
            </div>
          )}
        </div>

        {/* Desktop Complaints Table */}
        <div className="hidden md:block overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse whitespace-nowrap min-w-[700px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300 text-xs uppercase tracking-wider border-b border-slate-200 dark:border-slate-700/50">
                <th className="p-4 font-semibold">Ticket ID</th>
                <th className="p-4 font-semibold">Restaurant</th>
                <th className="p-4 font-semibold">Subject</th>
                <th className="p-4 font-semibold">Priority</th>
                <th className="p-4 font-semibold">Date</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/50">
              {filteredComplaints.length > 0 ? (
                filteredComplaints.map((complaint) => (
                  <tr
                    key={complaint.id}
                    onClick={() => openComplaintModal(complaint)}
                    className="hover:bg-orange-500/5 transition-all duration-200 group cursor-pointer"
                  >
                    <td className="p-4">
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{complaint.ticketCode}</span>
                    </td>
                    <td className="p-4">
                      <div className="font-medium text-slate-900 dark:text-slate-200">{complaint.restaurant}</div>
                    </td>
                    <td className="p-4">
                      <div className="text-sm text-slate-700 dark:text-slate-300 truncate max-w-[200px] sm:max-w-xs">{complaint.subject}</div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-1.5">
                        {complaint.priority === 'High' && <AlertCircle className="w-3.5 h-3.5 text-red-500 dark:text-red-400" />}
                        {complaint.priority === 'Medium' && <Clock className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />}
                        {complaint.priority === 'Low' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />}
                        <span className={`text-xs font-medium ${
                          complaint.priority === 'High' ? 'text-red-600 dark:text-red-400' :
                          complaint.priority === 'Medium' ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                        }`}>
                          {complaint.priority}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-slate-500 dark:text-slate-400">
                      {new Date(complaint.date).toLocaleDateString()}
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                        complaint.status === 'Resolved'
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]'
                          : complaint.status === 'In Progress'
                          ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 shadow-[0_0_10px_rgba(59,130,246,0.1)]'
                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.1)]'
                      }`}>
                        {complaint.status}
                      </span>
                    </td>
                    <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => openComplaintModal(complaint)}
                        className="p-2 text-slate-500 dark:text-slate-400 hover:text-orange-500 dark:hover:text-orange-400 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/50 dark:hover:bg-orange-500/10 rounded-lg transition-colors border border-transparent hover:border-orange-500/20 shadow-sm cursor-pointer"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500 dark:text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <MessageSquareWarning className="w-8 h-8 text-slate-400 dark:text-slate-500 mb-2" />
                      <p>No complaints found in the database.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View / Update Complaint Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-mono text-orange-500 font-semibold">{selectedComplaint.ticketCode}</span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{selectedComplaint.subject}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{selectedComplaint.restaurant}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComplaint(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedComplaint.description && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-300">
                {selectedComplaint.description}
              </div>
            )}

            <form onSubmit={handleUpdateComplaint} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-600 text-sm text-slate-900 dark:text-slate-200"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Priority</label>
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-600 text-sm text-slate-900 dark:text-slate-200"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => handleDeleteComplaint(selectedComplaint.id)}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10 border border-red-500/20 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedComplaint(null)}
                    className="px-4 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingComplaint}
                    className="px-4 py-2 text-sm font-semibold rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 cursor-pointer disabled:opacity-50"
                  >
                    {isSavingComplaint ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
