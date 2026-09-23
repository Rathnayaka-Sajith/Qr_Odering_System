"use client";

import React, { useState } from 'react';
import { 
  Activity, 
  Server, 
  Wifi, 
  Database,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Search,
  MessageSquareWarning,
  Eye,
  Clock,
  AlertCircle
} from 'lucide-react';

const mockComplaints = [
  {
    id: "CMP-001",
    restaurant: "Burger King",
    subject: "POS Integration Failure",
    date: "2026-09-23T09:30:00Z",
    status: "Pending",
    priority: "High",
  },
  {
    id: "CMP-002",
    restaurant: "Pizza Hut",
    subject: "Menu Sync Issues",
    date: "2026-09-22T14:15:00Z",
    status: "In Progress",
    priority: "Medium",
  },
  {
    id: "CMP-003",
    restaurant: "Taco Bell",
    subject: "Billing Discrepancy",
    date: "2026-09-21T10:05:00Z",
    status: "Resolved",
    priority: "High",
  },
  {
    id: "CMP-004",
    restaurant: "Subway",
    subject: "QR Code Scanning Error",
    date: "2026-09-20T16:45:00Z",
    status: "Pending",
    priority: "Low",
  },
  {
    id: "CMP-005",
    restaurant: "KFC",
    subject: "Order Notification Delay",
    date: "2026-09-19T11:20:00Z",
    status: "Resolved",
    priority: "Medium",
  },
];
import CustomSelect from '@/components/CustomSelect';

