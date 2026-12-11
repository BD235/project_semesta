import { useQuery } from '@tanstack/react-query';
import type { CategorySpendItem } from '@/features/dashboard/components/CashflowChart';
import {
  aggregateDashboardMetrics,
  getDefaultDaysRemainingInMonth,
} from '@/features/dashboard/dashboardMetricsAggregator';
import { supabase } from '@/shared/lib/supabase';

export { getDefaultDaysRemainingInMonth };

export interface WalletBalanceSummary {
  id: string;
  name: string;
  kind: string;
  includeInSpendable: boolean;
  balanceBigInt: bigint;
}

export interface DashboardMetricsData {
  wallets: WalletBalanceSummary[];
  liquidWallets: bigint;
  goalReserves: bigint;
  upcomingObligations: bigint;
  budgetRemaining: bigint;
  daysRemaining: number;
  hasActiveBudget: boolean;
  totalIncome: bigint;
  totalExpense: bigint;
  essentialDailyAverage: bigint;
  essentialHistoryDays: number;
  lastRevision: number;
  categorySpends: CategorySpendItem[];
}

export function useDashboardMetrics() {
  return useQuery({
    queryKey: ['dashboard', 'wallets'],
    queryFn: async (): Promise<DashboardMetricsData> => {
      const [
        walletsResult,
        txResult,
        entriesResult,
        categoriesResult,
        goalsResult,
        goalContribResult,
        obligationsResult,
        debtsResult,
        debtPaymentsResult,
        periodsResult,
        budgetsResult,
        allocationsResult,
        syncStateResult,
      ] = await Promise.all([
        supabase
          .from('wallets')
          .select('id, name, kind, include_in_spendable')
          .is('deleted_at', null)
          .is('archived_at', null)
          .order('created_at', { ascending: true }),
        supabase
          .from('transactions')
          .select('id, occurred_at')
          .is('deleted_at', null),
        supabase
          .from('transaction_entries')
          .select(
            'transaction_id, wallet_id, category_id, amount, report_kind, report_amount',
          )
          .is('deleted_at', null),
        supabase
          .from('categories')
          .select('id, name, kind, is_essential')
          .is('deleted_at', null),
        supabase
          .from('goals')
          .select('id, status')
          .eq('status', 'active')
          .is('deleted_at', null),
        supabase
          .from('goal_contributions')
          .select('goal_id, wallet_id, amount')
          .is('deleted_at', null),
        supabase
          .from('recurring_occurrences')
          .select('expected_amount, due_date, status')
          .eq('status', 'planned')
          .is('deleted_at', null),
        supabase
          .from('debts')
          .select('id, direction, principal_amount, due_date')
          .eq('direction', 'i_owe')
          .is('deleted_at', null),
        supabase
          .from('debt_payments')
          .select('debt_id, principal_amount')
          .is('deleted_at', null),
        supabase
          .from('financial_periods')
          .select('id, start_date, end_date, status')
          .eq('status', 'open')
          .is('deleted_at', null)
          .order('start_date', { ascending: false })
          .limit(1),
        supabase
          .from('budgets')
          .select('id, period_id, category_id')
          .is('deleted_at', null),
        supabase
          .from('budget_allocations')
          .select('budget_id, amount')
          .is('deleted_at', null),
        supabase.from('sync_state').select('last_revision').limit(1),
      ]);

      if (walletsResult.error) throw walletsResult.error;
      if (entriesResult.error) throw entriesResult.error;

      return aggregateDashboardMetrics({
        wallets: walletsResult.data ?? [],
        transactions: txResult.data ?? [],
        entries: entriesResult.data ?? [],
        categories: categoriesResult.data ?? [],
        goals: goalsResult.data ?? [],
        goalContributions: goalContribResult.data ?? [],
        obligations: obligationsResult.data ?? [],
        debts: debtsResult.data ?? [],
        debtPayments: debtPaymentsResult.data ?? [],
        activePeriod: (periodsResult.data ?? [])[0],
        budgets: budgetsResult.data ?? [],
        allocations: allocationsResult.data ?? [],
        lastRevision: (syncStateResult.data ?? [])[0]?.last_revision ?? 1,
      });
    },
  });
}
