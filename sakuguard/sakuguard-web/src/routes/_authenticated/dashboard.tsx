import { createFileRoute, Link } from '@tanstack/react-router';
import {
  ArrowRight,
  ArrowRightLeft,
  Eye,
  EyeOff,
  PlusCircle,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { CashflowChart } from '@/features/dashboard/components/CashflowChart';
import { SafeToSpendCard } from '@/features/dashboard/components/SafeToSpendCard';
import {
  getDefaultDaysRemainingInMonth,
  useDashboardMetrics,
} from '@/features/dashboard/useDashboardMetrics';
import QuickTransactionModal from '@/features/transactions/components/QuickTransactionModal';
import { RecentTransactionsList } from '@/features/transactions/components/RecentTransactionsList';
import TransferWalletModal from '@/features/wallets/components/TransferWalletModal';
import { ErrorStateBanner, Skeleton } from '@/shared/components/Skeleton';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { formatRupiah } from '@/shared/utils/currency';

export const Route = createFileRoute('/_authenticated/dashboard')({
  component: DashboardPage,
});

function DashboardPage() {
  const [isQuickModalOpen, setIsQuickModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [hideAmounts, setHideAmounts] = useState<boolean>(
    () => localStorage.getItem('sakuguard_hide_balance') === 'true',
  );

  const {
    data: dashboardData,
    isLoading,
    error,
    refetch,
  } = useDashboardMetrics();

  const toggleHideAmounts = () => {
    setHideAmounts((prev) => {
      const next = !prev;
      localStorage.setItem('sakuguard_hide_balance', String(next));
      return next;
    });
  };

  const wallets = dashboardData?.wallets ?? [];
  const totalLiquidBalance = dashboardData?.liquidWallets ?? 0n;
  const renderMoney = (val: bigint) =>
    hideAmounts ? 'Rp •••••••' : formatRupiah(val);

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Dashboard Finansial (Beranda)
          </h1>
          <p className="mt-1 text-xs text-zinc-500 sm:text-sm">
            Batas belanja harian Safe-to-Spend, likuiditas dompet, grafik arus
            kas, dan 5 transaksi terkini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={toggleHideAmounts}
            title="Sembunyikan atau tampilkan nominal saldo"
          >
            {hideAmounts ? (
              <>
                <Eye className="h-4 w-4 text-emerald-600" />
                Tampilkan Saldo
              </>
            ) : (
              <>
                <EyeOff className="h-4 w-4 text-zinc-500" />
                Sembunyikan Saldo
              </>
            )}
          </Button>

          <Button
            variant="secondary"
            onClick={() => setIsTransferModalOpen(true)}
          >
            <ArrowRightLeft className="h-4 w-4 text-indigo-600" />
            Transfer Dompet
          </Button>

          <Button variant="primary" onClick={() => setIsQuickModalOpen(true)}>
            <PlusCircle className="h-4 w-4" />
            Catat Transaksi
          </Button>
        </div>
      </div>

      {error && (
        <ErrorStateBanner
          message={
            error instanceof Error ? error.message : 'Gagal memuat dashboard'
          }
          onRetry={() => refetch()}
        />
      )}

      <SafeToSpendCard
        hideAmounts={hideAmounts}
        essentialDailyAverage={dashboardData?.essentialDailyAverage ?? 50_000n}
        essentialHistoryDays={dashboardData?.essentialHistoryDays ?? 0}
        metrics={{
          liquidWallets: dashboardData?.liquidWallets ?? 0n,
          goalReserves: dashboardData?.goalReserves ?? 0n,
          upcomingObligations: dashboardData?.upcomingObligations ?? 0n,
          budgetRemaining: dashboardData?.budgetRemaining ?? 0n,
          daysRemaining:
            dashboardData?.daysRemaining ?? getDefaultDaysRemainingInMonth(),
          hasActiveBudget: dashboardData?.hasActiveBudget ?? false,
        }}
      />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold tracking-wider text-zinc-500 uppercase">
            Saldo Likuiditas &amp; Dompet Aktif ({wallets.length})
          </h2>
          <Link
            to="/wallets"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
          >
            Kelola Semua Dompet
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-emerald-200 bg-emerald-50/40 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-wide text-emerald-800 uppercase">
                  Total Likuiditas
                </span>
                <button
                  type="button"
                  onClick={toggleHideAmounts}
                  aria-label="Toggle visibilitas saldo"
                  className="cursor-pointer rounded-md p-1 text-emerald-700 hover:bg-emerald-100"
                >
                  {hideAmounts ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="mt-2 font-mono text-2xl font-extrabold text-emerald-950">
                {renderMoney(totalLiquidBalance)}
              </p>
              <p className="mt-1 text-xs text-emerald-700">
                Agregat {wallets.length} dompet aktif
              </p>
            </Card>

            {wallets.map((wallet) => (
              <Card key={wallet.id} className="p-5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-zinc-800 uppercase">
                    <Wallet className="h-3.5 w-3.5 text-emerald-600" />
                    {wallet.name}
                  </span>
                  <Badge variant="secondary" className="uppercase">
                    {wallet.kind}
                  </Badge>
                </div>
                <p className="mt-2 font-mono text-xl font-bold text-zinc-950">
                  {renderMoney(wallet.balanceBigInt)}
                </p>
                <p className="mt-1 text-[11px] text-zinc-500">
                  {wallet.includeInSpendable
                    ? 'Masuk hitungan Safe-to-Spend'
                    : 'Dikecualikan dari Safe-to-Spend'}
                </p>
              </Card>
            ))}
          </div>
        )}
      </div>

      <CashflowChart
        totalIncome={dashboardData?.totalIncome ?? 0n}
        totalExpense={dashboardData?.totalExpense ?? 0n}
        categorySpends={dashboardData?.categorySpends ?? []}
        hideAmounts={hideAmounts}
      />

      <RecentTransactionsList
        limit={5}
        hideAmounts={hideAmounts}
        showViewAllLink={true}
      />

      <QuickTransactionModal
        isOpen={isQuickModalOpen}
        onClose={() => setIsQuickModalOpen(false)}
      />
      <TransferWalletModal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
      />
    </section>
  );
}
