import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { ArrowRightLeft, PlusCircle } from 'lucide-react';
import { useState } from 'react';
import { LedgerSubNav } from '@/features/transactions/components/LedgerSubNav';
import { LedgerTransactionRow } from '@/features/transactions/components/LedgerTransactionRow';
import { QuickTransactionModal } from '@/features/transactions/components/QuickTransactionModal';
import {
  TransactionFilterBar,
  type TransactionFiltersState,
} from '@/features/transactions/components/TransactionFilterBar';
import { mapLedgerTransactions } from '@/features/transactions/transactionMapper';
import { TransferWalletModal } from '@/features/wallets/components/TransferWalletModal';
import {
  EmptyStateCard,
  ErrorStateBanner,
  Skeleton,
} from '@/shared/components/Skeleton';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table';
import { supabase } from '@/shared/lib/supabase';

export const Route = createFileRoute('/_authenticated/transactions/')({
  component: TransactionsPage,
});

const INITIAL_FILTERS: TransactionFiltersState = {
  searchQuery: '',
  kindFilter: 'all',
  walletFilter: 'all',
  categoryFilter: 'all',
  dateFrom: '',
  dateTo: '',
};

function TransactionsPage() {
  const queryClient = useQueryClient();
  const [isQuickModalOpen, setIsQuickModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [filters, setFilters] =
    useState<TransactionFiltersState>(INITIAL_FILTERS);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['transactions', 'ledger-full'],
    queryFn: async () => {
      const [txRes, entriesRes, walletsRes, categoriesRes] = await Promise.all([
        supabase
          .from('transactions')
          .select('id, kind, occurred_at, note, source')
          .is('deleted_at', null)
          .order('occurred_at', { ascending: false }),
        supabase
          .from('transaction_entries')
          .select(
            'id, transaction_id, wallet_id, category_id, amount, report_kind, report_amount',
          )
          .is('deleted_at', null),
        supabase.from('wallets').select('id, name').is('deleted_at', null),
        supabase.from('categories').select('id, name').is('deleted_at', null),
      ]);

      if (txRes.error) throw txRes.error;
      if (entriesRes.error) throw entriesRes.error;

      return {
        wallets: walletsRes.data ?? [],
        categories: categoriesRes.data ?? [],
        mapped: mapLedgerTransactions(
          txRes.data ?? [],
          entriesRes.data ?? [],
          walletsRes.data ?? [],
          categoriesRes.data ?? [],
        ),
      };
    },
  });

  const voidMutation = useMutation({
    mutationFn: async (transactionId: string) => {
      const { error: rpcErr } = await supabase.rpc('void_transaction', {
        p_operation_id: crypto.randomUUID(),
        p_transaction_id: transactionId,
      });
      if (rpcErr) throw rpcErr;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['transactions'] }),
        queryClient.invalidateQueries({ queryKey: ['wallets'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['budgets'] }),
      ]);
    },
  });

  const filteredList = (data?.mapped ?? []).filter((item) => {
    if (filters.kindFilter !== 'all' && item.kind !== filters.kindFilter) {
      return false;
    }
    if (
      filters.walletFilter !== 'all' &&
      !item.involvedWalletIds.includes(filters.walletFilter)
    ) {
      return false;
    }
    if (
      filters.categoryFilter !== 'all' &&
      !item.involvedCategoryIds.includes(filters.categoryFilter)
    ) {
      return false;
    }
    const txDate = item.occurredAt.slice(0, 10);
    if (filters.dateFrom && txDate < filters.dateFrom) return false;
    if (filters.dateTo && txDate > filters.dateTo) return false;
    if (filters.searchQuery.trim().length > 0) {
      const q = filters.searchQuery.toLowerCase();
      return (
        (item.note ?? '').toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        item.walletLabel.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Transaksi &amp; Buku Besar (Ledger)
          </h1>
          <p className="mt-1 text-xs text-zinc-500 sm:text-sm">
            Riwayat lengkap transaksi dengan filter tanggal, kategori, dan
            dompet.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setIsTransferModalOpen(true)}
          >
            <ArrowRightLeft className="h-4 w-4 text-indigo-600" />
            Transfer Antar-Dompet
          </Button>
          <Button variant="primary" onClick={() => setIsQuickModalOpen(true)}>
            <PlusCircle className="h-4 w-4" />
            Catat Transaksi
          </Button>
        </div>
      </div>

      <LedgerSubNav />

      <TransactionFilterBar
        filters={filters}
        wallets={data?.wallets ?? []}
        categories={data?.categories ?? []}
        onChange={setFilters}
        onReset={() => setFilters(INITIAL_FILTERS)}
      />

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : error ? (
        <ErrorStateBanner
          message={
            error instanceof Error ? error.message : 'Gagal memuat transaksi'
          }
          onRetry={() => refetch()}
        />
      ) : filteredList.length === 0 ? (
        <EmptyStateCard
          title="Belum ada transaksi yang cocok"
          description="Belum ada transaksi. Catat kopi pertamamu hari ini atau ubah filter pencarian!"
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Waktu</TableHead>
                <TableHead>Kategori &amp; Catatan</TableHead>
                <TableHead>Dompet</TableHead>
                <TableHead className="text-right">Nominal</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredList.map((tx) => (
                <LedgerTransactionRow
                  key={tx.id}
                  tx={tx}
                  showSyncIcon
                  isVoidPending={voidMutation.isPending}
                  onVoid={(id) => voidMutation.mutate(id)}
                />
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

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
