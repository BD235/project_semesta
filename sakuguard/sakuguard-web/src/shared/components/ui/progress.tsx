import type { HTMLAttributes } from 'react';
import { cn } from '@/shared/lib/utils';

export interface ProgressProps extends HTMLAttributes<HTMLDivElement> {
  value: number;
  indicatorClassName?: string;
}

export function Progress({
  value,
  className,
  indicatorClassName,
  ...props
}: ProgressProps) {
  const clamped = Math.min(Math.max(value, 0), 100);
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      className={cn(
        'relative h-2.5 w-full overflow-hidden rounded-full bg-zinc-100',
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          'h-full rounded-full bg-emerald-600 transition-all duration-300',
          indicatorClassName,
        )}
        style={{ width: `${clamped > 0 ? Math.max(clamped, 3) : 0}%` }}
      />
    </div>
  );
}
