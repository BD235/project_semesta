import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useNavigate,
} from '@tanstack/react-router';
import { Lock, LogOut, Plus, ShieldCheck } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import {
  MOBILE_TABS,
  NAVIGATION_SECTIONS,
} from '@/features/auth/navigationConfig';
import { useDashboardMetrics } from '@/features/dashboard/useDashboardMetrics';
import { queryClient } from '@/routes/__root';
import { SyncStatusBadge } from '@/shared/components/Skeleton';
import { Button } from '@/shared/components/ui/button';
import { supabase } from '@/shared/lib/supabase';

// Lazy‑loaded components
const QuickTransactionModal = lazy(
  () => import('@/features/transactions/components/QuickTransactionModal'),
);
const AppLockModal = lazy(
  () => import('@/features/auth/components/AppLockModal'),
);
const SupabaseHealthMonitor = lazy(
  () => import('@/shared/components/SupabaseHealthMonitor'),
);

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user) throw redirect({ to: '/login' });
    return { user: session.user };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const navigate = useNavigate();
  const { user } = Route.useRouteContext();
  const { data: metrics } = useDashboardMetrics();
  const [isQuickModalOpen, setIsQuickModalOpen] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [savedPin, setSavedPin] = useState<string>(
    () => localStorage.getItem('sakuguard_local_pin') ?? '',
  );
  const [isScreenLocked, setIsScreenLocked] = useState(false);

  // -------------------------------------------------
  // Event listeners
  // -------------------------------------------------
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onPinChanged = () =>
      setSavedPin(localStorage.getItem('sakuguard_local_pin') ?? '');
    const onLockRequested = () => {
      const currentPin = localStorage.getItem('sakuguard_local_pin') ?? '';
      if (currentPin) {
        setSavedPin(currentPin);
        setIsScreenLocked(true);
      }
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('sakuguard:pin-updated', onPinChanged);
    window.addEventListener('sakuguard:lock-screen', onLockRequested);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('sakuguard:pin-updated', onPinChanged);
      window.removeEventListener('sakuguard:lock-screen', onLockRequested);
    };
  }, []);

  // -------------------------------------------------
  // Logout
  // -------------------------------------------------
  const handleLogout = async () => {
    await supabase.auth.signOut();
    queryClient.clear();
    await navigate({ to: '/login' });
  };

  // -------------------------------------------------
  // Render
  // -------------------------------------------------
  return (
    <div className="flex min-h-screen bg-zinc-50/60 text-zinc-950">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-zinc-200/90 bg-white lg:flex">
        <div className="flex items-center gap-2.5 border-b border-zinc-100 px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-2xs">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold tracking-tight text-zinc-950">
                SakuGuard
              </span>
              <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                v3
              </span>
            </div>
            <p className="text-[11px] font-medium text-zinc-400">
              Personal Financial OS
            </p>
          </div>
        </div>

        <div className="px-4 pt-4">
          <Button
            variant="primary"
            onClick={() => setIsQuickModalOpen(true)}
            className="w-full"
          >
            <Plus className="h-4 w-4" />
            Catat Transaksi (&lt;10d)
          </Button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
          {NAVIGATION_SECTIONS.map((section) => (
            <div key={section.groupLabel}>
              <p className="mb-1.5 px-3 text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                {section.groupLabel}
              </p>
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      activeProps={{
                        className:
                          'bg-zinc-900 text-zinc-50 font-semibold shadow-2xs',
                      }}
                      inactiveProps={{
                        className:
                          'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950',
                      }}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs transition-colors"
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="space-y-2 border-t border-zinc-100 p-4">
          <div className="flex items-center justify-between">
            <SyncStatusBadge
              isOnline={isOnline}
              revision={metrics?.lastRevision}
            />
            {savedPin && (
              <button
                type="button"
                onClick={() => setIsScreenLocked(true)}
                title="Kunci Layar App Lock (PIN)"
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-zinc-200 px-2 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100"
              >
                <Lock className="h-3 w-3" />
                Kunci
              </button>
            )}
          </div>

          <div className="rounded-lg border border-zinc-200/70 bg-zinc-50 px-3 py-2">
            <p className="text-[10px] font-semibold text-emerald-700 uppercase">
              Single-User Owner
            </p>
            <p className="truncate font-mono text-xs text-zinc-600">
              {user.email}
            </p>
          </div>

          <Button
            variant="outline"
            onClick={handleLogout}
            className="w-full hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar Brankas
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur-xs lg:hidden">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold text-zinc-950">
              SakuGuard v3
            </span>
          </div>
          <div className="flex items-center gap-2">
            <SyncStatusBadge
              isOnline={isOnline}
              revision={metrics?.lastRevision}
            />
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>

        {/* Mobile bottom nav */}
        <nav className="fixed right-0 bottom-0 left-0 z-30 grid grid-cols-5 border-t border-zinc-200 bg-white px-2 py-1.5 lg:hidden">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                activeProps={{ className: 'text-emerald-600 font-bold' }}
                inactiveProps={{ className: 'text-zinc-500' }}
                className="flex flex-col items-center justify-center py-1 text-[10px]"
              >
                <Icon className="h-4 w-4" />
                <span className="mt-0.5">{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Floating button */}
      <button
        type="button"
        onClick={() => setIsQuickModalOpen(true)}
        aria-label="Catat transaksi cepat"
        className="fixed right-6 bottom-20 z-40 flex h-13 w-13 cursor-pointer items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg transition hover:scale-105 hover:bg-emerald-700 lg:bottom-8"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Lazy‑loaded modal dialogs */}
      <Suspense fallback={null}>
        <QuickTransactionModal
          isOpen={isQuickModalOpen}
          onClose={() => setIsQuickModalOpen(false)}
        />
      </Suspense>

      <Suspense fallback={null}>
        {savedPin && (
          <AppLockModal
            isOpen={isScreenLocked}
            expectedPin={savedPin}
            onUnlock={() => setIsScreenLocked(false)}
          />
        )}
      </Suspense>

      {/* Supabase health monitor (no UI) */}
      <Suspense fallback={null}>
        <SupabaseHealthMonitor />
      </Suspense>
    </div>
  );
}
