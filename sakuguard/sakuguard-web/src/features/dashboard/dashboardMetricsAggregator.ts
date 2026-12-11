import type { CategorySpendItem } from '@/features/dashboard/components/CashflowChart';
import type {
  DashboardMetricsData,
  WalletBalanceSummary,
} from '@/features/dashboard/useDashboardMetrics';
import { parseRupiahBigInt } from '@/shared/utils/currency';

export function getDefaultDaysRemainingInMonth(): number {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
  return Math.max(lastDayOfMonth - now.getDate() + 1, 1);
}

export interface RawDashboardQueryInputs {
  wallets: Array<{
    id: string;
    name: string;
    kind: string;
    include_in_spendable: boolean;
  }>;
  transactions: Array<{ id: string; occurred_at: string }>;
  entries: Array<{
    transaction_id: string;
    wallet_id: string | null;
    category_id: string | null;
    amount: number | string;
    report_kind: string;
    report_amount: number | string;
  }>;
  categories: Array<{
    id: string;
    name: string;
    kind: string;
    is_essential: boolean;
  }>;
  goals: Array<{ id: string; status: string }>;
  goalContributions: Array<{
    goal_id: string;
    wallet_id: string;
    amount: number | string;
  }>;
  obligations: Array<{
    expected_amount: number | string;
    due_date: string;
    status: string;
  }>;
  debts: Array<{
    id: string;
    direction: string;
    principal_amount: number | string;
    due_date: string | null;
  }>;
  debtPayments: Array<{ debt_id: string; principal_amount: number | string }>;
  activePeriod?: {
    id: string;
    start_date: string;
    end_date: string;
    status: string;
  };
  budgets: Array<{ id: string; period_id: string; category_id: string }>;
  allocations: Array<{ budget_id: string; amount: number | string }>;
  lastRevision: number;
}

