<script lang="ts">
  import { ArrowRight, Coffee } from '@lucide/svelte';
  import {
    catalogFilters,
    filterProducts,
    type CatalogFilter,
  } from '../lib/catalog';
  import type { CatalogItem } from '../lib/catalog-view';
  import { formatPriceWithUnit } from '../lib/format';
  import { prefersReducedMotion } from '../lib/motion';
  import { publishProductSelection } from '../lib/order-events';
  import { cn } from '../lib/utils';
  import Badge from './ui/Badge.svelte';
  import Button from './ui/Button.svelte';

  interface Props {
    items: CatalogItem[];
  }

  let { items }: Props = $props();

  let activeFilter = $state<CatalogFilter>('semua');
  let statusMessage = $state('');

  const visibleItems = $derived(filterProducts(items, activeFilter));

  function selectFilter(filter: CatalogFilter): void {
    activeFilter = filter;
  }

  function selectProduct(product: CatalogItem): void {
    publishProductSelection(product.id);
    statusMessage = `${product.name} dipilih. Formulir pesanan sudah diperbarui.`;

    document.getElementById('kontak')?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    });
  }
</script>

<section id="katalog" class="section scroll-mt-24" aria-labelledby="katalog-title">
  <div class="shell">
    <div
      data-reveal
      class="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between"
    >
      <div class="max-w-2xl">
        <p class="eyebrow">Katalog</p>
        <h2
          id="katalog-title"
          class="mt-5 text-3xl font-semibold leading-[1.05] tracking-[-0.04em] text-ivory sm:text-4xl lg:text-5xl"
        >
          Enam pilihan. Satu standar.
        </h2>
        <p class="mt-5 max-w-xl text-sm leading-7 text-muted sm:text-base sm:leading-8">
          Pilih single origin untuk menu manual brew, atau paket bisnis untuk kebutuhan
          harian kafe. Semua lot melalui blind cupping sebelum masuk katalog.
        </p>
      </div>

      <div
        class="flex flex-wrap gap-2"
        role="group"
        aria-label="Filter katalog"
      >
        {#each catalogFilters as filter}
          <button
            type="button"
            aria-pressed={activeFilter === filter.id}
            onclick={() => selectFilter(filter.id)}
            class={cn(
              'rounded-full border px-4 py-2 text-xs font-medium tracking-tight transition-[color,background-color,border-color] duration-200',
              activeFilter === filter.id
                ? 'border-ivory bg-ivory text-ink'
                : 'border-white/10 bg-white/[0.02] text-muted hover:border-white/25 hover:text-ivory',
            )}
          >
            {filter.label}
          </button>
        {/each}
      </div>
    </div>

    <div class="mt-12 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {#each visibleItems as product (product.id)}
        <article
          class="group flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.02] transition-[transform,border-color] duration-300 ease-out hover:-translate-y-1 hover:border-white/20"
        >
          <div class="relative aspect-[4/3] overflow-hidden bg-ink-soft">
            <img
              src={product.image.src}
              alt={product.imageAlt}
              width={product.image.width}
              height={product.image.height}
              loading="lazy"
              decoding="async"
              class="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
            <div
              class="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/5 to-transparent"
              aria-hidden="true"
            >
            </div>

            <div class="absolute inset-x-4 top-4 flex items-start justify-between gap-3">
              {#if product.badge}
                <Badge>{product.badge}</Badge>
              {:else}
                <span aria-hidden="true"></span>
              {/if}

              <span
                class="rounded-full border border-white/15 bg-ink/55 px-2.5 py-1 text-[0.65rem] text-ivory backdrop-blur-md"
              >
                {product.roast}
              </span>
            </div>

            <p class="absolute bottom-4 left-4 text-xs text-ivory/80">
              {product.origin}
            </p>
          </div>

          <div class="flex flex-1 flex-col p-5 sm:p-6">
            <h3 class="text-lg font-semibold leading-tight tracking-[-0.025em] text-ivory">
              {product.name}
            </h3>
            <p class="mt-3 text-sm leading-6 text-muted">{product.description}</p>

            <ul class="mt-4 flex flex-wrap gap-1.5" aria-label="Catatan rasa">
              {#each product.notes as note}
                <li
                  class="rounded-full border border-white/10 px-2.5 py-1 text-[0.65rem] text-zinc-400"
                >
                  {note}
                </li>
              {/each}
            </ul>

            <div class="mt-auto flex flex-col gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p class="text-sm font-semibold tracking-tight text-ivory">
                {formatPriceWithUnit(product.price, product.unit)}
              </p>
              <Button
                size="sm"
                class="w-full sm:w-auto"
                ariaLabel={`Pilih ${product.name} dan isi formulir pesanan`}
                onclick={() => selectProduct(product)}
              >
                Pilih &amp; Pesan
                <ArrowRight class="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </article>
      {/each}
    </div>

    <div class="mt-6 flex flex-col gap-3 text-xs leading-6 text-muted sm:flex-row sm:items-center sm:justify-between">
      <p class="flex items-center gap-2">
        <Coffee class="size-4 text-amber-bright" aria-hidden="true" />
        Harga belum termasuk ongkos kirim. Pengiriman dihitung saat konfirmasi.
      </p>
      <p>Butuh volume lebih besar? Mulai dari 20 kg.</p>
    </div>

    <p class="sr-only" role="status" aria-live="polite">{statusMessage}</p>
  </div>
</section>
