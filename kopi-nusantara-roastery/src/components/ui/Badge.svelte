<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../../lib/utils';

  interface Props {
    class?: string;
    children: Snippet;
  }

  let { class: className = '', children }: Props = $props();
</script>

<span
  class={cn(
    'inline-flex items-center gap-1.5 rounded-full border border-amber/25 bg-amber/10 px-3 py-1 text-[0.68rem] font-medium uppercase tracking-[0.16em] text-amber-bright',
    className,
  )}
>
  {@render children()}
</span>