export function aggregateDashboardMetrics(
  raw: RawDashboardQueryInputs,
): DashboardMetricsData {
  const txDateMap = new Map(raw.transactions.map((t) => [t.id, t.occurred_at]));

  let earliestTxMs = Date.now();
  for (const tx of raw.transactions) {
    const ms = new Date(tx.occurred_at).getTime();
    if (!Number.isNaN(ms) && ms < earliestTxMs) earliestTxMs = ms;
  }
  const essentialHistoryDays =
    raw.transactions.length > 0
      ? Math.max(
          1,
          Math.ceil((Date.now() - earliestTxMs) / (1000 * 60 * 60 * 24)),
        )
      : 0;

  const categoryMap = new Map(raw.categories.map((c) => [c.id, c]));
  const balanceByWallet = new Map<string, bigint>();
  let totalIncome = 0n;
  let totalExpense = 0n;
  let totalEssentialExpense = 0n;
  const spendByCategory = new Map<string, bigint>();

  for (const entry of raw.entries) {
    if (entry.wallet_id) {
      const current = balanceByWallet.get(entry.wallet_id) ?? 0n;
      balanceByWallet.set(
        entry.wallet_id,
        current + parseRupiahBigInt(entry.amount),
      );
    }

    const occurredAt = txDateMap.get(entry.transaction_id);
    const occurredDate = occurredAt ? occurredAt.slice(0, 10) : null;
    const inActivePeriod =
      !raw.activePeriod ||
      !occurredDate ||
      (occurredDate >= raw.activePeriod.start_date &&
        occurredDate < raw.activePeriod.end_date);

    const repAmt = parseRupiahBigInt(entry.report_amount);
    if (entry.report_kind === 'income' && inActivePeriod) {
      totalIncome += repAmt;
    } else if (entry.report_kind === 'expense' && inActivePeriod) {
      totalExpense += repAmt;
      if (entry.category_id) {
        const prevCat = spendByCategory.get(entry.category_id) ?? 0n;
        spendByCategory.set(entry.category_id, prevCat + repAmt);
        if (categoryMap.get(entry.category_id)?.is_essential) {
          totalEssentialExpense += repAmt;
        }
      }
    }
  }

  const categorySpends: CategorySpendItem[] = Array.from(
    spendByCategory.entries(),
  )
    .map(([categoryId, amountBigInt]) => {
      const meta = categoryMap.get(categoryId);
      return {
        categoryId,
        categoryName: meta?.name ?? 'Kategori',
        amountBigInt,
        isEssential: meta?.is_essential ?? false,
      };
    })
    .sort((a, b) =>
      b.amountBigInt > a.amountBigInt
        ? 1
        : b.amountBigInt < a.amountBigInt
          ? -1
          : 0,
    );

  const wallets: WalletBalanceSummary[] = raw.wallets.map((w) => ({
    id: w.id,
    name: w.name,
    kind: w.kind,
    includeInSpendable: w.include_in_spendable,
    balanceBigInt: balanceByWallet.get(w.id) ?? 0n,
  }));

  const spendableWalletIds = new Set(
    wallets.filter((w) => w.includeInSpendable).map((w) => w.id),
  );
  const liquidWallets = wallets.reduce(
    (acc, w) => (w.includeInSpendable ? acc + w.balanceBigInt : acc),
    0n,
  );

  const activeGoalIds = new Set(raw.goals.map((g) => g.id));
  const goalReserves = raw.goalContributions.reduce(
    (acc, item) =>
      activeGoalIds.has(item.goal_id) && spendableWalletIds.has(item.wallet_id)
        ? acc + parseRupiahBigInt(item.amount)
        : acc,
    0n,
  );

  const recurringObligations = raw.obligations.reduce((acc, item) => {
    if (raw.activePeriod && item.due_date >= raw.activePeriod.end_date) {
      return acc;
    }
    return acc + parseRupiahBigInt(item.expected_amount);
  }, 0n);

  const paidByDebt = new Map<string, bigint>();
  for (const p of raw.debtPayments) {
    const prev = paidByDebt.get(p.debt_id) ?? 0n;
    paidByDebt.set(p.debt_id, prev + parseRupiahBigInt(p.principal_amount));
  }

  const debtObligations = raw.debts.reduce((acc, d) => {
    if (
      raw.activePeriod &&
      d.due_date &&
      d.due_date >= raw.activePeriod.end_date
    ) {
      return acc;
    }
    const rem =
      parseRupiahBigInt(d.principal_amount) - (paidByDebt.get(d.id) ?? 0n);
    return rem > 0n ? acc + rem : acc;
  }, 0n);

  let daysRemaining = getDefaultDaysRemainingInMonth();
  if (raw.activePeriod) {
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);
    const endDateMidnight = new Date(`${raw.activePeriod.end_date}T00:00:00`);
    const diffDays = Math.floor(
      (endDateMidnight.getTime() - todayMidnight.getTime()) /
        (1000 * 60 * 60 * 24),
    );
    daysRemaining = Math.max(diffDays, 1);
  }

  const periodBudgets = raw.activePeriod
    ? raw.budgets.filter((b) => b.period_id === raw.activePeriod?.id)
    : [];
  let budgetRemaining = 0n;
  for (const budget of periodBudgets) {
    const allocated = raw.allocations
      .filter((a) => a.budget_id === budget.id)
      .reduce((acc, a) => acc + parseRupiahBigInt(a.amount), 0n);
    const rem = allocated - (spendByCategory.get(budget.category_id) ?? 0n);
    if (rem > 0n) budgetRemaining += rem;
  }

  const divisorDays = BigInt(Math.max(essentialHistoryDays, 1));
  const essentialDailyAverage =
    totalEssentialExpense > 0n ? totalEssentialExpense / divisorDays : 50_000n;

  return {
    wallets,
    liquidWallets,
    goalReserves: goalReserves > 0n ? goalReserves : 0n,
    upcomingObligations: recurringObligations + debtObligations,
    budgetRemaining,
    daysRemaining,
    hasActiveBudget: periodBudgets.length > 0,
    totalIncome,
    totalExpense,
    essentialDailyAverage:
      essentialDailyAverage > 0n ? essentialDailyAverage : 50_000n,
    essentialHistoryDays,
    lastRevision: raw.lastRevision,
    categorySpends,
  };
}
