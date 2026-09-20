'use client';

import { useState, useEffect, useRef } from 'react';
import { Menu, Sun, Moon, Bell, User, Settings, LogOut } from 'lucide-react';
import { useTheme } from 'next-themes';
import Breadcrumb from './Breadcrumb';
import Link from 'next/link';

export default function Header({ onMobileMenuToggle }: { onMobileMenuToggle: () => void }) {
  const { theme, setTheme, systemTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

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
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleDarkMode = () => {
    const currentTheme = theme === 'system' ? systemTheme : theme;
    setTheme(currentTheme === 'dark' ? 'light' : 'dark');
  };

  const isDark = mounted && (theme === 'dark' || (theme === 'system' && systemTheme === 'dark'));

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
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-gray-900" />
          </button>
          
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 glass-dropdown rounded-2xl overflow-hidden animate-slideDown shadow-xl border border-white/20 dark:border-white/10">
              <div className="p-4 border-b border-white/20 dark:border-white/10 flex justify-between items-center">
                <h3 className="font-bold text-gray-900 dark:text-white">Notifications</h3>
                <span className="text-xs text-orange-500 font-medium cursor-pointer hover:underline">Mark all read</span>
              </div>
              <div className="max-h-64 overflow-y-auto">
                <div className="p-4 border-b border-white/10 dark:border-white/5 hover:bg-white/40 dark:hover:bg-white/5 cursor-pointer transition-colors">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">New order received</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Table T-01 placed an order (Order #421)</p>
                  <p className="text-[10px] text-gray-400 mt-2">Just now</p>
                </div>
                <div className="p-4 border-b border-white/10 dark:border-white/5 hover:bg-white/40 dark:hover:bg-white/5 cursor-pointer transition-colors">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">Low stock alert</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Lion Lager is running low (5 left)</p>
                  <p className="text-[10px] text-gray-400 mt-2">15m ago</p>
                </div>
              </div>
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
              Admin
            </span>
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-3 w-56 glass-dropdown rounded-2xl overflow-hidden animate-slideDown shadow-xl border border-white/20 dark:border-white/10">
              <div className="p-4 border-b border-white/20 dark:border-white/10">
                <p className="text-sm font-bold text-gray-900 dark:text-white">Admin User</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">admin@qroder.com</p>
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
                  onClick={() => {
                    // Logic to handle logout
                    window.location.href = '/adminlogin';
                  }}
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
    </header>
  );
}
