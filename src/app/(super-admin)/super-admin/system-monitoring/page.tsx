import React from 'react';
import { 
  Activity, 
  Server, 
  Wifi, 
  Database,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw
} from 'lucide-react';

export default function SystemMonitoringPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">System Monitoring</h2>
          <p className="text-gray-500 dark:text-gray-400">Real-time status of platform infrastructure and services.</p>
        </div>
        <button className="flex items-center justify-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg font-medium transition-colors shadow-sm">
          <RefreshCw className="w-4 h-4" />
          Refresh Status
        </button>
      </div>

      {/* Core Services Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-emerald-100 dark:border-emerald-900/50 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg text-emerald-600 dark:text-emerald-400">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">API Services</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Core & External APIs</p>
              </div>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="mt-6 flex items-center justify-between text-sm">
            <span className="text-gray-500 dark:text-gray-400">Uptime (30d)</span>
            <span className="font-semibold text-gray-900 dark:text-white">99.99%</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-gray-500 dark:text-gray-400">Latency</span>
            <span className="font-semibold text-gray-900 dark:text-white">42ms</span>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-emerald-100 dark:border-emerald-900/50 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg text-emerald-600 dark:text-emerald-400">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Database</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Primary Cluster</p>
              </div>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="mt-6 flex items-center justify-between text-sm">
            <span className="text-gray-500 dark:text-gray-400">Uptime (30d)</span>
            <span className="font-semibold text-gray-900 dark:text-white">100%</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-gray-500 dark:text-gray-400">Load</span>
            <span className="font-semibold text-gray-900 dark:text-white">24%</span>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-amber-100 dark:border-amber-900/50 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-amber-500"></div>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-50 dark:bg-amber-900/20 rounded-lg text-amber-600 dark:text-amber-400">
                <Wifi className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">WebSocket</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Real-time Updates</p>
              </div>
            </div>
            <AlertTriangle className="w-5 h-5 text-amber-500" />
          </div>
          <div className="mt-6 flex items-center justify-between text-sm">
            <span className="text-gray-500 dark:text-gray-400">Active Conns</span>
            <span className="font-semibold text-amber-600 dark:text-amber-400">12,402 (High)</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-gray-500 dark:text-gray-400">Drop Rate</span>
            <span className="font-semibold text-gray-900 dark:text-white">0.2%</span>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-emerald-100 dark:border-emerald-900/50 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg text-emerald-600 dark:text-emerald-400">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">POS Integrations</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Third-party Sync</p>
              </div>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="mt-6 flex items-center justify-between text-sm">
            <span className="text-gray-500 dark:text-gray-400">Sync Success</span>
            <span className="font-semibold text-gray-900 dark:text-white">99.1%</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-gray-500 dark:text-gray-400">Avg Sync Time</span>
            <span className="font-semibold text-gray-900 dark:text-white">1.2s</span>
          </div>
        </div>
      </div>

      {/* System Alerts */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
        <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">System Alerts Log</h3>
          <div className="flex gap-2">
            <button className="px-3 py-1.5 text-sm font-medium text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              Filter
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse whitespace-nowrap">
            <thead>
              <tr className="bg-gray-50/50 dark:bg-gray-800/50 text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider">
                <th className="p-4 font-medium w-10">Type</th>
                <th className="p-4 font-medium">Message</th>
                <th className="p-4 font-medium">Service</th>
                <th className="p-4 font-medium text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-sm">
              {[
                { type: 'warning', msg: 'High connection count detected on WebSocket pool.', service: 'WebSocket', time: '10 mins ago' },
                { type: 'error', msg: 'Square POS API rate limit exceeded.', service: 'POS Integration', time: '45 mins ago' },
                { type: 'info', msg: 'Automated database backup completed.', service: 'Database', time: '3 hours ago' },
                { type: 'info', msg: 'Deployed version v1.2.4 to production.', service: 'System', time: '1 day ago' },
                { type: 'warning', msg: 'Spike in API latency detected (>500ms).', service: 'API Services', time: '1 day ago' },
                { type: 'error', msg: 'Failed to sync menu for Restaurant ID #4092.', service: 'POS Integration', time: '2 days ago' },
              ].map((alert, i) => (
                <tr key={i} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="p-4 text-center">
                    {alert.type === 'error' && <XCircle className="w-5 h-5 text-red-500 mx-auto" />}
                    {alert.type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-500 mx-auto" />}
                    {alert.type === 'info' && <CheckCircle2 className="w-5 h-5 text-blue-500 mx-auto" />}
                  </td>
                  <td className="p-4">
                    <span className={`font-medium ${
                      alert.type === 'error' ? 'text-red-600 dark:text-red-400' : 
                      alert.type === 'warning' ? 'text-amber-700 dark:text-amber-400' : 
                      'text-gray-900 dark:text-white'
                    }`}>
                      {alert.msg}
                    </span>
                  </td>
                  <td className="p-4 text-gray-500 dark:text-gray-400">
                    <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded-md text-xs font-medium">
                      {alert.service}
                    </span>
                  </td>
                  <td className="p-4 text-right text-gray-500 dark:text-gray-400">{alert.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