export default function SystemMonitoringPage() {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filterType, setFilterType] = useState('all');
  const [complaintSearch, setComplaintSearch] = useState("");
  const [complaintStatus, setComplaintStatus] = useState("all");

  const alerts = [
    { id: 1, type: 'warning', msg: 'High connection count detected on WebSocket pool.', service: 'WebSocket', time: '10 mins ago' },
    { id: 2, type: 'error', msg: 'Square POS API rate limit exceeded.', service: 'POS Integration', time: '45 mins ago' },
    { id: 3, type: 'info', msg: 'Automated database backup completed.', service: 'Database', time: '3 hours ago' },
    { id: 4, type: 'info', msg: 'Deployed version v1.2.4 to production.', service: 'System', time: '1 day ago' },
    { id: 5, type: 'warning', msg: 'Spike in API latency detected (>500ms).', service: 'API Services', time: '1 day ago' },
    { id: 6, type: 'error', msg: 'Failed to sync menu for Restaurant ID #4092.', service: 'POS Integration', time: '2 days ago' },
  ];

  const filteredAlerts = alerts.filter(a => filterType === 'all' || a.type === filterType);

  const filteredComplaints = mockComplaints.filter(complaint => {
    const matchesSearch = complaint.restaurant.toLowerCase().includes(complaintSearch.toLowerCase()) || 
                          complaint.subject.toLowerCase().includes(complaintSearch.toLowerCase()) ||
                          complaint.id.toLowerCase().includes(complaintSearch.toLowerCase());
    const matchesStatus = complaintStatus === "all" || complaint.status.toLowerCase() === complaintStatus.toLowerCase();
    
    return matchesSearch && matchesStatus;
  });

  const handleRefresh = () => {
    setIsRefreshing(true);
    // Simulate network request
    setTimeout(() => {
      setIsRefreshing(false);
    }, 1000);
  };

  return (
    <div className="space-y-6 relative z-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white drop-shadow-md">System Monitoring</h2>
          <p className="text-slate-400">Real-time status of platform infrastructure and services.</p>
        </div>
        <button 
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-slate-900/50 backdrop-blur-md border border-slate-700/50 text-slate-200 hover:text-cyan-400 hover:border-cyan-500/50 rounded-lg font-medium transition-all shadow-[0_0_15px_rgba(0,0,0,0.3)] hover:shadow-[0_0_20px_rgba(34,211,238,0.2)] disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-cyan-500' : ''}`} />
          {isRefreshing ? 'Refreshing...' : 'Refresh Status'}
        </button>
      </div>



      {/* System Alerts */}
      <div className="bg-slate-900/40 backdrop-blur-xl rounded-2xl border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.2)] relative z-10">
        <div className="p-6 border-b border-slate-700/50 bg-slate-800/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 rounded-t-2xl relative z-20">
          <h3 className="text-lg font-semibold text-white drop-shadow-sm">System Alerts Log</h3>
          <div className="flex gap-2">
            <CustomSelect
              value={filterType}
              onChange={(val) => setFilterType(val)}
              options={[
                { value: "all", label: "All Alerts" },
                { value: "error", label: "Errors Only" },
                { value: "warning", label: "Warnings Only" },
                { value: "info", label: "Info Only" },
              ]}
              className="w-40"
            />
          </div>
        </div>
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse whitespace-nowrap">
            <thead>
              <tr className="bg-slate-800/30 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-700/50">
                <th className="p-4 font-medium w-10">Type</th>
                <th className="p-4 font-medium">Message</th>
                <th className="p-4 font-medium">Service</th>
                <th className="p-4 font-medium text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50 text-sm">
              {filteredAlerts.length > 0 ? (
                filteredAlerts.map((alert) => (
                  <tr key={alert.id} className="hover:bg-cyan-500/5 transition-colors group">
                    <td className="p-4 text-center">
                      {alert.type === 'error' && <XCircle className="w-5 h-5 text-red-400 mx-auto drop-shadow-[0_0_8px_rgba(239,68,68,0.8)] group-hover:scale-110 transition-transform" />}
                      {alert.type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-400 mx-auto drop-shadow-[0_0_8px_rgba(245,158,11,0.8)] group-hover:scale-110 transition-transform" />}
                      {alert.type === 'info' && <CheckCircle2 className="w-5 h-5 text-cyan-400 mx-auto drop-shadow-[0_0_8px_rgba(34,211,238,0.8)] group-hover:scale-110 transition-transform" />}
                    </td>
                    <td className="p-4">
                      <span className={`font-medium ${
                        alert.type === 'error' ? 'text-red-200' : 
                        alert.type === 'warning' ? 'text-amber-200' : 
                        'text-slate-200'
                      }`}>
                        {alert.msg}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 bg-slate-800/80 border border-slate-700/50 rounded-md text-xs font-medium text-slate-300 shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)]">
                        {alert.service}
                      </span>
                    </td>
                    <td className="p-4 text-right text-slate-500 group-hover:text-cyan-400/70 transition-colors">{alert.time}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-500">
                    No alerts found for this filter type.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Restaurant Complaints */}
      <div className="bg-slate-900/40 backdrop-blur-xl rounded-2xl border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.2)] relative z-10 mt-6">
        <div className="p-6 border-b border-slate-700/50 bg-slate-800/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 rounded-t-2xl relative z-20">
          <h3 className="text-lg font-semibold text-white drop-shadow-sm flex items-center gap-2">
            <MessageSquareWarning className="w-5 h-5 text-cyan-400" />
            Restaurant Admin Complaints
          </h3>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search complaints..." 
                value={complaintSearch}
                onChange={(e) => setComplaintSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-800/50 border border-slate-700/50 rounded-lg text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all shadow-[inset_0_2px_4px_rgba(0,0,0,0.1)]"
              />
            </div>
            <CustomSelect
              value={complaintStatus}
              onChange={(val) => setComplaintStatus(val)}
              options={[
                { value: "all", label: "All Statuses" },
                { value: "pending", label: "Pending" },
                { value: "in progress", label: "In Progress" },
                { value: "resolved", label: "Resolved" },
              ]}
              className="w-full sm:w-40"
            />
          </div>
        </div>
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse whitespace-nowrap">
            <thead>
              <tr className="bg-slate-800/30 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-700/50">
                <th className="p-4 font-medium">Ticket ID</th>
                <th className="p-4 font-medium">Restaurant</th>
                <th className="p-4 font-medium">Subject</th>
                <th className="p-4 font-medium">Priority</th>
                <th className="p-4 font-medium">Date</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {filteredComplaints.length > 0 ? (
                filteredComplaints.map((complaint) => (
                  <tr key={complaint.id} className="hover:bg-cyan-500/5 transition-all duration-200 group">
                    <td className="p-4">
                      <span className="text-sm font-medium text-slate-300">{complaint.id}</span>
                    </td>
                    <td className="p-4">
                      <div className="font-medium text-slate-200">{complaint.restaurant}</div>
                    </td>
                    <td className="p-4">
                      <div className="text-sm text-slate-300 truncate max-w-[200px] sm:max-w-xs">{complaint.subject}</div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-1.5">
                        {complaint.priority === 'High' && <AlertCircle className="w-3.5 h-3.5 text-red-400" />}
                        {complaint.priority === 'Medium' && <Clock className="w-3.5 h-3.5 text-amber-400" />}
                        {complaint.priority === 'Low' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                        <span className={`text-xs font-medium ${
                          complaint.priority === 'High' ? 'text-red-400' :
                          complaint.priority === 'Medium' ? 'text-amber-400' : 'text-emerald-400'
                        }`}>
                          {complaint.priority}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-slate-400">
                      {new Date(complaint.date).toLocaleDateString()}
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                        complaint.status === 'Resolved' 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]'
                          : complaint.status === 'In Progress'
                          ? 'bg-blue-500/10 text-blue-400 border-blue-500/20 shadow-[0_0_10px_rgba(59,130,246,0.1)]'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.1)]'
                      }`}>
                        {complaint.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button className="p-2 text-slate-400 hover:text-cyan-400 bg-slate-800/50 hover:bg-cyan-500/10 rounded-lg transition-colors border border-transparent hover:border-cyan-500/20 shadow-sm" title="View Details">
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <MessageSquareWarning className="w-8 h-8 text-slate-600 mb-2" />
                      <p>No complaints found matching your filters.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
