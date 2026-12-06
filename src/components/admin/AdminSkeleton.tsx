import type { ReactNode } from 'react';

export function SkeletonBlock({ className }: { className: string }) {
  return <span aria-hidden="true" className={`block rounded-lg bg-gray-200/90 motion-safe:animate-pulse dark:bg-white/10 ${className}`} />;
}

export function SkeletonStatus({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

export function AdminSkeleton({ view }: { view: 'dashboard' | 'tables' | 'menu' | 'profile' | 'orders' }) {
export function AdminSkeleton({ view }: { view: 'dashboard' | 'tables' | 'menu' | 'profile' }) {
  if (view === 'profile') {
    return (
      <SkeletonStatus label="Loading profile">
        <div className="max-w-md space-y-6">
          <SkeletonBlock className="h-7 w-44" />
          {[1, 2].map(field => (
            <div key={field} className="space-y-2">
              <SkeletonBlock className="h-4 w-24" />
              <SkeletonBlock className="h-12 w-full" />
            </div>
          ))}
          <SkeletonBlock className="h-11 w-36" />
        </div>
      </SkeletonStatus>
    );
  }

  if (view === 'menu' || view === 'orders') {
    return (
      <SkeletonStatus label={view === 'orders' ? 'Loading orders' : 'Loading menu items'}>
  if (view === 'menu') {
    return (
      <SkeletonStatus label="Loading menu items">
        <div className="space-y-4">
          <SkeletonBlock className="h-11 w-full" />
          <div className="glass-card divide-y divide-gray-200 rounded-2xl dark:divide-white/10">
            {[1, 2, 3, 4, 5].map(row => (
              <div key={row} className="flex items-center gap-4 p-4">
                <SkeletonBlock className="size-12 shrink-0" />
                <div className="flex-1 space-y-2">
                  <SkeletonBlock className="h-4 w-1/2 max-w-44" />
                  <SkeletonBlock className="h-3 w-3/4 max-w-56" />
                </div>
                <SkeletonBlock className="h-5 w-14" />
                <SkeletonBlock className="hidden h-8 w-24 sm:block" />
              </div>
            ))}
          </div>
        </div>
      </SkeletonStatus>
    );
  }

  const overview = view === 'dashboard';
  return (
    <SkeletonStatus label={overview ? 'Loading dashboard totals' : 'Loading tables'}>
      <div className="space-y-4">
        {!overview && <SkeletonBlock className="h-11 w-full max-w-2xl" />}
        <div className={`grid grid-cols-1 gap-6 ${overview ? 'sm:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-2 xl:grid-cols-3'}`}>
          {Array.from({ length: overview ? 4 : 6 }, (_, index) => (
            <div key={index} className="glass-card space-y-4 rounded-2xl p-6">
              <SkeletonBlock className={overview ? 'size-12' : 'h-5 w-28'} />
              <SkeletonBlock className={overview ? 'h-8 w-24' : 'h-24 w-full'} />
              <SkeletonBlock className="h-4 w-32 max-w-full" />
            </div>
          ))}
        </div>
      </div>
    </SkeletonStatus>
  );
}

export function AdminRouteSkeleton() {
  return (
    <SkeletonStatus label="Loading admin page">
      <div className="space-y-6">
        <SkeletonBlock className="h-8 w-44" />
        <SkeletonBlock className="h-11 w-full max-w-lg" />
        <SkeletonBlock className="h-72 w-full rounded-2xl" />
      </div>
    </SkeletonStatus>
  );
}
