import { useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import {
  ArrowRightLeft,
  CheckCircle2,
  CreditCard,
  Plus,
  Wallet as WalletIcon,
} from 'lucide-react';
import { useState } from 'react';
import { LedgerSubNav } from '@/features/transactions/components/LedgerSubNav';
import CreateWalletForm from '@/features/wallets/components/CreateWalletForm';
import TransferWalletModal from '@/features/wallets/components/TransferWalletModal';
import {
  EmptyStateCard,
  ErrorStateBanner,
  Skeleton,
} from '@/shared/components/Skeleton';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent } from '@/shared/components/ui/card';
import { supabase } from '@/shared/lib/supabase';
import { formatRupiah, parseRupiahBigInt } from '@/shared/utils/currency';

export const Route = createFileRoute('/_authenticated/wallets')({
  component: WalletsPage,
});

function WalletsPage() {
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isAddWalletOpen, setIsAddWalletOpen] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['wallets', 'with-balances'],
    queryFn: async () => {
      const [walletsRes, entriesRes] = await Promise.all([
        supabase
          .from('wallets')
          .select('*')
          .is('deleted_at', null)
          .order('created_at', { ascending: true }),
        supabase
          .from('transaction_entries')
          .select('wallet_id, amount')
          .is('deleted_at', null),
      ]);

      if (walletsRes.error) throw walletsRes.error;
      if (entriesRes.error) throw entriesRes.error;

      const balanceMap = new Map<string, bigint>();
      for (const entry of entriesRes.data ?? []) {
        if (!entry.wallet_id) continue;
        const prev = balanceMap.get(entry.wallet_id) ?? 0n;
        balanceMap.set(entry.wallet_id, prev + parseRupiahBigInt(entry.amount));
      }

      return (walletsRes.data ?? []).map((w) => ({
        ...w,
        balanceBigInt: balanceMap.get(w.id) ?? 0n,
      }));
    },
  });

  const wallets = data ?? [];
  const totalAllWallets = wallets.reduce((acc, w) => acc + w.balanceBigInt, 0n);
  const totalSpendable = wallets.reduce(
    (acc, w) => (w.include_in_spendable ? acc + w.balanceBigInt : acc),
    0n,
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <LedgerSubNav />
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-900">
            Dompet &amp; Rekening Kas
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Saldo setiap dompet dihitung secara deterministik dari agregasi
            jurnal buku besar (`SUM(amount)`).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsTransferOpen(true)}
            className="border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
          >
            <ArrowRightLeft className="h-4 w-4" />
            Transfer Antar-Dompet
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => setIsAddWalletOpen((prev) => !prev)}
          >
            <Plus className="h-4 w-4" />
            Tambah Dompet Baru
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="p-5">
            <span className="text-xs font-semibold text-zinc-500 uppercase">
              Total Saldo Seluruh Dompet
            </span>
            <p className="mt-2 font-mono text-2xl font-extrabold text-zinc-900 tabular-nums">
              {formatRupiah(totalAllWallets)}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Dari {wallets.length} dompet aktif
            </p>
          </CardContent>
        </Card>

        <Card className="border-emerald-200 bg-emerald-50/50">
          <CardContent className="p-5">
            <span className="text-xs font-semibold text-emerald-700 uppercase">
              Likuiditas Spendable (Masuk Safe-to-Spend)
            </span>
            <p className="mt-2 font-mono text-2xl font-extrabold text-emerald-900 tabular-nums">
              {formatRupiah(totalSpendable)}
            </p>
            <p className="mt-1 text-xs text-emerald-700">
              Dompet dengan opsi `include_in_spendable = true`
            </p>
          </CardContent>
        </Card>
      </div>

      {isAddWalletOpen && (
        <CreateWalletForm onSuccessClose={() => setIsAddWalletOpen(false)} />
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      ) : error ? (
        <ErrorStateBanner
          message={
            error instanceof Error ? error.message : 'Gagal memuat dompet'
          }
          onRetry={() => refetch()}
        />
      ) : wallets.length === 0 ? (
        <EmptyStateCard
          title="Belum Ada Dompet Aktif"
          description="Tambahkan minimal satu dompet kas atau rekening bank untuk mulai mencatat arus kas."
          actionLabel="Tambah Dompet Pertama"
          onAction={() => setIsAddWalletOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {wallets.map((wallet) => (
            <Card
              key={wallet.id}
              className="flex flex-col justify-between transition hover:border-emerald-300"
            >
              <CardContent className="flex h-full flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        {wallet.kind === 'bank' ? (
                          <CreditCard className="h-4 w-4" />
                        ) : (
                          <WalletIcon className="h-4 w-4" />
                        )}
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-zinc-900">
                          {wallet.name}
                        </h3>
                        <span className="text-[11px] font-medium text-zinc-500 uppercase">
                          {wallet.kind}
                        </span>
                      </div>
                    </div>

                    {wallet.include_in_spendable && (
                      <Badge variant="success">
                        <CheckCircle2 className="h-3 w-3" />
                        Spendable
                      </Badge>
                    )}
                  </div>

                  <p className="mt-4 font-mono text-2xl font-extrabold text-zinc-900 tabular-nums">
                    {formatRupiah(wallet.balanceBigInt)}
                  </p>
                </div>

                <div className="mt-4 border-t border-zinc-100 pt-3 text-[11px] text-zinc-500">
                  {wallet.include_in_spendable
                    ? 'Dihitung dalam kas likuid Safe-to-Spend'
                    : 'Dompet khusus (dikecualikan dari Safe-to-Spend)'}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <TransferWalletModal
        isOpen={isTransferOpen}
        onClose={() => setIsTransferOpen(false)}
      />
    </section>
  );
}
