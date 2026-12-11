<script lang="ts">
  import { ChevronLeft, ChevronRight, Quote, Star } from '@lucide/svelte';
  import { testimonials } from '../lib/testimonials';
  import { cn } from '../lib/utils';

  let activeIndex = $state(0);
  const total = testimonials.length;
  const activeTestimonial = $derived(testimonials[activeIndex] ?? null);

  function goTo(index: number): void {
    activeIndex = (index + total) % total;
  }

  function previous(): void {
    goTo(activeIndex - 1);
  }

  function next(): void {
    goTo(activeIndex + 1);
  }
</script>

<section
  id="testimoni"
  data-reveal
  class="section scroll-mt-24"
  aria-labelledby="testimoni-title"
>
  <div class="shell">
    <div class="grid gap-8 lg:grid-cols-12 lg:items-end">
      <div class="lg:col-span-7">
        <p class="eyebrow">Testimoni</p>
        <h2
          id="testimoni-title"
          class="mt-5 max-w-2xl text-3xl font-semibold leading-[1.05] tracking-[-0.04em] text-ivory sm:text-4xl lg:text-5xl"
        >
          Rasa yang diingat, <span class="text-amber-bright">hubungan yang dijaga.</span>
        </h2>
      </div>

      <div class="lg:col-span-5 lg:justify-self-end">
        <div class="inline-flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4">
          <p class="text-3xl font-semibold tracking-[-0.04em] text-ivory tabular-nums">
            4.9<span class="text-base font-normal text-muted">/5</span>
          </p>
          <div class="h-8 w-px bg-white/10" aria-hidden="true"></div>
          <div>
            <div class="flex items-center gap-0.5" aria-hidden="true">
              {#each [1, 2, 3, 4, 5] as star}
                <Star class="size-3.5 fill-amber-bright text-amber-bright" />
              {/each}
            </div>
            <p class="mt-1 text-xs text-muted">Dari 120+ ulasan mitra</p>
          </div>
        </div>
      </div>
    </div>

    <div
      class="mt-12 overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-white/[0.05] to-white/[0.01]"
      role="group"
      aria-roledescription="carousel"
      aria-label="Testimoni mitra Kopi Nusantara"
    >
      {#if activeTestimonial}
        <div class="grid lg:grid-cols-[1fr_18rem]">
          <div class="relative p-7 sm:p-10 lg:p-14">
            <Quote
              class="absolute right-8 top-8 size-16 text-white/[0.04]"
              aria-hidden="true"
            />

            <div
              class="relative min-h-[15rem] sm:min-h-[13rem]"
              aria-live="polite"
              aria-atomic="true"
            >
              {#key activeIndex}
                <div class="animate-rise-soft">
                  <div class="flex items-center gap-1" aria-label="Rating 5 dari 5">
                    {#each [1, 2, 3, 4, 5] as star}
                      <Star class="size-4 fill-amber-bright text-amber-bright" aria-hidden="true" />
                    {/each}
                  </div>

                  <blockquote
                    class="mt-6 max-w-3xl text-xl font-medium leading-[1.45] tracking-[-0.025em] text-ivory sm:text-2xl lg:text-[1.75rem]"
                  >
                    “{activeTestimonial.quote}”
                  </blockquote>

                  <div class="mt-8 flex items-center gap-3">
                    <span
                      class="flex size-11 items-center justify-center rounded-full border border-amber/20 bg-amber/10 text-sm font-semibold text-amber-bright"
                      aria-hidden="true"
                    >
                      {activeTestimonial.initials}
                    </span>
                    <div>
                      <p class="text-sm font-medium text-ivory">{activeTestimonial.name}</p>
                      <p class="mt-0.5 text-xs text-muted">
                        {activeTestimonial.role} · {activeTestimonial.location}
                      </p>
                    </div>
                  </div>
                </div>
              {/key}
            </div>
          </div>

          <div class="flex items-center justify-between gap-6 border-t border-white/10 p-6 lg:flex-col lg:items-stretch lg:border-l lg:border-t-0 lg:p-8">
            <div>
              <p class="text-[0.65rem] font-medium uppercase tracking-[0.18em] text-muted">
                Testimoni
              </p>
              <p class="mt-2 text-3xl font-semibold tracking-[-0.04em] text-ivory tabular-nums">
                {String(activeIndex + 1).padStart(2, '0')}
                <span class="text-base font-normal text-muted">
                  / {String(total).padStart(2, '0')}
                </span>
              </p>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                onclick={previous}
                aria-label="Testimoni sebelumnya"
                class="flex size-11 items-center justify-center rounded-full border border-white/10 text-muted transition-[color,border-color,transform] duration-200 hover:-translate-x-0.5 hover:border-white/30 hover:text-ivory"
              >
                <ChevronLeft class="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onclick={next}
                aria-label="Testimoni berikutnya"
                class="flex size-11 items-center justify-center rounded-full border border-white/10 text-muted transition-[color,border-color,transform] duration-200 hover:translate-x-0.5 hover:border-white/30 hover:text-ivory"
              >
                <ChevronRight class="size-4" aria-hidden="true" />
              </button>
            </div>

            <div class="hidden gap-1.5 lg:flex" role="group" aria-label="Pilih testimoni">
              {#each testimonials as testimonial, index}
                <button
                  type="button"
                  onclick={() => goTo(index)}
                  aria-label={`Lihat testimoni ${index + 1}: ${testimonial.name}`}
                  aria-pressed={index === activeIndex}
                  class={cn(
                    'h-1.5 rounded-full transition-[width,background-color] duration-300',
                    index === activeIndex
                      ? 'w-8 bg-amber-bright'
                      : 'w-3 bg-white/20 hover:bg-white/40',
                  )}
                ></button>
              {/each}
            </div>
          </div>
        </div>
      {/if}
    </div>

    <div class="mt-4 flex items-center justify-between px-1 text-[0.68rem] text-muted lg:hidden">
      <p>Geser dengan tombol panah.</p>
      <div class="flex gap-1.5" role="group" aria-label="Pilih testimoni">
        {#each testimonials as testimonial, index}
          <button
            type="button"
            onclick={() => goTo(index)}
            aria-label={`Lihat testimoni ${index + 1}: ${testimonial.name}`}
            aria-pressed={index === activeIndex}
            class={cn(
              'h-1.5 rounded-full transition-[width,background-color] duration-300',
              index === activeIndex ? 'w-6 bg-amber-bright' : 'w-2 bg-white/20',
            )}
          ></button>
        {/each}
      </div>
    </div>
  </div>
</section>
