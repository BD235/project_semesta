import {
  AlertCircle,
  AlertTriangle,
  CloudCheck,
  CloudOff,
  Inbox,
  RefreshCw,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';

interface SkeletonProps {
  className?: string;
}

/**
 * 1. Loading State: Menggunakan skeleton placeholder abu-abu halus (docs/07_Alur_Pengguna.md).
 */
export function Skeleton({ className = 'h-6 w-full' }: SkeletonProps) {
  return (
    <div
      className={cn('animate-pulse rounded-xl bg-zinc-200/75', className)}
      aria-hidden="true"
    />
  );
}

interface EmptyStateCardProps {
  title: string;
  description: string;
  action?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * 2. Empty State: Ilustrasi ramah dengan teks ajakan bertindak (docs/07_Alur_Pengguna.md).
 */
export function EmptyStateCard({
  title,
  description,
  action,
  actionLabel,
  onAction,
}: EmptyStateCardProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-zinc-50/40 px-6 py-10 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-200/80 bg-emerald-50 text-emerald-600">
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-bold text-zinc-900">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-zinc-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
      {!action && actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

interface ErrorStateBannerProps {
  message: string;
  onRetry?: () => void;
}

/**
 * 3. Error State: Pesan kegagalan manusiawi dengan tombol "Coba Lagi" (Retry) (docs/07_Alur_Pengguna.md).
 */
export function ErrorStateBanner({ message, onRetry }: ErrorStateBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50/80 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
        <div>
          <p className="text-sm font-bold text-rose-900">
            Gagal Memuat Data Finansial
          </p>
          <p className="mt-0.5 text-xs text-rose-700">{message}</p>
        </div>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Coba Lagi
        </button>
      )}
    </div>
  );
}

interface SyncStatusBadgeProps {
  isOnline?: boolean;
  revision?: number;
  pendingCount?: number;
}

/**
 * 4. Offline / Pending Sync Badge: Indikator awan kecil pada status sinkronisasi (docs/07_Alur_Pengguna.md).
 */
export function SyncStatusBadge({
  isOnline = true,
  revision,
  pendingCount = 0,
}: SyncStatusBadgeProps) {
  if (!isOnline || pendingCount > 0) {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-zinc-600"
        title="Menunggu sinkronisasi outbox ke server cloud"
      >
        <CloudOff className="h-3.5 w-3.5 text-zinc-500" />
        {pendingCount > 0
          ? `Pending Sync (${pendingCount})`
          : 'Offline / Pending Sync'}
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1 text-[11px] font-medium text-emerald-700"
      title="Data tersinkronisasi penuh dengan PostgreSQL Ledger"
    >
      <CloudCheck className="h-3.5 w-3.5 text-emerald-600" />
      <span>
        Synced{typeof revision === 'number' ? ` • Rev #${revision}` : ''}
      </span>
    </span>
  );
}

interface ConflictResolutionBannerProps {
  localSummary: string;
  serverSummary: string;
  onAcceptServer: () => void;
  onKeepLocal?: () => void;
}

/**
 * 5. Conflict Resolution Banner: Dialog perbandingan saat terjadi perbedaan versi/revisi lokal vs server (docs/07_Alur_Pengguna.md).
 */
export function ConflictResolutionBanner({
  localSummary,
  serverSummary,
  onAcceptServer,
  onKeepLocal,
}: ConflictResolutionBannerProps) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-amber-300 bg-amber-50/90 p-4 text-xs text-amber-950 shadow-2xs"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold text-amber-950">
              Resolusi Konflik Sinkronisasi Terdeteksi
            </p>
            <p className="mt-0.5 text-amber-800">
              Lokal: <span className="font-mono">{localSummary}</span> • Server:{' '}
              <span className="font-mono">{serverSummary}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {onKeepLocal && (
            <button
              type="button"
              onClick={onKeepLocal}
              className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100"
            >
              Gunakan Versi Lokal
            </button>
          )}
          <button
            type="button"
            onClick={onAcceptServer}
            className="rounded-lg bg-amber-700 px-3 py-1.5 font-semibold text-white hover:bg-amber-800"
          >
            Sinkronkan Versi Server
          </button>
        </div>
      </div>
    </div>
  );
}
