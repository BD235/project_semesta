import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { PiggyBank, Target } from 'lucide-react';
import { useState } from 'react';
import { GoalFormCard } from '@/features/goals/components/GoalFormCard';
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
import { Progress } from '@/shared/components/ui/progress';
import { supabase } from '@/shared/lib/supabase';
import { formatRupiah, parseRupiahBigInt } from '@/shared/utils/currency';

export const Route = createFileRoute('/_authenticated/goals')({
  component: GoalsPage,
});

function GoalsPage() {
  const queryClient = useQueryClient();
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null);
  const [contribMode, setContribMode] = useState<'deposit' | 'withdraw'>(
    'deposit',
  );
  const [contribAmountString, setContribAmountString] = useState('');
  const [contribWalletId, setContribWalletId] = useState('');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['goals', 'with-contributions'],
    queryFn: async () => {
      const [goalsRes, contribRes, walletsRes] = await Promise.all([
        supabase
          .from('goals')
          .select('*')
          .is('deleted_at', null)
          .order('created_at', { ascending: false }),
        supabase.from('goal_contributions').select('*').is('deleted_at', null),
        supabase.from('wallets').select('id, name').is('deleted_at', null),
      ]);

      if (goalsRes.error) throw goalsRes.error;
      if (contribRes.error) throw contribRes.error;

      return {
        goals: goalsRes.data ?? [],
        contributions: contribRes.data ?? [],
        wallets: walletsRes.data ?? [],
      };
    },
  });

  const contributeMutation = useMutation({
    mutationFn: async (goalId: string) => {
      const walletId = contribWalletId || data?.wallets[0]?.id;
      if (!walletId) throw new Error('Dompet belum tersedia');
      const signedAmt =
        contribMode === 'withdraw'
          ? `-${contribAmountString}`
          : contribAmountString;

      const { error: rpcErr } = await supabase.rpc('record_goal_contribution', {
        p_operation_id: crypto.randomUUID(),
        p_goal_id: goalId,
        p_wallet_id: walletId,
        p_amount: signedAmt as unknown as number,
        p_contributed_at: new Date().toISOString(),
      });
      if (rpcErr) throw rpcErr;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['goals'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      setActiveGoalId(null);
      setContribAmountString('');
    },
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (error || !data) {
    return (
      <ErrorStateBanner
        message={
          error instanceof Error
            ? error.message
            : 'Gagal memuat target tabungan'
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
          Target Tabungan (Goals) &amp; Cadangan Dana
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Dana yang disisihkan ke Goal (`Komponen G`) otomatis dikunci dari
          perhitungan Safe-to-Spend harian agar tabunganmu tidak terpakai.
        </p>
      </div>

      <GoalFormCard />

      {data.goals.length === 0 ? (
        <EmptyStateCard
          title="Belum Ada Target Tabungan"
          description="Buat target tabungan pertama di atas untuk mengamankan dana cadangan dari kas harian."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {data.goals.map((goal) => {
            const targetBigInt = parseRupiahBigInt(goal.target_amount);
            const savedBigInt = data.contributions
              .filter((c) => c.goal_id === goal.id)
              .reduce((acc, c) => acc + parseRupiahBigInt(c.amount), 0n);
            const pct =
              targetBigInt > 0n
                ? Number((savedBigInt * 100n) / targetBigInt)
                : 0;

            return (
              <Card key={goal.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <Target className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-zinc-900">
                          {goal.name}
                        </h3>
                        {goal.deadline && (
                          <span className="text-xs text-zinc-500">
                            Target: {goal.deadline}
                          </span>
                        )}
                      </div>
                    </div>
                    <Badge variant="success" className="font-mono tabular-nums">
                      {pct}%
                    </Badge>
                  </div>

                  <Progress
                    value={pct}
                    indicatorClassName="bg-emerald-500"
                    className="mt-3 h-3"
                  />

                  <div className="mt-2.5 flex items-center justify-between text-xs text-zinc-600">
                    <span>
                      Terkumpul:{' '}
                      <strong className="font-mono text-zinc-900 tabular-nums">
                        {formatRupiah(savedBigInt)}
                      </strong>
                    </span>
                    <span>
                      Target:{' '}
                      <strong className="font-mono text-zinc-900 tabular-nums">
                        {formatRupiah(targetBigInt)}
                      </strong>
                    </span>
                  </div>

                  <div className="mt-3 border-t border-zinc-100 pt-3">
                    {activeGoalId === goal.id ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <Select
                          value={contribMode}
                          onChange={(e) =>
                            setContribMode(
                              e.target.value as 'deposit' | 'withdraw',
                            )
                          }
                          aria-label="Aksi kontribusi"
                          className="w-28"
                        >
                          <option value="deposit">+ Sisihkan</option>
                          <option value="withdraw">- Tarik</option>
                        </Select>
                        <Input
                          type="text"
                          inputMode="numeric"
                          value={contribAmountString}
                          onChange={(e) =>
                            setContribAmountString(e.target.value)
                          }
                          placeholder="Nominal (Rp)"
                          className="w-28 font-mono tabular-nums"
                        />
                        <Select
                          value={contribWalletId}
                          onChange={(e) => setContribWalletId(e.target.value)}
                          aria-label="Dompet cadangan"
                          className="w-32"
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
                          onClick={() => contributeMutation.mutate(goal.id)}
                        >
                          Simpan
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setActiveGoalId(goal.id)}
                      >
                        <PiggyBank className="h-3.5 w-3.5 text-emerald-600" />
                        Sisihkan / Tarik Dana Cadangan
                        (`record_goal_contribution`)
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
