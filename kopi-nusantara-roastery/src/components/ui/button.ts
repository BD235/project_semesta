import { tv, type VariantProps } from 'tailwind-variants';

export const buttonVariants = tv({
  base: [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium tracking-tight',
    'transition-[transform,opacity] duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-bright focus-visible:ring-offset-2 focus-visible:ring-offset-ink',
    'disabled:pointer-events-none disabled:opacity-50',
  ],
  variants: {
    variant: {
      primary: 'bg-amber text-ink hover:bg-amber-bright',
      secondary: 'border border-white/15 bg-white/[0.04] text-ivory hover:bg-white/[0.08]',
      ghost: 'text-muted hover:text-ivory',
      outline: 'border border-white/15 text-ivory hover:border-white/30',
    },
    size: {
      sm: 'h-10 px-4 text-sm',
      md: 'h-12 px-6 text-sm',
      lg: 'h-14 px-7 text-base',
    },
  },
  defaultVariants: {
    variant: 'primary',
    size: 'md',
  },
});

type ButtonVariantProps = VariantProps<typeof buttonVariants>;

export type ButtonVariant = NonNullable<ButtonVariantProps['variant']>;
export type ButtonSize = NonNullable<ButtonVariantProps['size']>;
