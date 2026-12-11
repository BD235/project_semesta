<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../../lib/utils';
  import {
    buttonVariants,
    type ButtonSize,
    type ButtonVariant,
  } from './button';

  interface Props {
    variant?: ButtonVariant;
    size?: ButtonSize;
    type?: 'button' | 'submit' | 'reset';
    disabled?: boolean;
    ariaLabel?: string;
    ariaBusy?: boolean;
    class?: string;
    onclick?: (event: MouseEvent) => void;
    children: Snippet;
  }

  let {
    variant = 'primary',
    size = 'md',
    type = 'button',
    disabled = false,
    ariaLabel,
    ariaBusy,
    class: className = '',
    onclick,
    children,
  }: Props = $props();
</script>

<button
  {type}
  {disabled}
  aria-label={ariaLabel}
  aria-busy={ariaBusy}
  class={cn(buttonVariants({ variant, size }), className)}
  {onclick}
>
  {@render children()}
</button>
