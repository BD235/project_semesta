import { useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { BudgetAllocationForm } from '@/features/budgets/components/BudgetAllocationForm';
import { RecurringBillsSection } from '@/features/budgets/components/RecurringBillsSection';
import {
  type BudgetHealthStatus,
  evaluateBudgetStatus,
} from '@/shared/calculations/safeToSpend';
import {
  EmptyStateCard,
  ErrorStateBanner,
  Skeleton,
} from '@/shared/components/Skeleton';
import { Badge } from '@/shared/components/ui/badge';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Progress } from '@/shared/components/ui/progress';
import { supabase } from '@/shared/lib/supabase';
import { formatRupiah, parseRupiahBigInt } from '@/shared/utils/currency';

export const Route = createFileRoute('/_authenticated/budgets')({
  component: BudgetsPage,
});

function getStatusConfig(status: BudgetHealthStatus) {
  switch (status) {
    case 'safe':
      return {
        label: 'Aman (<75%)',
        variant: 'success' as const,
        bar: 'bg-emerald-500',
      };
    case 'warning':
      return {
        label: 'Waspada (75–89%)',
        variant: 'warning' as const,
        bar: 'bg-amber-500',
      };
    case 'critical':
      return {
        label: 'Kritis (90–99%)',
        variant: 'warning' as const,
        bar: 'bg-orange-500',
      };
    case 'overspent':
      return {
        label: 'Melebihi Pagu (>=100%)',
        variant: 'destructive' as const,
        bar: 'bg-rose-600',
      };
  }
}

function BudgetsPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['budgets', 'overview'],
    queryFn: async () => {
      const [
        periodsRes,
        budgetsRes,
        allocsRes,
        entriesRes,
        catsRes,
        walletsRes,
        rulesRes,
        occRes,
      ] = await Promise.all([
        supabase
          .from('financial_periods')
          .select('*')
          .eq('status', 'open')
          .is('deleted_at', null)
          .order('start_date', { ascending: false })
          .limit(1),
        supabase.from('budgets').select('*').is('deleted_at', null),
        supabase.from('budget_allocations').select('*').is('deleted_at', null),
        supabase
          .from('transaction_entries')
          .select(
            'category_id, report_kind, report_amount, transactions!inner(occurred_at, deleted_at)',
          )
          .is('deleted_at', null)
          .is('transactions.deleted_at', null),
        supabase
          .from('categories')
          .select('id, name, kind')
          .eq('kind', 'expense')
          .is('deleted_at', null),
        supabase.from('wallets').select('id, name').is('deleted_at', null),
        supabase.from('recurring_rules').select('*').is('deleted_at', null),
        supabase
          .from('recurring_occurrences')
          .select('*')
          .is('deleted_at', null)
          .order('due_date', { ascending: true }),
      ]);

      if (periodsRes.error) throw periodsRes.error;
      if (budgetsRes.error) throw budgetsRes.error;

      return {
        activePeriod: (periodsRes.data ?? [])[0] ?? null,
        budgets: budgetsRes.data ?? [],
        allocations: allocsRes.data ?? [],
        entries: entriesRes.data ?? [],
        categories: catsRes.data ?? [],
        wallets: walletsRes.data ?? [],
        rules: rulesRes.data ?? [],
        occurrences: occRes.data ?? [],
      };
    },
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (error || !data) {
    return (
      <ErrorStateBanner
        message={
          error instanceof Error ? error.message : 'Gagal memuat anggaran'
        }
        onRetry={() => refetch()}
      />
    );
  }

  const categoryMap = new Map(data.categories.map((c) => [c.id, c.name]));
  const periodBudgets = data.activePeriod
    ? data.budgets.filter((b) => b.period_id === data.activePeriod?.id)
    : data.budgets;

  const periodStartMs = data.activePeriod
    ? new Date(`${data.activePeriod.start_date}T00:00:00Z`).getTime()
    : 0;
  const periodEndMs = data.activePeriod
    ? new Date(`${data.activePeriod.end_date}T00:00:00Z`).getTime()
    : Number.MAX_SAFE_INTEGER;

  const evaluatedBudgets = periodBudgets.map((budget) => {
    const allocated = data.allocations
      .filter((a) => a.budget_id === budget.id)
      .reduce((acc, a) => acc + parseRupiahBigInt(a.amount), 0n);

    const spent = data.entries
      .filter((e) => {
        if (
          e.category_id !== budget.category_id ||
          e.report_kind !== 'expense'
        ) {
          return false;
        }
        const txMeta = e.transactions as unknown as {
          occurred_at?: string;
        } | null;
        if (!txMeta?.occurred_at) return true;
        const ts = new Date(txMeta.occurred_at).getTime();
        return ts >= periodStartMs && ts < periodEndMs;
      })
      .reduce((acc, e) => acc + parseRupiahBigInt(e.report_amount), 0n);

    return {
      id: budget.id,
      categoryName: categoryMap.get(budget.category_id) ?? 'Kategori',
      eval: evaluateBudgetStatus(spent, allocated),
    };
  });

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Anggaran (Budget) &amp; Tagihan Berulang
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Pantau batas konsumsi per kategori dan jadwal kewajiban rutin yang
          mempengaruhi perhitungan Safe-to-Spend harian.
        </p>
      </div>

      <BudgetAllocationForm
        activePeriodId={data.activePeriod?.id}
        categories={data.categories}
      />

      {evaluatedBudgets.length === 0 ? (
        <EmptyStateCard
          title="Belum Ada Pagu Anggaran"
          description="Alokasikan plafon anggaran kategori di atas untuk memantau rasio konsumsi periode ini."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {evaluatedBudgets.map((item) => {
            const cfg = getStatusConfig(item.eval.status);
            return (
              <Card key={item.id}>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-zinc-900">
                      {item.categoryName}
                    </h3>
                    <Badge variant={cfg.variant}>
                      {cfg.label} ({item.eval.usagePercent}%)
                    </Badge>
                  </div>

                  <Progress
                    value={item.eval.usagePercent}
                    indicatorClassName={cfg.bar}
                    className="mt-3 h-3"
                  />

                  <div className="mt-3 flex items-center justify-between text-xs text-zinc-600">
                    <span>
                      Terpakai:{' '}
                      <strong className="font-mono text-zinc-900 tabular-nums">
                        {formatRupiah(item.eval.spent)}
                      </strong>
                    </span>
                    <span>
                      Pagu:{' '}
                      <strong className="font-mono text-zinc-900 tabular-nums">
                        {formatRupiah(item.eval.allocated)}
                      </strong>
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">
                    Sisa anggaran:{' '}
                    <span className="font-mono font-semibold text-zinc-800 tabular-nums">
                      {formatRupiah(item.eval.remaining)}
                    </span>
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <RecurringBillsSection
        rules={data.rules}
        occurrences={data.occurrences}
        defaultWalletId={data.wallets[0]?.id}
        defaultCategoryId={data.categories[0]?.id}
      />
    </section>
  );
}
