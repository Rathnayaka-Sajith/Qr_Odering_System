'use client';

import { useState } from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { Calendar as CalendarIcon, Download, TrendingUp, Activity } from 'lucide-react';

// Mock data generator for orders over a month (deterministic to prevent SSR hydration mismatch)
const generateMockData = (startDate: Date, endDate: Date) => {
  const data = [];
  let currentDate = new Date(startDate);
  
  while (currentDate <= endDate) {
    // Deterministic order count based on date to guarantee SSR and client produce identical output
    const day = currentDate.getDate();
    const month = currentDate.getMonth() + 1;
    const pseudo = Math.sin(day * 17.13 + month * 31.41) * 10000;
    const factor = pseudo - Math.floor(pseudo);
    const orders = Math.floor(factor * 85) + 35;
    
    // Formatting date to 'MMM DD'
    const dateStr = currentDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    
    data.push({
      date: dateStr,
      fullDate: new Date(currentDate),
      orders: orders,
    });
    
    currentDate.setDate(currentDate.getDate() + 1);
  }
  return data;
};

export default function AnalysisPage() {
  // Set default dates to last 7 days
  const today = new Date();
  const lastWeek = new Date();
  lastWeek.setDate(today.getDate() - 7);
  
  const [startDate, setStartDate] = useState(lastWeek.toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(today.toISOString().split('T')[0]);
  
  const [chartData, setChartData] = useState(() => generateMockData(lastWeek, today));
  const [isGenerating, setIsGenerating] = useState(false);

  const handleApplyFilter = () => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (start > end) {
      alert("Start date must be before end date");
      return;
    }
    
    setChartData(generateMockData(start, end));
  };

  const handleDownloadReport = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
      alert(`Report generated for ${startDate} to ${endDate}!`);
    }, 1500);
  };

  const totalOrders = chartData.reduce((sum, item) => sum + item.orders, 0);
  const averageOrders = Math.round(totalOrders / (chartData.length || 1));

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Analysis & Reports</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">View order trends and generate analytical reports</p>
        </div>
        <button
          onClick={handleDownloadReport}
          disabled={isGenerating}
          className="bg-orange-500 hover:bg-orange-600 text-white rounded-2xl px-5 py-2.5 font-medium flex items-center justify-center gap-2 transition-all duration-300 shadow-lg shadow-orange-500/25 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70"
        >
          <Download className="w-5 h-5" />
          {isGenerating ? 'Generating...' : 'Export Report'}
        </button>
      </div>

      {/* Date Filter Bar */}
      <div className="glass-card rounded-2xl border border-white/20 dark:border-white/10 p-4 flex flex-col sm:flex-row items-end sm:items-center gap-4 shadow-sm transition-all duration-300 hover:scale-[1.02]">
        <div className="flex-1 w-full flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Start Date</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <CalendarIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 rounded-xl glass-input border border-white/20 dark:border-white/10 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50 outline-none transition-all duration-300"
              />
            </div>
          </div>
          
          <div className="flex-1">
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">End Date</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <CalendarIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 rounded-xl glass-input border border-white/20 dark:border-white/10 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50 outline-none transition-all duration-300"
              />
            </div>
          </div>
        </div>
        
        <button
          onClick={handleApplyFilter}
          className="w-full sm:w-auto bg-gray-900 hover:bg-gray-800 dark:bg-white dark:hover:bg-gray-100 text-white dark:text-gray-900 rounded-xl px-6 py-2.5 font-semibold transition-all duration-300 shadow-sm hover:scale-[1.02] active:scale-[0.98]"
        >
          Apply Filter
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="glass-card rounded-2xl border border-white/20 dark:border-white/10 p-6 shadow-sm transition-all duration-300 hover:scale-[1.02]">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-orange-500/15 text-orange-600 dark:text-orange-400 rounded-xl border border-orange-500/20">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h3 className="font-medium text-gray-600 dark:text-gray-400">Total Orders in Period</h3>
          </div>
          <p className="text-3xl font-bold text-gray-900 dark:text-white" suppressHydrationWarning>{totalOrders}</p>
        </div>
        
        <div className="glass-card rounded-2xl border border-white/20 dark:border-white/10 p-6 shadow-sm transition-all duration-300 hover:scale-[1.02]">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-orange-500/15 text-orange-600 dark:text-orange-400 rounded-xl border border-orange-500/20">
              <Activity className="w-5 h-5" />
            </div>
            <h3 className="font-medium text-gray-600 dark:text-gray-400">Average Orders / Day</h3>
          </div>
          <p className="text-3xl font-bold text-gray-900 dark:text-white" suppressHydrationWarning>{averageOrders}</p>
        </div>
      </div>

      {/* Chart */}
      <div className="glass-card rounded-2xl border border-white/20 dark:border-white/10 p-6 shadow-sm transition-all duration-300 hover:scale-[1.02]">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Orders Volume</h3>
        <div className="h-96 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" opacity={0.15} />
              <XAxis 
                dataKey="date" 
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#9CA3AF', fontSize: 12 }}
                dy={10}
              />
              <YAxis 
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#9CA3AF', fontSize: 12 }}
              />
              <Tooltip 
                cursor={{ stroke: 'rgba(249, 115, 22, 0.4)', strokeWidth: 1, strokeDasharray: '5 5' }}
                contentStyle={{ 
                  borderRadius: '16px', 
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  background: 'rgba(17, 24, 39, 0.85)',
                  backdropFilter: 'blur(16px)',
                  color: '#fff',
                  boxShadow: '0 12px 40px rgba(0, 0, 0, 0.25)' 
                }}
              />
              <Line 
                type="monotone"
                dataKey="orders" 
                stroke="#f97316" 
                strokeWidth={3}
                dot={{ r: 4, fill: '#fff', stroke: '#f97316', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: '#f97316', stroke: '#fff', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
