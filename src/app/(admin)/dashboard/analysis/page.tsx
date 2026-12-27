'use client';

import { useState } from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import { CartesianGrid, LineChart, ResponsiveContainer, XAxis, YAxis } from 'recharts';

const dateInputFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit',
});
const axisDateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC', month: 'short', day: 'numeric',
});
const emptyOrders: { date: number; orders: number }[] = [];
const dayInMs = 24 * 60 * 60 * 1000;

export default function AnalysisPage() {
  const [range, setRange] = useState(() => {
    const today = Date.now();
    return {
      start: dateInputFormat.format(today - 7 * dayInMs),
      end: dateInputFormat.format(today),
    };
  });
  const [startDate, setStartDate] = useState(range.start);
  const [endDate, setEndDate] = useState(range.end);
  const [error, setError] = useState('');
  const start = Date.parse(range.start);
  const end = Date.parse(range.end);

  return (
    <div className="space-y-6 animate-fadeIn">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Analysis &amp; Reports</h1>

      <form
        className="glass-card rounded-2xl border border-white/20 dark:border-white/10 p-4 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          if (startDate > endDate) {
            setError('Start date must be on or before the end date.');
            return;
          }
          setError('');
          setRange({ start: startDate, end: endDate });
        }}
      >
        <div className="flex flex-col items-end gap-4 sm:flex-row">
          {[
            { id: 'start-date', label: 'Start Date', value: startDate, setValue: setStartDate },
            { id: 'end-date', label: 'End Date', value: endDate, setValue: setEndDate },
          ].map(({ id, label, value, setValue }) => (
            <div key={id} className="w-full flex-1">
              <label htmlFor={id} className="mb-2 block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {label}
              </label>
              <div className="relative">
                <CalendarIcon aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input
                  id={id}
                  type="date"
                  required
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                  className="glass-input w-full rounded-xl border border-white/20 py-2.5 pl-10 pr-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-500/50 dark:border-white/10 dark:text-white"
                />
              </div>
            </div>
          ))}
          <button type="submit" className="w-full rounded-xl bg-gray-900 px-6 py-2.5 font-semibold text-white hover:bg-gray-800 sm:w-auto dark:bg-white dark:text-gray-900">
            Apply Filter
          </button>
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
      </form>

      <section aria-labelledby="orders-volume" className="glass-card rounded-2xl border border-white/20 p-6 shadow-sm dark:border-white/10">
        <h2 id="orders-volume" className="mb-6 text-lg font-bold text-gray-900 dark:text-white">Orders Volume</h2>
        <div className="relative h-96 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={emptyOrders} margin={{ top: 10, right: 24, left: 24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#9CA3AF" opacity={0.35} />
              <XAxis
                dataKey="date"
                type="number"
                domain={[start, end === start ? end + dayInMs : end]}
                ticks={start === end ? [start] : [start, end]}
                tickFormatter={(value: number) => axisDateFormat.format(value)}
                tick={{ fill: '#9CA3AF', fontSize: 12 }}
                tickLine={false}
              />
              <YAxis width={0} domain={[0, 4]} ticks={[0, 1, 2, 3, 4]} tick={false} tickLine={false} axisLine={false} />
            </LineChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <p className="rounded-lg bg-white/90 px-3 py-2 text-sm text-gray-600 dark:bg-gray-900/90 dark:text-gray-300">
              No order data to display.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
