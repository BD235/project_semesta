<script lang="ts">
  import { onMount, tick } from 'svelte';
  import {
    ArrowUpRight,
    ChevronDown,
    CircleCheck,
    CircleExclamationPoint,
    Clock3,
    LoaderCircle,
    MessageCircle,
    Send,
    ShieldCheck,
  } from '@lucide/svelte';
  import { getProductById, products } from '../lib/catalog';
  import { formatPriceWithUnit } from '../lib/format';
  import {
    ORDER_SELECT_EVENT,
    clearPendingProductSelection,
    isOrderSelectEvent,
    readPendingProductSelection,
  } from '../lib/order-events';
  import { submitOrder } from '../lib/order-service';
  import { site } from '../lib/site';
  import { cn } from '../lib/utils';
  import {
    createEmptyOrderValues,
    getFirstInvalidField,
    orderFields,
    validateField,
    validateOrder,
    type OrderErrors,
    type OrderField,
    type OrderFormValues,
  } from '../lib/validation';
  import {
    buildOrderMessage,
    buildInquiryUrl,
    buildWhatsAppUrl,
    normalizeWhatsAppNumber,
  } from '../lib/whatsapp';
  import Button from './ui/Button.svelte';
  import { buttonVariants } from './ui/button';
  import {
    errorClass,
    hintClass,
    inputClass,
    labelClass,
    selectClass,
    textareaClass,
  } from './ui/form';

  const inquiryUrl = buildInquiryUrl();

  const benefits = [
    {
      title: 'Respon cepat.',
      description: 'Tim kami membalas maksimal 1 jam kerja pada hari operasional.',
    },
    {
      title: 'Bisa minta sampel.',
      description: 'Coba empat varian 100 g sebelum memutuskan pembelian B2B.',
    },
    {
      title: 'Pendampingan resep.',
      description: 'Kalibrasi espresso dan rekomendasi profil roast untuk tim barista Anda.',
    },
  ];

  let values = $state<OrderFormValues>({
    ...createEmptyOrderValues(),
    quantity: '1',
  });
  let touched = $state<Partial<Record<OrderField, boolean>>>({});
  let attemptedSubmit = $state(false);
  let submitting = $state(false);
  let submitted = $state(false);
  let submitError = $state<string | null>(null);
  let whatsappHref = $state('');
  let formElement = $state<HTMLFormElement | null>(null);
  let successHeading = $state<HTMLHeadingElement | null>(null);

  const selectedProduct = $derived(getProductById(values.productId));
  const notesLength = $derived(values.notes.length);

  const fieldErrors = $derived.by(() => {
    const result: OrderErrors = {};

    for (const field of orderFields) {
      if (attemptedSubmit || touched[field] === true) {
        const message = validateField(field, values);

        if (message !== null) {
          result[field] = message;
        }
      }
    }

    return result;
  });

  function markTouched(field: OrderField): void {
    if (touched[field] === true) {
      return;
    }

    touched = { ...touched, [field]: true };
  }

  function applyCatalogSelection(productId: string): void {
    values = { ...values, productId };
    submitted = false;
    attemptedSubmit = false;
    touched = {};
    submitError = null;
    whatsappHref = '';
    clearPendingProductSelection();
  }

  function handleOrderSelect(event: Event): void {
    if (isOrderSelectEvent(event)) {
      applyCatalogSelection(event.detail.productId);
    }
  }

  async function handleSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();

    if (submitting) {
      return;
    }

    attemptedSubmit = true;
    submitError = null;

    const result = validateOrder(values);

    if (!result.isValid) {
      const firstInvalid = getFirstInvalidField(result.errors);
      await tick();

      if (firstInvalid !== null) {
        formElement
          ?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)
          ?.focus();
      }

      return;
    }

    const product = selectedProduct;

    if (!product) {
      submitError = 'Produk yang dipilih tidak tersedia. Silakan pilih ulang.';
      return;
    }

    submitting = true;

    try {
      await submitOrder(values);

      const message = buildOrderMessage({
        name: values.name,
        whatsapp: values.whatsapp,
        productName: product.name,
        productUnit: product.unit,
        quantity: values.quantity,
        notes: values.notes,
      });

      whatsappHref = buildWhatsAppUrl(site.whatsapp, message);
      submitted = true;
      await tick();
      successHeading?.focus();
    } catch {
      submitError =
        'Pesanan belum bisa disiapkan. Coba lagi, atau hubungi kami langsung via WhatsApp.';
    } finally {
      submitting = false;
    }
  }

  async function resetForm(): Promise<void> {
    values = { ...createEmptyOrderValues(), quantity: '1' };
    touched = {};
    attemptedSubmit = false;
    submitted = false;
    submitError = null;
    whatsappHref = '';
    await tick();
    formElement?.querySelector<HTMLInputElement>('[name="name"]')?.focus();
  }

  onMount(() => {
    document.addEventListener(ORDER_SELECT_EVENT, handleOrderSelect);

    const pending = readPendingProductSelection();

    if (pending !== null) {
      values = { ...values, productId: pending };
    }

    return () => {
      document.removeEventListener(ORDER_SELECT_EVENT, handleOrderSelect);
    };
  });
