import { BarChart3, PieChart } from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card';
import { type ChartSlice, DonutChartSvg } from '@/shared/components/ui/chart';
import { Progress } from '@/shared/components/ui/progress';
import { formatRupiah } from '@/shared/utils/currency';

export interface CategorySpendItem {
  categoryId: string;
  categoryName: string;
  amountBigInt: bigint;
  isEssential: boolean;
}

interface CashflowChartProps {
  totalIncome: bigint;
  totalExpense: bigint;
  categorySpends: CategorySpendItem[];
  hideAmounts?: boolean;
}

const SLICE_HEX_COLORS = [
  '#10b981',
  '#6366f1',
  '#f59e0b',
  '#f43f5e',
  '#06b6d4',
  '#8b5cf6',
];

export function CashflowChart({
  totalIncome,
  totalExpense,
  categorySpends,
  hideAmounts = false,
}: CashflowChartProps) {
  const maxCashflow =
    totalIncome > totalExpense
      ? totalIncome > 0n
        ? totalIncome
        : 1n
      : totalExpense > 0n
        ? totalExpense
        : 1n;

  const incomeWidthPercent = Number((totalIncome * 100n) / maxCashflow);
  const expenseWidthPercent = Number((totalExpense * 100n) / maxCashflow);
  const netCashflow = totalIncome - totalExpense;
  const totalCategorySpend = categorySpends.reduce(
    (acc, item) => acc + item.amountBigInt,
    0n,
  );

  const renderAmount = (val: bigint) =>
    hideAmounts ? 'Rp •••••••' : formatRupiah(val);

  const chartSlices: ChartSlice[] = categorySpends.map((item, idx) => ({
    id: item.categoryId,
    label: item.categoryName,
    valueBigInt: item.amountBigInt,
    color: SLICE_HEX_COLORS[idx % SLICE_HEX_COLORS.length] ?? '#10b981',
    badgeText: item.isEssential ? 'Pokok' : undefined,
  }));

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-zinc-100 pb-3.5">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-emerald-600" />
            <CardTitle>Visualisasi Arus Kas Periode Aktif</CardTitle>
          </div>
          <Badge variant={netCashflow >= 0n ? 'success' : 'destructive'}>
            Surplus/Defisit: {renderAmount(netCashflow)}
          </Badge>
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-600">
                Total Pemasukan (Income)
              </span>
              <span className="font-mono font-bold text-emerald-600">
                +{renderAmount(totalIncome)}
              </span>
            </div>
            <Progress
              value={incomeWidthPercent}
              className="h-3"
              indicatorClassName="bg-emerald-500"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-600">
                Total Pengeluaran (Expense)
              </span>
              <span className="font-mono font-bold text-rose-600">
                -{renderAmount(totalExpense)}
              </span>
            </div>
            <Progress
              value={expenseWidthPercent}
              className="h-3"
              indicatorClassName="bg-rose-500"
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-zinc-200/60 bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-600">
            <span>Rasio Konsumsi terhadap Pemasukan</span>
            <span className="font-mono font-bold text-zinc-950">
              {totalIncome > 0n
                ? `${String((totalExpense * 100n) / totalIncome)}%`
                : '0%'}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-zinc-100 pb-3.5">
          <div className="flex items-center gap-2">
            <PieChart className="h-4 w-4 text-indigo-600" />
            <CardTitle>Proporsi Pengeluaran per Kategori</CardTitle>
          </div>
          <Badge variant="secondary">
            {categorySpends.length} kategori aktif
          </Badge>
        </CardHeader>

        <CardContent className="pt-4">
          {chartSlices.length === 0 ? (
            <div className="flex h-36 items-center justify-center text-xs text-zinc-400">
              Belum ada pengeluaran tercatat pada periode ini.
            </div>
          ) : (
            <DonutChartSvg
              slices={chartSlices}
              centerTitle="Total Beban"
              centerValue={formatRupiah(totalCategorySpend)}
              hideAmounts={hideAmounts}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
