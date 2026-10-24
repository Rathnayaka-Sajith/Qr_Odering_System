"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { 
  UtensilsCrossed, 
  PlusCircle,
  Settings, 
  Bell, 
  LogOut, 
  User,
  KeyRound,
  ChevronDown,
  Eye,
  EyeOff,
  Lock,
  X,
  Check,
  Menu,
  Sun,
  Moon,
  Activity
} from 'lucide-react';

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [activeTheme, setActiveTheme] = React.useState<'dark' | 'light'>('dark');

  React.useEffect(() => {
    setMounted(true);
    const isDomDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    const effective = (resolvedTheme === 'dark' || theme === 'dark' || isDomDark) ? 'dark' : 'light';
    setActiveTheme(effective);
  }, [resolvedTheme, theme]);

  const toggleTheme = () => {
    const isCurrentlyDark = activeTheme === 'dark' || (typeof document !== 'undefined' && document.documentElement.classList.contains('dark'));
    const nextTheme = isCurrentlyDark ? 'light' : 'dark';
    
    // 1. Instant local state update for icon & UI reactivity
    setActiveTheme(nextTheme);

    // 2. Synchronous DOM class update
    if (typeof document !== 'undefined') {
      if (nextTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }

    // 3. Persist in next-themes & localStorage
    setTheme(nextTheme);
    try {
      localStorage.setItem('theme', nextTheme);
    } catch {}
  };

  const isDark = mounted ? activeTheme === 'dark' : true;

  const [isNotificationsOpen, setIsNotificationsOpen] = React.useState(false);
  const [notifications, setNotifications] = React.useState([
    { id: 1, title: 'New Restaurant Registered', time: '5m ago', unread: true },
    { id: 2, title: 'System Update Available', time: '1h ago', unread: true },
    { id: 3, title: 'Server Load Alert', time: '2h ago', unread: false },
  ]);
  const notificationsRef = React.useRef<HTMLDivElement>(null);
  const timeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setIsNotificationsOpen(false);
    }, 400);
  };

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === '/super-admin/login';
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);
  const [adminName, setAdminName] = React.useState('Super Admin');
  const [adminEmail, setAdminEmail] = React.useState('admin@qmenu.com');

  // Mobile menu drawer state
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  // Profile menu and Change Password modal state
  const [isProfileMenuOpen, setIsProfileMenuOpen] = React.useState(false);
  const profileMenuRef = React.useRef<HTMLDivElement>(null);

  const [isPasswordModalOpen, setIsPasswordModalOpen] = React.useState(false);
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [showNewPassword, setShowNewPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);
  const [passwordError, setPasswordError] = React.useState('');
  const [passwordSuccess, setPasswordSuccess] = React.useState('');
  const [isSavingPassword, setIsSavingPassword] = React.useState(false);

  React.useEffect(() => {
    setIsMobileMenuOpen(false);
    if (typeof window !== 'undefined') {
      const name = localStorage.getItem('super_admin_name') || sessionStorage.getItem('super_admin_name');
      const email = localStorage.getItem('super_admin_email') || sessionStorage.getItem('super_admin_email');
      if (name) setAdminName(name);
      if (email) setAdminEmail(email);
    }
  }, [pathname]);

  const handleOpenPasswordModal = () => {
    setIsProfileMenuOpen(false);
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
    setPasswordSuccess('');
    setIsPasswordModalOpen(true);
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (!newPassword.trim()) {
      setPasswordError('Please enter a new password.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    setIsSavingPassword(true);

    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('super_admin_password', newPassword);
        sessionStorage.setItem('super_admin_password', newPassword);
      }

      setPasswordSuccess(`Password updated successfully for ${adminEmail}!`);
      setTimeout(() => {
        setIsSavingPassword(false);
        setIsPasswordModalOpen(false);
        setNewPassword('');
        setConfirmPassword('');
      }, 1200);
    } catch (err) {
      setPasswordError('Failed to update password. Please try again.');
      setIsSavingPassword(false);
    }
  };

  React.useEffect(() => {
    if (!isLoginPage) {
      const auth = sessionStorage.getItem("super_admin_auth");
      if (!auth) {
        router.push('/super-admin/login');
      } else {
        setIsAuthenticated(true);
      }
    } else {
      setIsAuthenticated(true); // Always render login page
    }
  }, [isLoginPage, router]);

  if (!isAuthenticated) {
    return null; // Return nothing while checking auth to prevent flash
  }

  if (isLoginPage) {
    return <>{children}</>;
  }

  const navLinks = [
    { href: '/super-admin/restaurants', label: 'Restaurants', icon: UtensilsCrossed },
    { href: '/super-admin/system-monitoring', label: 'System Monitoring', icon: Activity },
    { href: '/super-admin/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="flex h-screen h-[100dvh] bg-slate-100 dark:bg-[#020617] bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(249,115,22,0.08),rgba(255,255,255,0))] dark:bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.3),rgba(255,255,255,0))] font-sans text-slate-800 dark:text-slate-100 overflow-hidden transition-colors duration-300">
      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm lg:hidden transition-opacity animate-fadeIn"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Drawer */}
      <aside 
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 max-w-[85vw] bg-white/95 dark:bg-slate-950/95 backdrop-blur-2xl border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-300 ease-in-out lg:hidden ${
          isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="p-4 sm:p-6 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/60">
          <Link 
            href="/super-admin/restaurants" 
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center gap-2"
          >
            <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(249,115,22,0.5)]">
              <span className="text-white dark:text-slate-950 font-black text-lg">Q</span>
            </div>
            <span className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">Q-Menu Admin</span>
          </Link>
          <button 
            type="button"
            onClick={() => setIsMobileMenuOpen(false)}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 sm:px-4 space-y-2 mt-4 sm:mt-6 overflow-y-auto custom-scrollbar">
          {navLinks.map((link) => {
            const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);
            const Icon = link.icon;
            
            return (
              <Link 
                key={link.href}
                href={link.href} 
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all duration-200 group ${
                  isActive 
                    ? 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 shadow-sm dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.05),0_0_15px_rgba(249,115,22,0.1)]' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className={`w-5 h-5 transition-all duration-200 ${
                  isActive 
                    ? 'text-orange-500 dark:text-orange-400 drop-shadow-[0_0_8px_rgba(249,115,22,0.8)]' 
                    : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300'
                }`} />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800/60">
          <button 
            onClick={() => {
              sessionStorage.removeItem("super_admin_auth");
              router.push('/super-admin/login');
            }}
            className="flex items-center gap-3 px-3 py-3 w-full rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700/50"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-white/80 dark:bg-slate-950/40 backdrop-blur-xl border-r border-slate-200/80 dark:border-slate-800/50 flex-col z-20 flex-shrink-0 transition-colors duration-300">
        <div className="p-6">
          <Link href="/super-admin/restaurants" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(249,115,22,0.5)]">
              <span className="text-white dark:text-slate-950 font-black text-lg">Q</span>
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Q-Menu Admin</span>
          </Link>
        </div>
        
        <nav className="flex-1 px-4 space-y-2 mt-6">
          {navLinks.map((link) => {
            const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);
            const Icon = link.icon;
            
            return (
              <Link 
                key={link.href}
                href={link.href} 
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group ${
                  isActive 
                    ? 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 shadow-sm dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.05),0_0_15px_rgba(249,115,22,0.1)]' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className={`w-5 h-5 transition-all duration-200 ${
                  isActive 
                    ? 'text-orange-500 dark:text-orange-400 drop-shadow-[0_0_8px_rgba(249,115,22,0.8)]' 
                    : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300'
                }`} />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200/80 dark:border-slate-800/50">
          <button 
            onClick={() => {
              sessionStorage.removeItem("super_admin_auth");
              router.push('/super-admin/login');
            }}
            className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700/50"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative z-10">
        {/* Header */}
        <header className="bg-white/80 dark:bg-slate-950/40 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/50 px-3 sm:px-6 py-2.5 sm:py-4 flex items-center justify-between sticky top-0 z-30 transition-colors duration-300">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {/* Hamburger Button for Mobile */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/60 transition-colors flex-shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-xl lg:text-2xl font-bold text-slate-900 dark:text-white drop-shadow-sm truncate">
              Super Admin
            </h1>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-3 flex-shrink-0">
            {/* Night / Light Mode Switch Button */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 text-slate-500 hover:text-orange-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-orange-400 relative transition-colors duration-200 group rounded-lg dark:hover:bg-slate-800/50 cursor-pointer"
              aria-label={isDark ? "Switch to Light Mode" : "Switch to Night Mode"}
              title={isDark ? "Switch to Light Mode" : "Switch to Night Mode"}
            >
              {isDark ? (
                <Sun className="w-5 h-5 text-amber-400 group-hover:rotate-45 transition-transform duration-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]" />
              ) : (
                <Moon className="w-5 h-5 text-indigo-500 group-hover:-rotate-12 transition-transform duration-300 drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]" />
              )}
            </button>

            <div 
              className="relative" 
              ref={notificationsRef}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
            >
              <button 
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="p-2 text-slate-500 hover:text-orange-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-orange-400 relative transition-colors duration-200 group rounded-lg dark:hover:bg-slate-800/50"
                aria-label="Notifications"
              >
                {notifications.some(n => n.unread) && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-orange-500 rounded-full border border-slate-900 shadow-[0_0_8px_rgba(249,115,22,0.8)]"></span>
                )}
                <Bell className="w-5 h-5 group-hover:drop-shadow-[0_0_8px_rgba(249,115,22,0.5)]" />
              </button>

              {isNotificationsOpen && (
                <div className="absolute right-0 mt-2 w-[calc(100vw-1.5rem)] sm:w-80 max-w-sm bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl rounded-xl shadow-xl dark:shadow-[0_8px_32px_rgba(0,0,0,0.5)] border border-slate-200 dark:border-slate-700/80 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                  <div className="p-3.5 sm:p-4 border-b border-slate-200 dark:border-slate-700/50 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
                    <h3 className="font-semibold text-slate-900 dark:text-white text-sm sm:text-base">Notifications</h3>
                    <button 
                      onClick={() => {
                        const updated = notifications.map(n => ({ ...n, unread: false }));
                        setNotifications(updated);
                      }}
                      className="text-xs text-orange-500 dark:text-orange-400 hover:text-orange-600 dark:hover:text-orange-300 font-medium transition-colors"
                    >
                      Mark all as read
                    </button>
                  </div>
                  <div className="max-h-80 sm:max-h-96 overflow-y-auto custom-scrollbar">
                    {notifications.length > 0 ? notifications.map(notification => (
                      <div 
                        key={notification.id} 
                        onClick={() => {
                          const updated = notifications.map(n => n.id === notification.id ? { ...n, unread: false } : n);
                          setNotifications(updated);
                        }}
                        className={`p-3.5 sm:p-4 border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-100/70 dark:hover:bg-slate-800/80 transition-colors cursor-pointer ${notification.unread ? 'bg-orange-500/5' : ''}`}
                      >
                        <div className="flex justify-between items-start mb-1 gap-2">
                          <p className={`text-xs sm:text-sm ${notification.unread ? 'font-semibold text-orange-600 dark:text-orange-200' : 'font-medium text-slate-700 dark:text-slate-300'}`}>
                            {notification.title}
                          </p>
                          {notification.unread && <span className="w-2 h-2 mt-1.5 bg-orange-500 rounded-full flex-shrink-0 shadow-[0_0_8px_rgba(249,115,22,0.8)]"></span>}
                        </div>
                        <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">{notification.time}</p>
                      </div>
                    )) : (
                      <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-sm">
                        No new notifications
                      </div>
                    )}
                  </div>
                  <div className="p-3 text-center border-t border-slate-200 dark:border-slate-700/50 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-700/80 transition-colors">
                    <Link href="/super-admin/system-monitoring" onClick={() => setIsNotificationsOpen(false)} className="text-xs sm:text-sm font-medium text-orange-500 dark:text-orange-400 hover:text-orange-600 dark:hover:text-orange-300 block w-full">
                      View all notifications
                    </Link>
                  </div>
                </div>
              )}
            </div>
            <div className="h-6 sm:h-8 w-px bg-slate-200 dark:bg-slate-700/50"></div>
            
            {/* Interactive Admin Profile Dropdown */}
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className="flex items-center gap-2 sm:gap-3 p-1 sm:p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-all border border-transparent hover:border-slate-200 dark:hover:border-slate-700/50 text-left group"
                aria-label="Admin Profile Menu"
              >
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/50 flex items-center justify-center overflow-hidden group-hover:border-orange-500/50 transition-colors flex-shrink-0">
                  <User className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600 dark:text-slate-400 group-hover:text-orange-500 dark:group-hover:text-orange-400 transition-colors" />
                </div>
                <div className="hidden md:block text-sm max-w-[150px]">
                  <p className="font-medium text-slate-800 dark:text-slate-200 group-hover:text-slate-950 dark:group-hover:text-white transition-colors truncate">
                    {adminName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {adminEmail}
                  </p>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200 transition-transform duration-200 ${isProfileMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Profile Menu Dropdown */}
              {isProfileMenuOpen && (
                <div className="absolute right-0 mt-2 w-[calc(100vw-1.5rem)] sm:w-72 max-w-sm bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl rounded-xl shadow-xl dark:shadow-[0_8px_32px_rgba(0,0,0,0.5)] border border-slate-200 dark:border-slate-700/80 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                  <div className="p-3.5 sm:p-4 border-b border-slate-200 dark:border-slate-700/50 bg-slate-50 dark:bg-slate-800/40">
                    <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Signed in as Super Admin</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5 truncate">{adminName}</p>
                    <p className="text-xs text-orange-500 dark:text-orange-400 truncate mt-0.5 font-medium">{adminEmail}</p>
                  </div>

                  <div className="p-2 space-y-1">
                    <button
                      type="button"
                      onClick={handleOpenPasswordModal}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors group text-left"
                    >
                      <KeyRound className="w-4 h-4 text-orange-500 dark:text-orange-400 group-hover:scale-110 transition-transform flex-shrink-0" />
                      <div>
                        <p className="font-medium">Change Password</p>
                        <p className="text-xs text-slate-500">Update password for your email</p>
                      </div>
                    </button>

                    <Link
                      href="/super-admin/settings"
                      onClick={() => setIsProfileMenuOpen(false)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors group"
                    >
                      <Settings className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 transition-colors flex-shrink-0" />
                      <div>
                        <p className="font-medium">Account Settings</p>
                        <p className="text-xs text-slate-500">Profile & system preferences</p>
                      </div>
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        toggleTheme();
                        setIsProfileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors group text-left"
                    >
                      {isDark ? (
                        <Sun className="w-4 h-4 text-amber-500 dark:text-amber-400 group-hover:rotate-45 transition-transform flex-shrink-0" />
                      ) : (
                        <Moon className="w-4 h-4 text-indigo-500 dark:text-indigo-400 group-hover:-rotate-12 transition-transform flex-shrink-0" />
                      )}
                      <div>
                        <p className="font-medium">{isDark ? "Light Mode" : "Night Mode"}</p>
                        <p className="text-xs text-slate-500">Switch color theme</p>
                      </div>
                    </button>
                  </div>

                  <div className="p-2 border-t border-slate-200 dark:border-slate-700/50">
                    <button
                      type="button"
                      onClick={() => {
                        sessionStorage.removeItem("super_admin_auth");
                        sessionStorage.removeItem("super_admin_email");
                        sessionStorage.removeItem("super_admin_name");
                        router.push('/super-admin/login');
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Scrollable Area */}
        <main className="flex-1 overflow-y-auto p-3.5 sm:p-6 md:p-8 custom-scrollbar">
          {children}
        </main>
      </div>

      {/* Change Password Modal */}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md animate-fadeIn">
          <div className="glass-modal rounded-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto p-4 sm:p-6 border border-slate-200 dark:border-white/10 shadow-2xl relative animate-scaleIn bg-white dark:bg-slate-900/95 text-slate-900 dark:text-white">
            <button
              type="button"
              onClick={() => setIsPasswordModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-slate-800"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-500 dark:text-orange-400 shadow-[0_0_15px_rgba(249,115,22,0.2)]">
                <KeyRound className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Change Super Admin Password</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[280px]">
                  Account: <span className="text-orange-500 dark:text-orange-400 font-semibold">{adminEmail}</span>
                </p>
              </div>
            </div>

            {passwordError && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 text-red-500 dark:text-red-400 rounded-xl text-sm">
                {passwordError}
              </div>
            )}

            {passwordSuccess && (
              <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 rounded-xl text-sm flex items-center gap-2">
                <Check className="w-4 h-4 flex-shrink-0" />
                <span>{passwordSuccess}</span>
              </div>
            )}

            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Super Admin Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                  </div>
                  <input
                    type="text"
                    disabled
                    value={adminEmail}
                    className="block w-full pl-9 pr-3 py-2.5 bg-slate-100 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700/60 rounded-xl text-slate-500 dark:text-slate-400 text-sm cursor-not-allowed select-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    placeholder="Enter new password"
                    className="block w-full pl-9 pr-10 py-2.5 bg-white dark:bg-slate-950/70 border border-slate-300 dark:border-slate-600 focus:border-orange-500 rounded-xl text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-orange-500/30 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    placeholder="Confirm new password"
                    className="block w-full pl-9 pr-10 py-2.5 bg-white dark:bg-slate-950/70 border border-slate-300 dark:border-slate-600 focus:border-orange-500 rounded-xl text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-orange-500/30 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingPassword}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white transition-all text-sm font-semibold shadow-lg shadow-orange-500/30 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
                >
                  {isSavingPassword ? 'Saving...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
