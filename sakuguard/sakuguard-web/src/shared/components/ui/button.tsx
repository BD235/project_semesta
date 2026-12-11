import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/shared/lib/utils';

export type ButtonVariant =
  | 'default'
  | 'primary'
  | 'destructive'
  | 'outline'
  | 'secondary'
  | 'ghost'
  | 'link';

export type ButtonSize = 'default' | 'sm' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  default:
    'bg-zinc-900 text-zinc-50 shadow-2xs hover:bg-zinc-900/90 focus-visible:ring-zinc-950',
  primary:
    'bg-emerald-600 text-white shadow-2xs hover:bg-emerald-700 focus-visible:ring-emerald-600',
  destructive:
    'bg-rose-600 text-white shadow-2xs hover:bg-rose-700 focus-visible:ring-rose-600',
  outline:
    'border border-zinc-200 bg-white text-zinc-900 shadow-2xs hover:bg-zinc-100 hover:text-zinc-950',
  secondary: 'bg-zinc-100 text-zinc-900 shadow-2xs hover:bg-zinc-200/80',
  ghost: 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950',
  link: 'text-emerald-600 underline-offset-4 hover:underline',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  default: 'h-9 px-4 py-2 text-xs',
  sm: 'h-8 rounded-md px-3 text-xs',
  lg: 'h-10 rounded-lg px-6 text-sm',
  icon: 'h-8 w-8 p-0',
};

export function Button({
  className,
  variant = 'default',
  size = 'default',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    />
  );
}
