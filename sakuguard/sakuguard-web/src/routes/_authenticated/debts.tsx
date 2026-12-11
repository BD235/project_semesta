import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { Banknote, HandCoins } from 'lucide-react';
import { useState } from 'react';
import { DebtFormCard } from '@/features/debts/components/DebtFormCard';
import { SocialSubNav } from '@/features/split-bill/components/SocialSubNav';
import {
  EmptyStateCard,
  ErrorStateBanner,
  Skeleton,
} from '@/shared/components/Skeleton';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Input, Select } from '@/shared/components/ui/input';
import { supabase } from '@/shared/lib/supabase';
import { formatRupiah, parseRupiahBigInt } from '@/shared/utils/currency';

export const Route = createFileRoute('/_authenticated/debts')({
  component: DebtsPage,
});

function DebtsPage() {
  const queryClient = useQueryClient();
  const [activeDebtId, setActiveDebtId] = useState<string | null>(null);
  const [payAmountString, setPayAmountString] = useState('');
  const [payWalletId, setPayWalletId] = useState('');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['debts', 'with-payments'],
    queryFn: async () => {
      const [debtsRes, paymentsRes, walletsRes] = await Promise.all([
        supabase
          .from('debts')
          .select('*')
          .is('deleted_at', null)
          .order('created_at', { ascending: false }),
        supabase.from('debt_payments').select('*').is('deleted_at', null),
        supabase.from('wallets').select('id, name').is('deleted_at', null),
      ]);

      if (debtsRes.error) throw debtsRes.error;
      if (paymentsRes.error) throw paymentsRes.error;

      return {
        debts: debtsRes.data ?? [],
        payments: paymentsRes.data ?? [],
        wallets: walletsRes.data ?? [],
      };
    },
  });

  const payMutation = useMutation({
    mutationFn: async (debtId: string) => {
      const walletId = payWalletId || data?.wallets[0]?.id;
      if (!walletId) throw new Error('Dompet belum tersedia');

      const { error: rpcErr } = await supabase.rpc('record_debt_payment', {
        p_operation_id: crypto.randomUUID(),
        p_debt_id: debtId,
        p_wallet_id: walletId,
        p_principal_amount: payAmountString as unknown as number,
        p_interest_amount: 0,
        p_paid_at: new Date().toISOString(),
      });
      if (rpcErr) throw rpcErr;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['debts'] }),
        queryClient.invalidateQueries({ queryKey: ['wallets'] }),
        queryClient.invalidateQueries({ queryKey: ['transactions'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      setActiveDebtId(null);
      setPayAmountString('');
    },
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (error || !data) {
    return (
      <ErrorStateBanner
        message={
          error instanceof Error ? error.message : 'Gagal memuat utang/piutang'
        }
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <SocialSubNav />
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-900">
          Catatan Utang &amp; Piutang Teman
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Lacak talangan teman (`owed_to_me`) dan kewajiban pinjaman (`i_owe`)
          beserta riwayat cicilan pelunasannya.
        </p>
      </div>

      <DebtFormCard />

      {data.debts.length === 0 ? (
        <EmptyStateCard
          title="Belum Ada Catatan Utang / Piutang"
          description="Catat piutang teman atau kewajiban pinjaman di atas untuk memantau pelunasannya."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {data.debts.map((debt) => {
            const principal = parseRupiahBigInt(debt.principal_amount);
            const paid = data.payments
              .filter((p) => p.debt_id === debt.id)
              .reduce(
                (acc, p) => acc + parseRupiahBigInt(p.principal_amount),
                0n,
              );
            const remaining = principal - paid > 0n ? principal - paid : 0n;
            const isReceivable = debt.direction === 'owed_to_me';

            return (
              <Card key={debt.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                          isReceivable
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-rose-50 text-rose-600'
                        }`}
                      >
                        <HandCoins className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-zinc-900">
                          {debt.counterparty_name}
                        </h3>
                        <span
                          className={`text-[11px] font-semibold ${
                            isReceivable ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {isReceivable
                            ? 'Piutang (Akan Diterima)'
                            : 'Utang (Harus Dibayar)'}
                        </span>
                      </div>
                    </div>
                    <Badge variant={remaining === 0n ? 'success' : 'warning'}>
                      {remaining === 0n ? 'Lunas' : 'Belum Lunas'}
                    </Badge>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between">
                    <p className="font-mono text-xl font-extrabold text-zinc-900 tabular-nums">
                      Sisa: {formatRupiah(remaining)}
                    </p>
                    <span className="font-mono text-xs text-zinc-500 tabular-nums">
                      Pokok: {formatRupiah(principal)}
                    </span>
                  </div>

                  {debt.due_date && (
                    <p className="mt-1 text-xs text-zinc-500">
                      Jatuh tempo: {debt.due_date}
                    </p>
                  )}

                  {remaining > 0n && (
                    <div className="mt-3 border-t border-zinc-100 pt-3">
                      {activeDebtId === debt.id ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <Input
                            type="text"
                            inputMode="numeric"
                            value={payAmountString}
                            onChange={(e) => setPayAmountString(e.target.value)}
                            className="w-28 font-mono tabular-nums"
                          />
                          <Select
                            value={payWalletId}
                            onChange={(e) => setPayWalletId(e.target.value)}
                            aria-label="Dompet pelunasan"
                            className="w-36"
                          >
                            {data.wallets.map((w) => (
                              <option key={w.id} value={w.id}>
                                {w.name}
                              </option>
                            ))}
                          </Select>
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={() => payMutation.mutate(debt.id)}
                          >
                            Simpan
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setActiveDebtId(debt.id);
                            setPayAmountString(String(remaining));
                          }}
                        >
                          <Banknote className="h-3.5 w-3.5 text-emerald-600" />
                          {isReceivable
                            ? 'Catat Teman Membayar'
                            : 'Catat Bayar Cicilan'}
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
