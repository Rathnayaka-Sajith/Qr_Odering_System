"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  UtensilsCrossed, 
  Activity, 
  Settings, 
  Bell, 
  LogOut,
  User
} from 'lucide-react';

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
    { href: '/super-admin', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/super-admin/restaurants', label: 'Restaurants', icon: UtensilsCrossed },
    { href: '/super-admin/system-monitoring', label: 'System Monitoring', icon: Activity },
    { href: '/super-admin/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="flex h-screen bg-[#020617] bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.3),rgba(255,255,255,0))] font-sans text-slate-100 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-950/40 backdrop-blur-xl border-r border-slate-800/50 flex flex-col z-20">
        <div className="p-6">
          <Link href="/super-admin" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-cyan-500 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.5)]">
              <span className="text-white font-bold text-lg">Q</span>
            </div>
            <span className="text-xl font-bold tracking-tight text-white">Q-Menu Admin</span>
          </Link>
        </div>
        
        <nav className="flex-1 px-4 space-y-2 mt-6">
          {navLinks.map((link) => {
            const isActive = link.href === '/super-admin' 
              ? pathname === link.href 
              : pathname === link.href || pathname.startsWith(`${link.href}/`);
            const Icon = link.icon;
            
            return (
              <Link 
                key={link.href}
                href={link.href} 
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group ${
                  isActive 
                    ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.05),0_0_15px_rgba(6,182,212,0.1)]' 
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className={`w-5 h-5 transition-all duration-200 ${
                  isActive 
                    ? 'text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]' 
                    : 'text-slate-500 group-hover:text-slate-300'
                }`} />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/50">
          <button 
            onClick={() => {
              sessionStorage.removeItem("super_admin_auth");
              router.push('/super-admin/login');
            }}
            className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors border border-transparent hover:border-red-500/20"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative z-10">
        {/* Header */}
        <header className="bg-slate-950/40 backdrop-blur-xl border-b border-slate-800/50 px-6 py-4 flex items-center justify-between sticky top-0 z-30">
          <h1 className="text-2xl font-semibold text-white drop-shadow-md">
            Super Admin
          </h1>
          <div className="flex items-center gap-4">
            <div 
              className="relative" 
              ref={notificationsRef}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
            >
              <button 
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="p-2 text-slate-400 hover:text-cyan-400 relative transition-colors duration-200 group rounded-lg hover:bg-slate-800/50"
              >
                {notifications.some(n => n.unread) && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-slate-900 shadow-[0_0_8px_rgba(239,68,68,0.8)]"></span>
                )}
                <Bell className="w-5 h-5 group-hover:drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]" />
              </button>

              {isNotificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-slate-900/90 backdrop-blur-2xl rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] border border-slate-700/50 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                  <div className="p-4 border-b border-slate-700/50 flex justify-between items-center bg-slate-800/50">
                    <h3 className="font-semibold text-white">Notifications</h3>
                    <button 
                      onClick={() => {
                        const updated = notifications.map(n => ({ ...n, unread: false }));
                        setNotifications(updated);
                      }}
                      className="text-xs text-cyan-400 hover:text-cyan-300 font-medium transition-colors hover:drop-shadow-[0_0_5px_rgba(34,211,238,0.5)]"
                    >
                      Mark all as read
                    </button>
                  </div>
                  <div className="max-h-96 overflow-y-auto custom-scrollbar">
                    {notifications.length > 0 ? notifications.map(notification => (
                      <div 
                        key={notification.id} 
                        onClick={() => {
                          const updated = notifications.map(n => n.id === notification.id ? { ...n, unread: false } : n);
                          setNotifications(updated);
                        }}
                        className={`p-4 border-b border-slate-800/50 hover:bg-slate-800/80 transition-colors cursor-pointer ${notification.unread ? 'bg-cyan-500/5' : ''}`}
                      >
                        <div className="flex justify-between items-start mb-1">
                          <p className={`text-sm ${notification.unread ? 'font-semibold text-cyan-100' : 'font-medium text-slate-300'}`}>
                            {notification.title}
                          </p>
                          {notification.unread && <span className="w-2 h-2 mt-1.5 bg-cyan-500 rounded-full flex-shrink-0 shadow-[0_0_8px_rgba(6,182,212,0.8)]"></span>}
                        </div>
                        <p className="text-xs text-slate-500">{notification.time}</p>
                      </div>
                    )) : (
                      <div className="p-8 text-center text-slate-500 text-sm">
                        No new notifications
                      </div>
                    )}
                  </div>
                  <div className="p-3 text-center border-t border-slate-700/50 bg-slate-800/50 hover:bg-slate-700/80 transition-colors">
                    <Link href="/super-admin/system-monitoring" onClick={() => setIsNotificationsOpen(false)} className="text-sm font-medium text-cyan-400 hover:text-cyan-300 hover:drop-shadow-[0_0_5px_rgba(34,211,238,0.5)] block w-full">
                      View all notifications
                    </Link>
                  </div>
                </div>
              )}
            </div>
            <div className="h-8 w-px bg-slate-700/50"></div>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700/50 flex items-center justify-center overflow-hidden">
                <User className="w-5 h-5 text-slate-400" />
              </div>
              <div className="hidden md:block text-sm">
                <p className="font-medium text-slate-200">
                  Super Admin
                </p>
                <p className="text-xs text-slate-500">
                  admin@qmenu.com
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Scrollable Area */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
          {children}
        </main>
      </div>
    </div>
  );
}
