'use client';
import { logoutAdmin } from '@/lib/logout-admin';

import { useState, useEffect, useRef } from 'react';
import { Menu, Sun, Moon, Bell, User, Settings, LogOut, MessageSquareWarning, X, CheckCircle2 } from 'lucide-react';
import { useTheme } from 'next-themes';
import Breadcrumb from './Breadcrumb';
import Link from 'next/link';

export default function Header({ onMobileMenuToggle, adminName, adminEmail }: { onMobileMenuToggle: () => void; adminName: string; adminEmail: string }) {
  const { theme, setTheme, systemTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [complaintSubject, setComplaintSubject] = useState('');
  const [complaintPriority, setComplaintPriority] = useState('Medium');
  const [complaintDescription, setComplaintDescription] = useState('');
  const [complaintError, setComplaintError] = useState('');
  const [complaintSuccess, setComplaintSuccess] = useState('');
  const [submittingComplaint, setSubmittingComplaint] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    setComplaintError('');
    setComplaintSuccess('');
    if (!complaintSubject.trim()) {
      setComplaintError('Please enter a subject.');
      return;
    }

    setSubmittingComplaint(true);
    try {
      const res = await fetch('/api/admin/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: complaintSubject.trim(),
          priority: complaintPriority,
          description: complaintDescription.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setComplaintError(data.error || 'Failed to send complaint.');
        return;
      }
      setComplaintSuccess(`Submitted (${data.ticketCode}) to Super Admin.`);
      setComplaintSubject('');
      setComplaintDescription('');
      setComplaintPriority('Medium');
      setTimeout(() => {
        setShowComplaintModal(false);
        setComplaintSuccess('');
      }, 1500);
    } catch {
      setComplaintError('Network error while sending complaint.');
    } finally {
      setSubmittingComplaint(false);
    }
  };

  return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleDarkMode = () => {
    const currentTheme = theme === 'system' ? systemTheme : theme;
    setTheme(currentTheme === 'dark' ? 'light' : 'dark');
  };

  const isDark = mounted && (theme === 'dark' || (theme === 'system' && systemTheme === 'dark'));

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    setComplaintError('');
    setComplaintSuccess('');
    if (!complaintSubject.trim()) {
      setComplaintError('Please enter a subject.');
      return;
    }

    setSubmittingComplaint(true);
    try {
      const res = await fetch('/api/admin/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: complaintSubject.trim(),
          priority: complaintPriority,
          description: complaintDescription.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setComplaintError(data.error || 'Failed to send complaint.');
        return;
      }
      setComplaintSuccess(`Submitted (${data.ticketCode}) to Super Admin.`);
      setComplaintSubject('');
      setComplaintDescription('');
      setComplaintPriority('Medium');
      setTimeout(() => {
        setShowComplaintModal(false);
        setComplaintSuccess('');
      }, 1500);
    } catch {
      setComplaintError('Network error while sending complaint.');
    } finally {
      setSubmittingComplaint(false);
    }
  };

  return (
    <header className="glass-header px-6 py-4 flex items-center justify-between z-40 relative">
      <div className="flex items-center gap-4">
        <button
          onClick={onMobileMenuToggle}
          className="md:hidden p-2 -ml-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-xl hover:bg-white/40 dark:hover:bg-white/10 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="hidden sm:block">
          <Breadcrumb />
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Report Issue / Complaint to Super Admin */}
        <button
          type="button"
          onClick={() => {
            setComplaintError('');
            setComplaintSuccess('');
            setShowComplaintModal(true);
          }}
          title="Send Complaint / Error to Super Admin"
          className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-orange-600 dark:text-orange-400 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/25 rounded-xl transition-colors cursor-pointer"
        >
          <MessageSquareWarning className="w-4 h-4" />
          <span className="hidden sm:inline">Report Issue</span>
        </button>

        {/* Theme Toggle */}
        <button
          onClick={toggleDarkMode}
          className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-xl hover:bg-white/40 dark:hover:bg-white/10 transition-colors"
        >
          {mounted && isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-xl hover:bg-white/40 dark:hover:bg-white/10 transition-colors relative"
          >
            <Bell className="w-5 h-5" />
          </button>
          
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 glass-dropdown rounded-2xl overflow-hidden animate-slideDown shadow-xl border border-white/20 dark:border-white/10">
              <div className="p-4 border-b border-white/20 dark:border-white/10 flex justify-between items-center">
                <h3 className="font-bold text-gray-900 dark:text-white">Notifications</h3>
              </div>
              <p className="p-4 text-sm text-gray-500 dark:text-gray-400">Live notifications are unavailable.</p>
            </div>
          )}
        </div>

        <div className="h-8 w-px bg-white/20 dark:bg-white/10 mx-1" />

        {/* Profile Menu */}
        <div className="relative pl-1" ref={profileRef}>
          <button 
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-3 p-1.5 rounded-xl hover:bg-white/40 dark:hover:bg-white/10 transition-colors"
          >
            <div className="w-9 h-9 rounded-full bg-orange-100 dark:bg-orange-500/20 flex items-center justify-center text-orange-600 dark:text-orange-500">
              <User className="w-5 h-5" />
            </div>
            <span className="hidden sm:block text-sm font-medium text-gray-700 dark:text-gray-200">
              {adminName}
            </span>
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-3 w-56 glass-dropdown rounded-2xl overflow-hidden animate-slideDown shadow-xl border border-white/20 dark:border-white/10">
              <div className="p-4 border-b border-white/20 dark:border-white/10">
                <p className="text-sm font-bold text-gray-900 dark:text-white">{adminName}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{adminEmail}</p>
              </div>
              <div className="p-2 space-y-1">
                <Link 
                  href="/dashboard/profile"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-300 hover:text-orange-500 dark:hover:text-orange-400 hover:bg-white/40 dark:hover:bg-white/5 rounded-xl transition-colors"
                >
                  <User className="w-4 h-4" />
                  View Account Info
                </Link>
                <Link 
                  href="/dashboard/profile"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-300 hover:text-orange-500 dark:hover:text-orange-400 hover:bg-white/40 dark:hover:bg-white/5 rounded-xl transition-colors"
                >
                  <Settings className="w-4 h-4" />
                  Account Settings
                </Link>
              </div>
              <div className="p-2 border-t border-white/20 dark:border-white/10">
                <button 
                  onClick={logoutAdmin}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-500/10 dark:hover:bg-red-500/20 rounded-xl transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showComplaintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquareWarning className="w-5 h-5 text-orange-500" />
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">Report Issue to Super Admin</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowComplaintModal(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {complaintError && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-500">
                {complaintError}
              </div>
            )}
            {complaintSuccess && (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-500 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{complaintSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSubmitComplaint} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">Subject *</label>
                <input
                  type="text"
                  value={complaintSubject}
                  onChange={(e) => setComplaintSubject(e.target.value)}
                  placeholder="e.g. POS Integration Failure"
                  className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-300 dark:border-gray-700 text-sm text-gray-900 dark:text-gray-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">Priority</label>
                <select
                  value={complaintPriority}
                  onChange={(e) => setComplaintPriority(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-300 dark:border-gray-700 text-sm text-gray-900 dark:text-gray-100"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">Error / Details</label>
                <textarea
                  rows={3}
                  value={complaintDescription}
                  onChange={(e) => setComplaintDescription(e.target.value)}
                  placeholder="Describe the issue or error..."
                  className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-300 dark:border-gray-700 text-sm text-gray-900 dark:text-gray-100"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowComplaintModal(false)}
                  className="px-4 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingComplaint}
                  className="px-4 py-2 text-sm font-semibold rounded-lg bg-orange-500 hover:bg-orange-400 text-white cursor-pointer disabled:opacity-50"
                >
                  {submittingComplaint ? 'Sending...' : 'Send to Super Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
}
