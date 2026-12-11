import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Flame,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';
import { useState } from 'react';
import {
  calculateEmergencyRunway,
  evaluateSafeToSpendSummary,
  type SafeToSpendInput,
} from '@/shared/calculations/safeToSpend';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import { formatRupiah, parseRupiahBigInt } from '@/shared/utils/currency';

interface SafeToSpendCardProps {
  metrics: SafeToSpendInput;
  essentialDailyAverage?: bigint;
  essentialHistoryDays?: number;
  hideAmounts?: boolean;
}

export function SafeToSpendCard({
  metrics,
  essentialDailyAverage = 50_000n,
  essentialHistoryDays = 0,
  hideAmounts = false,
}: SafeToSpendCardProps) {
  const [isEditingEstimate, setIsEditingEstimate] = useState(false);
  const [manualDailyString, setManualDailyString] = useState<string>(
    () => localStorage.getItem('sakuguard_manual_essential_daily') ?? '50000',
  );

  const summary = evaluateSafeToSpendSummary(metrics);
  const isSafe = summary.status === 'safe';
  const usesManualEstimate = essentialHistoryDays < 14;
  const effectiveEssentialDaily = usesManualEstimate
    ? parseRupiahBigInt(manualDailyString || '50000')
    : essentialDailyAverage;

  const runwayDays = calculateEmergencyRunway(
    metrics.liquidWallets,
    effectiveEssentialDaily > 0n ? effectiveEssentialDaily : 50_000n,
  );

  const renderMoney = (val: bigint) =>
    hideAmounts ? 'Rp •••••••' : formatRupiah(val);

  const handleSaveManualEstimate = () => {
    if (/^\d+$/.test(manualDailyString) && BigInt(manualDailyString) > 0n) {
      localStorage.setItem(
        'sakuguard_manual_essential_daily',
        manualDailyString,
      );
      setIsEditingEstimate(false);
    }
  };

  return (
    <Card
      className={`p-6 transition ${
        isSafe
          ? 'border-emerald-200/90 bg-gradient-to-br from-emerald-50/80 via-white to-white'
          : 'border-rose-200/90 bg-gradient-to-br from-rose-50/80 via-white to-white'
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Shield
              className={`h-5 w-5 ${
                isSafe ? 'text-emerald-600' : 'text-rose-600'
              }`}
            />
            <span className="text-xs font-bold tracking-wider text-zinc-600 uppercase">
              Batas Aman Belanja Harian (Safe-to-Spend)
            </span>
          </div>

          <p className="mt-3 font-mono text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl">
            {renderMoney(summary.dailyAllowance)}
            <span className="ml-2 font-sans text-sm font-normal text-zinc-500">
              / hari
            </span>
          </p>

          <p className="mt-2 text-xs text-zinc-600">
            Kas bebas nyata (<code>C = L - G - O</code>):{' '}
            <span className="font-mono font-semibold text-zinc-900">
              {renderMoney(summary.freeCash)}
            </span>{' '}
            • Sisa siklus (<code>D</code>):{' '}
            <span className="font-semibold text-zinc-900">
              {String(metrics.daysRemaining)} hari
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <Badge variant={isSafe ? 'success' : 'destructive'}>
            {isSafe ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Status: Aman
              </>
            ) : (
              <>
                <AlertTriangle className="h-3.5 w-3.5" />
                Status: Kritis / Defisit
              </>
            )}
          </Badge>

          <Badge
            variant="warning"
            title="Estimasi bertahan hidup dengan pengeluaran kebutuhan pokok (docs/03_Fitur_Perhitungan.md Bagian 5)"
          >
            <Flame className="h-3.5 w-3.5 text-amber-600" />
            Runway Darurat: {String(runwayDays)} hari
          </Badge>

          <button
            type="button"
            onClick={() => setIsEditingEstimate((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-zinc-600 hover:bg-zinc-50"
          >
            <SlidersHorizontal className="h-3 w-3" />
            {usesManualEstimate
              ? `Estimasi Manual (<14hr: ${renderMoney(effectiveEssentialDaily)}/hr)`
              : `Rata-rata Esensial (${essentialHistoryDays}hr)`}
          </button>
        </div>
      </div>

      {isEditingEstimate && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs">
          <span className="font-medium text-amber-950">
            Estimasi beban esensial harian manual (digunakan saat riwayat
            transaksi &lt; 14 hari):
          </span>
          <Input
            type="text"
            inputMode="numeric"
            value={manualDailyString}
            onChange={(e) => setManualDailyString(e.target.value)}
            className="h-8 w-32 font-mono"
          />
          <Button
            size="sm"
            variant="default"
            onClick={handleSaveManualEstimate}
          >
            Simpan Estimasi
          </Button>
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 gap-3 border-t border-zinc-200/70 pt-4 sm:grid-cols-4">
        <div>
          <span className="block text-[11px] font-medium text-zinc-500">
            Likuiditas Tersedia (L)
          </span>
          <span className="mt-0.5 block font-mono text-xs font-bold text-zinc-900">
            {renderMoney(metrics.liquidWallets)}
          </span>
        </div>

        <div>
          <span className="block text-[11px] font-medium text-zinc-500">
            Cadangan Goal Aktif (G)
          </span>
          <span className="mt-0.5 block font-mono text-xs font-bold text-zinc-900">
            {renderMoney(metrics.goalReserves)}
          </span>
        </div>

        <div>
          <span className="block text-[11px] font-medium text-zinc-500">
            Kewajiban &amp; Utang (O)
          </span>
          <span className="mt-0.5 block font-mono text-xs font-bold text-zinc-900">
            {renderMoney(metrics.upcomingObligations)}
          </span>
        </div>

        <div>
          <span className="flex items-center gap-1 text-[11px] font-medium text-zinc-500">
            <CalendarClock className="h-3 w-3" />
            {metrics.hasActiveBudget
              ? 'Sisa Plafon Budget (B)'
              : 'Mode Anggaran'}
          </span>
          <span className="mt-0.5 block font-mono text-xs font-bold text-zinc-900">
            {metrics.hasActiveBudget
              ? renderMoney(metrics.budgetRemaining)
              : 'Tanpa Plafon Kategori'}
          </span>
        </div>
      </div>
    </Card>
  );
}
