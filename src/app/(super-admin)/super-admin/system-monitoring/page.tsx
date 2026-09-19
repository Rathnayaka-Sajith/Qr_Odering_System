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
  Search
} from 'lucide-react';
import CustomSelect from '@/components/CustomSelect';

export default function SystemMonitoringPage() {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filterType, setFilterType] = useState('all');

  const alerts = [
    { id: 1, type: 'warning', msg: 'High connection count detected on WebSocket pool.', service: 'WebSocket', time: '10 mins ago' },
    { id: 2, type: 'error', msg: 'Square POS API rate limit exceeded.', service: 'POS Integration', time: '45 mins ago' },
    { id: 3, type: 'info', msg: 'Automated database backup completed.', service: 'Database', time: '3 hours ago' },
    { id: 4, type: 'info', msg: 'Deployed version v1.2.4 to production.', service: 'System', time: '1 day ago' },
    { id: 5, type: 'warning', msg: 'Spike in API latency detected (>500ms).', service: 'API Services', time: '1 day ago' },
    { id: 6, type: 'error', msg: 'Failed to sync menu for Restaurant ID #4092.', service: 'POS Integration', time: '2 days ago' },
  ];

  const filteredAlerts = alerts.filter(a => filterType === 'all' || a.type === filterType);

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

      {/* Core Services Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-slate-900/40 backdrop-blur-xl p-6 rounded-2xl border border-emerald-500/30 shadow-[0_8px_32px_rgba(16,185,129,0.1)] relative overflow-hidden group hover:border-emerald-500/60 transition-all hover:-translate-y-1">
          <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.8)]"></div>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                <Server className="w-5 h-5 drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
              </div>
              <div>
                <h3 className="font-semibold text-white drop-shadow-sm">API Services</h3>
                <p className="text-xs text-slate-400 mt-0.5">Core & External APIs</p>
              </div>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
          </div>
          <div className="mt-6 flex items-center justify-between text-sm">
            <span className="text-slate-400">Uptime (30d)</span>
            <span className="font-semibold text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]">99.99%</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-slate-400">Latency</span>
            <span className="font-semibold text-white">42ms</span>
          </div>
        </div>

        <div className="bg-slate-900/40 backdrop-blur-xl p-6 rounded-2xl border border-emerald-500/30 shadow-[0_8px_32px_rgba(16,185,129,0.1)] relative overflow-hidden group hover:border-emerald-500/60 transition-all hover:-translate-y-1">
          <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.8)]"></div>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                <Database className="w-5 h-5 drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
              </div>
              <div>
                <h3 className="font-semibold text-white drop-shadow-sm">Database</h3>
                <p className="text-xs text-slate-400 mt-0.5">Primary Cluster</p>
              </div>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
          </div>
          <div className="mt-6 flex items-center justify-between text-sm">
            <span className="text-slate-400">Uptime (30d)</span>
            <span className="font-semibold text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]">100%</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-slate-400">Load</span>
            <span className="font-semibold text-white">24%</span>
          </div>
        </div>

        <div className="bg-slate-900/40 backdrop-blur-xl p-6 rounded-2xl border border-amber-500/30 shadow-[0_8px_32px_rgba(245,158,11,0.1)] relative overflow-hidden group hover:border-amber-500/60 transition-all hover:-translate-y-1">
          <div className="absolute top-0 left-0 w-1 h-full bg-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.8)]"></div>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
                <Wifi className="w-5 h-5 drop-shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
              </div>
              <div>
                <h3 className="font-semibold text-white drop-shadow-sm">WebSocket</h3>
                <p className="text-xs text-slate-400 mt-0.5">Real-time Updates</p>
              </div>
            </div>
            <AlertTriangle className="w-5 h-5 text-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
          </div>
          <div className="mt-6 flex items-center justify-between text-sm">
            <span className="text-slate-400">Active Conns</span>
            <span className="font-semibold text-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.5)]">12,402 (High)</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-slate-400">Drop Rate</span>
            <span className="font-semibold text-white">0.2%</span>
          </div>
        </div>

        <div className="bg-slate-900/40 backdrop-blur-xl p-6 rounded-2xl border border-emerald-500/30 shadow-[0_8px_32px_rgba(16,185,129,0.1)] relative overflow-hidden group hover:border-emerald-500/60 transition-all hover:-translate-y-1">
          <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.8)]"></div>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                <Activity className="w-5 h-5 drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
              </div>
              <div>
                <h3 className="font-semibold text-white drop-shadow-sm">POS Integrations</h3>
                <p className="text-xs text-slate-400 mt-0.5">Third-party Sync</p>
              </div>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
          </div>
          <div className="mt-6 flex items-center justify-between text-sm">
            <span className="text-slate-400">Sync Success</span>
            <span className="font-semibold text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]">99.1%</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-slate-400">Avg Sync Time</span>
            <span className="font-semibold text-white">1.2s</span>
          </div>
        </div>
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
    </div>
  );
}
