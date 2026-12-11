import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowRight, ReceiptText } from 'lucide-react';
import { LedgerTransactionRow } from '@/features/transactions/components/LedgerTransactionRow';
import {
  type MappedTransactionItem,
  mapLedgerTransactions,
} from '@/features/transactions/transactionMapper';
import {
  EmptyStateCard,
  ErrorStateBanner,
  Skeleton,
} from '@/shared/components/Skeleton';
import { Card } from '@/shared/components/ui/card';
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table';
import { supabase } from '@/shared/lib/supabase';

interface RecentTransactionsListProps {
  limit?: number;
  hideAmounts?: boolean;
  showViewAllLink?: boolean;
}

export function RecentTransactionsList({
  limit = 5,
  hideAmounts = false,
  showViewAllLink = true,
}: RecentTransactionsListProps) {
  const queryClient = useQueryClient();

  const {
    data: transactions = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['transactions', 'recent', limit],
    queryFn: async (): Promise<MappedTransactionItem[]> => {
      const [txResult, entriesResult, walletsResult, categoriesResult] =
        await Promise.all([
          supabase
            .from('transactions')
            .select('id, kind, occurred_at, note')
            .is('deleted_at', null)
            .order('occurred_at', { ascending: false })
            .limit(limit),
          supabase
            .from('transaction_entries')
            .select(
              'id, transaction_id, wallet_id, category_id, amount, report_kind, report_amount',
            )
            .is('deleted_at', null),
          supabase.from('wallets').select('id, name').is('deleted_at', null),
          supabase.from('categories').select('id, name').is('deleted_at', null),
        ]);

      if (txResult.error) throw txResult.error;
      if (entriesResult.error) throw entriesResult.error;

      return mapLedgerTransactions(
        txResult.data ?? [],
        entriesResult.data ?? [],
        walletsResult.data ?? [],
        categoriesResult.data ?? [],
      );
    },
  });

  const voidMutation = useMutation({
    mutationFn: async (transactionId: string) => {
      const { data, error: rpcErr } = await supabase.rpc('void_transaction', {
        p_operation_id: crypto.randomUUID(),
        p_transaction_id: transactionId,
      });
      if (rpcErr) throw rpcErr;
      return data;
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

  if (isLoading) {
    return (
      <Card className="space-y-3 p-6">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </Card>
    );
  }

  if (error) {
    return (
      <ErrorStateBanner
        message={
          error instanceof Error
            ? error.message
            : 'Gagal memuat riwayat transaksi'
        }
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
        <div className="flex items-center gap-2">
          <ReceiptText className="h-4 w-4 text-emerald-600" />
          <h2 className="text-sm font-bold text-zinc-900">
            5 Transaksi Terkini ({transactions.length})
          </h2>
        </div>

        {showViewAllLink && (
          <Link
            to="/transactions"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
          >
            Lihat Buku Besar Lengkap
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {transactions.length === 0 ? (
        <div className="p-6">
          <EmptyStateCard
            title="Belum ada transaksi"
            description="Catat kopi pertamamu hari ini menggunakan tombol + Catat Transaksi!"
          />
        </div>
      ) : (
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
            {transactions.map((tx) => (
              <LedgerTransactionRow
                key={tx.id}
                tx={tx}
                hideAmounts={hideAmounts}
                isVoidPending={voidMutation.isPending}
                onVoid={(id) => voidMutation.mutate(id)}
              />
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}
