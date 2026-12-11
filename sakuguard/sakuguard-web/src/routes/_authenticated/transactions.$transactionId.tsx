import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, FileSpreadsheet, Trash2 } from 'lucide-react';
import { ErrorStateBanner, Skeleton } from '@/shared/components/Skeleton';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table';
import { supabase } from '@/shared/lib/supabase';
import { formatRupiah, parseRupiahBigInt } from '@/shared/utils/currency';

export const Route = createFileRoute(
  '/_authenticated/transactions/$transactionId',
)({
  component: TransactionDetailPage,
});

function TransactionDetailPage() {
  const { transactionId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['transactions', 'detail', transactionId],
    queryFn: async () => {
      const [txRes, entriesRes, walletsRes, categoriesRes] = await Promise.all([
        supabase
          .from('transactions')
          .select('*')
          .eq('id', transactionId)
          .single(),
        supabase
          .from('transaction_entries')
          .select('*')
          .eq('transaction_id', transactionId)
          .is('deleted_at', null),
        supabase.from('wallets').select('id, name').is('deleted_at', null),
        supabase.from('categories').select('id, name').is('deleted_at', null),
      ]);

      if (txRes.error) throw txRes.error;
      if (entriesRes.error) throw entriesRes.error;

      return {
        tx: txRes.data,
        entries: entriesRes.data ?? [],
        walletMap: new Map((walletsRes.data ?? []).map((w) => [w.id, w.name])),
        categoryMap: new Map(
          (categoriesRes.data ?? []).map((c) => [c.id, c.name]),
        ),
      };
    },
  });

  const voidMutation = useMutation({
    mutationFn: async () => {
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
      ]);
      await navigate({ to: '/transactions' });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <ErrorStateBanner
        message={
          error instanceof Error ? error.message : 'Transaksi tidak ditemukan'
        }
      />
    );
  }

  const { tx, entries, walletMap, categoryMap } = data;

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/transactions"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Buku Besar
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-zinc-900">
            Rincian Jurnal Transaksi
          </h1>
          <p className="font-mono text-xs text-zinc-500">ID: {tx.id}</p>
        </div>

        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={() => voidMutation.mutate()}
          disabled={voidMutation.isPending || Boolean(tx.deleted_at)}
        >
          <Trash2 className="h-4 w-4" />
          {tx.deleted_at
            ? 'Transaksi Sudah Dibatalkan'
            : 'Batalkan Transaksi (Void)'}
        </Button>
      </div>

      <Card>
        <CardContent className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-4">
          <div>
            <span className="text-xs font-medium text-zinc-500">
              Jenis Kejadian
            </span>
            <div className="mt-1">
              <Badge variant="default" className="font-mono uppercase">
                {tx.kind}
              </Badge>
            </div>
          </div>
          <div>
            <span className="text-xs font-medium text-zinc-500">
              Waktu Aktual
            </span>
            <p className="mt-1 text-sm font-semibold text-zinc-900">
              {new Date(tx.occurred_at).toLocaleString('id-ID')}
            </p>
          </div>
          <div>
            <span className="text-xs font-medium text-zinc-500">
              Sumber Pencatatan
            </span>
            <p className="mt-1 text-sm font-semibold text-zinc-900 uppercase">
              {tx.source}
            </p>
          </div>
          <div>
            <span className="text-xs font-medium text-zinc-500">Catatan</span>
            <p className="mt-1 text-sm text-zinc-800">{tx.note || '-'}</p>
          </div>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-zinc-100 py-4">
          <CardTitle className="flex items-center gap-2 text-sm">
            <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
            Baris Dampak Ledger (transaction_entries)
          </CardTitle>
        </CardHeader>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Dompet</TableHead>
              <TableHead>Mutasi Arus Kas (amount)</TableHead>
              <TableHead>Jenis Laporan (report_kind)</TableHead>
              <TableHead>Kategori</TableHead>
              <TableHead className="text-right">
                Nilai Laporan (report_amount)
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((entry) => {
              const cashAmt = parseRupiahBigInt(entry.amount);
              const reportAmt = parseRupiahBigInt(entry.report_amount);
              return (
                <TableRow key={entry.id}>
                  <TableCell className="font-medium text-zinc-800">
                    {entry.wallet_id
                      ? (walletMap.get(entry.wallet_id) ?? entry.wallet_id)
                      : '-'}
                  </TableCell>
                  <TableCell
                    className={`font-mono font-bold tabular-nums ${
                      cashAmt >= 0n ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {cashAmt >= 0n ? '+' : ''}
                    {formatRupiah(cashAmt)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="uppercase">
                      {entry.report_kind}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-zinc-700">
                    {entry.category_id
                      ? (categoryMap.get(entry.category_id) ??
                        entry.category_id)
                      : 'Non-Kategori (None)'}
                  </TableCell>
                  <TableCell className="text-right font-mono font-semibold text-zinc-900 tabular-nums">
                    {formatRupiah(reportAmt)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </section>
  );
}
