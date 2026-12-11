import type { HTMLAttributes } from 'react';
import { cn } from '@/shared/lib/utils';

export type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'destructive'
  | 'outline'
  | 'success'
  | 'warning'
  | 'critical';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  default: 'border-transparent bg-zinc-900 text-zinc-50',
  secondary: 'border-transparent bg-zinc-100 text-zinc-800',
  destructive: 'border-rose-200 bg-rose-50 text-rose-700',
  outline: 'border-zinc-200 bg-white text-zinc-700',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
  critical: 'border-orange-200 bg-orange-50 text-orange-800',
};

export function Badge({
  className,
  variant = 'default',
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors',
        BADGE_VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
