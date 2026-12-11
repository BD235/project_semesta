import type { HTMLAttributes } from 'react';
import { cn } from '@/shared/lib/utils';
import { formatRupiah } from '@/shared/utils/currency';

export interface ChartSlice {
  id: string;
  label: string;
  valueBigInt: bigint;
  color: string;
  badgeText?: string;
}

interface DonutChartSvgProps extends HTMLAttributes<HTMLDivElement> {
  slices: ChartSlice[];
  centerTitle: string;
  centerValue: string;
  hideAmounts?: boolean;
}

/**
 * Komponen grafik SVG Donut/Pie & Bar bergaya shadcn/ui Chart
 * yang beroperasi langsung di atas nilai BigInt Rupiah tanpa konversi floating-point untuk nominal uang.
 */
export function DonutChartSvg({
  slices,
  centerTitle,
  centerValue,
  hideAmounts = false,
  className,
  ...props
}: DonutChartSvgProps) {
  const total = slices.reduce((acc, s) => acc + s.valueBigInt, 0n);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;

  return (
    <div
      className={cn(
        'flex flex-col items-center gap-5 sm:flex-row sm:items-center',
        className,
      )}
      {...props}
    >
      <div className="relative flex h-38 w-38 shrink-0 items-center justify-center">
        <svg
          viewBox="0 0 140 140"
          className="h-full w-full -rotate-90 transform"
          role="img"
          aria-label={centerTitle}
        >
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="transparent"
            stroke="#f4f4f5"
            strokeWidth="16"
          />
          {total > 0n &&
            slices.map((slice) => {
              const basisPoints = Number((slice.valueBigInt * 10000n) / total);
              const fraction = basisPoints / 10000;
              const strokeDasharray = `${fraction * circumference} ${circumference}`;
              const strokeDashoffset = -cumulativePercent * circumference;
              cumulativePercent += fraction;

              return (
                <circle
                  key={slice.id}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="transparent"
                  stroke={slice.color}
                  strokeWidth="16"
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500"
                >
                  <title>{`${slice.label}: ${formatRupiah(slice.valueBigInt)}`}</title>
                </circle>
              );
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
          <span className="text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
            {centerTitle}
          </span>
          <span className="mt-0.5 font-mono text-xs font-extrabold text-zinc-900">
            {hideAmounts ? 'Rp •••••' : centerValue}
          </span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2">
        {slices.slice(0, 5).map((slice) => {
          const pct =
            total > 0n ? Number((slice.valueBigInt * 100n) / total) : 0;
          return (
            <div
              key={slice.id}
              className="flex items-center justify-between rounded-lg px-2 py-1 text-xs transition hover:bg-zinc-50"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-xs"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="font-medium text-zinc-700">{slice.label}</span>
                {slice.badgeText && (
                  <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-600">
                    {slice.badgeText}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 font-mono">
                <span className="text-[11px] text-zinc-400">{pct}%</span>
                <span className="font-semibold text-zinc-900">
                  {hideAmounts ? 'Rp •••••' : formatRupiah(slice.valueBigInt)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
