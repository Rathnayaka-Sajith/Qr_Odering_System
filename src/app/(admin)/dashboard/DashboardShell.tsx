'use client';

import { useState, useRef, useCallback } from 'react';
import Sidebar from '@/components/admin/Sidebar';
import Header from '@/components/admin/Header';
import { NavContext } from '@/context/NavContext';
import './admin-theme.css';

export interface AdminThemeColors {
  primary: string;
  secondary: string;
  accent: string;
}

export default function DashboardShell({
  children,
  adminName,
  adminEmail,
  theme,
}: {
  children: React.ReactNode;
  adminName: string;
  adminEmail: string;
  theme?: AdminThemeColors | null;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const collapsedRef = useRef(sidebarCollapsed);
  collapsedRef.current = sidebarCollapsed;

  const prevCollapsedRef = useRef(false);
  const openPopupsCountRef = useRef(0);

  const collapseNav = useCallback(() => {
    if (openPopupsCountRef.current === 0) {
      prevCollapsedRef.current = collapsedRef.current;
    }
    openPopupsCountRef.current += 1;
    setSidebarCollapsed(true);
  }, []);

  const restoreNav = useCallback(() => {
    openPopupsCountRef.current = Math.max(0, openPopupsCountRef.current - 1);
    if (openPopupsCountRef.current === 0) {
      setSidebarCollapsed(prevCollapsedRef.current);
    }
  }, []);

  const primary = theme?.primary || '#EA580C';
  const secondary = theme?.secondary || '#1E293B';
  const accent = theme?.accent || '#F97316';

  return (
    <NavContext.Provider value={{ collapseNav, restoreNav }}>
      <div
        data-admin-theme={theme ? 'custom' : 'default'}
        style={
          {
            '--admin-primary': primary,
            '--admin-secondary': secondary,
            '--admin-accent': accent,
          } as React.CSSProperties
        }
        className="flex h-screen bg-gradient-to-br from-gray-100 via-orange-50/30 to-gray-100 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950"
      >
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => {
            const next = !sidebarCollapsed;
            setSidebarCollapsed(next);
            if (openPopupsCountRef.current === 0) {
              prevCollapsedRef.current = next;
            }
          }}
          mobileOpen={mobileMenuOpen}
          onMobileClose={() => setMobileMenuOpen(false)}
        />
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <Header adminName={adminName} adminEmail={adminEmail} onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)} />
          <main className="flex-1 overflow-y-auto p-6 md:p-8">
            {children}
          </main>
        </div>
      </div>
    </NavContext.Provider>
  );
}