</script>

<section
  id="kontak"
  class="section scroll-mt-24"
  aria-labelledby="kontak-title"
>
  <div class="shell grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
    <div data-reveal>
      <p class="eyebrow">Pesan</p>
      <h2
        id="kontak-title"
        class="mt-5 text-3xl font-semibold leading-[1.05] tracking-[-0.04em] text-ivory sm:text-4xl lg:text-5xl"
      >
        Mulai dari satu batch yang tepat.
      </h2>
      <p class="mt-5 max-w-lg text-sm leading-7 text-muted sm:text-base sm:leading-8">
        Ceritakan kebutuhan Anda. Kami akan membantu memilih origin, profil roast, dan
        volume yang sesuai — tanpa kontrak panjang.
      </p>

      <ul class="mt-8 flex flex-col gap-5">
        {#each benefits as benefit}
          <li class="flex items-start gap-3">
            <CircleCheck class="mt-0.5 size-5 shrink-0 text-amber-bright" aria-hidden="true" />
            <p class="text-sm leading-6 text-muted">
              <span class="font-medium text-ivory">{benefit.title}</span>
              {' '}{benefit.description}
            </p>
          </li>
        {/each}
      </ul>

      <div class="mt-9 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
        <p class="text-[0.68rem] font-medium uppercase tracking-[0.18em] text-muted">
          Lebih suka langsung?
        </p>
        <a
          href={inquiryUrl}
          target="_blank"
          rel="noopener noreferrer"
          class="mt-3 flex items-center justify-between gap-4 text-sm font-medium text-ivory transition-colors hover:text-amber-bright"
        >
          <span class="flex items-center gap-2">
            <MessageCircle class="size-4 text-amber-bright" aria-hidden="true" />
            {site.whatsappDisplay}
          </span>
          <ArrowUpRight class="size-4" aria-hidden="true" />
        </a>
        <p class="mt-3 flex items-center gap-2 text-xs text-muted">
          <Clock3 class="size-3.5" aria-hidden="true" />
          {site.hours}
        </p>
      </div>

      <p class="mt-6 flex items-start gap-2 text-xs leading-5 text-muted">
        <ShieldCheck class="mt-0.5 size-4 shrink-0 text-amber-bright" aria-hidden="true" />
        Data Anda hanya digunakan untuk memproses permintaan pesanan ini.
      </p>
    </div>

    <div
      data-reveal
      class="overflow-hidden rounded-[2rem] border border-white/10 bg-ink-soft/70 shadow-2xl shadow-black/20"
    >
      {#if submitted && selectedProduct && whatsappHref}
        <div class="animate-success p-6 sm:p-10">
          <span
            class="flex size-14 items-center justify-center rounded-2xl border border-success/20 bg-success/10 text-success"
          >
            <CircleCheck class="size-7" aria-hidden="true" />
          </span>

          <p class="mt-6 text-[0.68rem] font-medium uppercase tracking-[0.18em] text-amber-bright">
            Pesanan disiapkan
          </p>
          <h3
            bind:this={successHeading}
            tabindex="-1"
            class="mt-3 text-2xl font-semibold leading-tight tracking-[-0.03em] text-ivory outline-none sm:text-3xl"
          >
            Tinggal satu langkah.
          </h3>
          <p class="mt-4 text-sm leading-7 text-muted">
            Rangkuman pesanan Anda sudah siap. Kirim melalui WhatsApp agar tim kami bisa
            mengonfirmasi stok, ongkos kirim, dan total pembayaran.
          </p>

          <dl class="mt-7 divide-y divide-white/10 border-y border-white/10">
            <div class="flex items-start justify-between gap-6 py-3">
              <dt class="text-xs text-muted">Produk</dt>
              <dd class="text-right text-sm font-medium text-ivory">
                {selectedProduct.name}
                <span class="mt-0.5 block text-xs font-normal text-muted">
                  {formatPriceWithUnit(selectedProduct.price, selectedProduct.unit)}
                </span>
              </dd>
            </div>
            <div class="flex items-start justify-between gap-6 py-3">
              <dt class="text-xs text-muted">Jumlah</dt>
              <dd class="text-right text-sm font-medium text-ivory">{values.quantity.trim()}</dd>
            </div>
            <div class="flex items-start justify-between gap-6 py-3">
              <dt class="text-xs text-muted">Nama</dt>
              <dd class="text-right text-sm font-medium text-ivory">{values.name.trim()}</dd>
            </div>
            <div class="flex items-start justify-between gap-6 py-3">
              <dt class="text-xs text-muted">WhatsApp</dt>
              <dd class="text-right text-sm font-medium text-ivory">
                {normalizeWhatsAppNumber(values.whatsapp)}
              </dd>
            </div>
            {#if values.notes.trim().length > 0}
              <div class="flex items-start justify-between gap-6 py-3">
                <dt class="text-xs text-muted">Catatan</dt>
                <dd class="max-w-[16rem] whitespace-pre-line text-right text-sm font-medium text-ivory">
                  {values.notes.trim()}
                </dd>
              </div>
            {/if}
          </dl>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            class={cn(buttonVariants({ size: 'lg' }), 'mt-7 w-full')}
          >
            <MessageCircle class="size-4" aria-hidden="true" />
            Kirim Pesanan via WhatsApp
          </a>
          <p class="mt-3 text-center text-xs leading-5 text-muted">
            WhatsApp akan terbuka dengan pesan yang sudah terisi otomatis.
          </p>

          <button
            type="button"
            onclick={() => void resetForm()}
            class="mt-4 w-full rounded-full px-4 py-2 text-xs font-medium text-muted transition-colors hover:text-ivory"
          >
            Buat pesanan lain
          </button>
        </div>
      {:else}
        <form
          bind:this={formElement}
          novalidate
          aria-describedby="order-privacy"
          onsubmit={handleSubmit}
          class="p-6 sm:p-8 lg:p-10"
        >
          <div class="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
            <h3 class="text-[0.68rem] font-medium uppercase tracking-[0.18em] text-amber-bright">
              Formulir pesanan
            </h3>
            <p class="text-xs text-muted">± 1 menit</p>
          </div>

          <div class="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <label for="order-name" class={labelClass}>Nama</label>
              <input
                id="order-name"
                name="name"
                type="text"
                autocomplete="name"
                maxlength="80"
                bind:value={values.name}
                onblur={() => markTouched('name')}
                aria-invalid={fieldErrors.name ? 'true' : undefined}
                aria-describedby={fieldErrors.name ? 'order-name-error' : undefined}
                class={inputClass}
                placeholder="Nama lengkap atau nama kafe"
              />
              {#if fieldErrors.name}
                <p id="order-name-error" class={errorClass}>
                  <CircleExclamationPoint class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {fieldErrors.name}
                </p>
              {/if}
            </div>

            <div>
              <label for="order-whatsapp" class={labelClass}>Nomor WhatsApp</label>
              <input
                id="order-whatsapp"
                name="whatsapp"
                type="tel"
                inputmode="tel"
                autocomplete="tel"
                maxlength="20"
                bind:value={values.whatsapp}
                onblur={() => markTouched('whatsapp')}
                aria-invalid={fieldErrors.whatsapp ? 'true' : undefined}
                aria-describedby={fieldErrors.whatsapp ? 'order-whatsapp-error' : undefined}
                class={inputClass}
                placeholder="0812 3456 7890"
              />
              {#if fieldErrors.whatsapp}
                <p id="order-whatsapp-error" class={errorClass}>
                  <CircleExclamationPoint class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {fieldErrors.whatsapp}
                </p>
              {:else}
                <p class={hintClass}>Format Indonesia, boleh diawali 0 atau +62.</p>
              {/if}
            </div>

            <div>
              <label for="order-product" class={labelClass}>Produk</label>
              <div class="relative">
                <select
                  id="order-product"
                  name="productId"
                  bind:value={values.productId}
                  onchange={() => markTouched('productId')}
                  aria-invalid={fieldErrors.productId ? 'true' : undefined}
                  aria-describedby={fieldErrors.productId ? 'order-product-error' : 'order-product-hint'}
                  class={selectClass}
                >
                  <option value="" disabled>Pilih produk</option>
                  {#each products as product}
                    <option value={product.id}>
                      {product.name} — {formatPriceWithUnit(product.price, product.unit)}
                    </option>
                  {/each}
                </select>
                <ChevronDown
                  class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
              </div>
              {#if fieldErrors.productId}
                <p id="order-product-error" class={errorClass}>
                  <CircleExclamationPoint class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {fieldErrors.productId}
                </p>
              {:else if selectedProduct}
                <p id="order-product-hint" class={hintClass}>
                  Harga acuan {formatPriceWithUnit(selectedProduct.price, selectedProduct.unit)}.
                </p>
              {:else}
                <p id="order-product-hint" class={hintClass}>
                  Pilih produk, atau mulai dari katalog di atas.
                </p>
              {/if}
            </div>

            <div>
              <label for="order-quantity" class={labelClass}>Jumlah</label>
              <input
                id="order-quantity"
                name="quantity"
                type="text"
                maxlength="100"
                bind:value={values.quantity}
                onblur={() => markTouched('quantity')}
                aria-invalid={fieldErrors.quantity ? 'true' : undefined}
                aria-describedby={fieldErrors.quantity ? 'order-quantity-error' : 'order-quantity-hint'}
                class={inputClass}
                placeholder="Contoh: 4 bungkus"
              />
              {#if fieldErrors.quantity}
                <p id="order-quantity-error" class={errorClass}>
                  <CircleExclamationPoint class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {fieldErrors.quantity}
                </p>
              {:else}
                <p id="order-quantity-hint" class={hintClass}>
                  Bisa dalam bungkus, kilogram, atau kebutuhan bulanan.
                </p>
              {/if}
            </div>

            <div class="sm:col-span-2">
              <div class="flex items-center justify-between gap-4">
                <label for="order-notes" class={labelClass}>Catatan</label>
                <span class="mb-2 text-[0.68rem] text-muted tabular-nums">
                  {notesLength}/500
                </span>
              </div>
              <textarea
                id="order-notes"
                name="notes"
                rows="4"
                maxlength="500"
                bind:value={values.notes}
                onblur={() => markTouched('notes')}
                aria-invalid={fieldErrors.notes ? 'true' : undefined}
                aria-describedby={fieldErrors.notes ? 'order-notes-error' : 'order-notes-hint'}
                class={textareaClass}
                placeholder="Contoh: digiling kasar untuk V60, atau kirim ke alamat kafe."
              ></textarea>
              {#if fieldErrors.notes}
                <p id="order-notes-error" class={errorClass}>
                  <CircleExclamationPoint class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {fieldErrors.notes}
                </p>
              {:else}
                <p id="order-notes-hint" class={hintClass}>
                  Opsional. Semakin detail, semakin cepat kami menyiapkan penawaran.
                </p>
              {/if}
            </div>
          </div>

          {#if submitError}
            <p
              role="alert"
              class="mt-5 flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-400/[0.06] p-3 text-xs leading-5 text-red-300"
            >
              <CircleExclamationPoint class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {submitError}
            </p>
          {/if}

          <Button
            type="submit"
            size="lg"
            class="mt-6 w-full"
            disabled={submitting}
            ariaBusy={submitting}
          >
            {#if submitting}
              <LoaderCircle class="size-4 animate-spin" aria-hidden="true" />
              Menyiapkan pesanan...
            {:else}
              <Send class="size-4" aria-hidden="true" />
              Kirim Permintaan Pesanan
            {/if}
          </Button>

          <p id="order-privacy" class="mt-4 text-center text-[0.68rem] leading-5 text-muted">
            Formulir ini menyiapkan pesan WhatsApp. Tidak ada data yang disimpan di server.
          </p>
        </form>
      {/if}
    </div>
  </div>
</section>
