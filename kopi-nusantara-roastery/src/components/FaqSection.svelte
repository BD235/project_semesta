<script lang="ts">
  import { Accordion } from 'bits-ui';
  import { ChevronDown, Clock3, MessageCircle } from '@lucide/svelte';
  import { faqs } from '../lib/faq';
  import { site } from '../lib/site';
  import { buildInquiryUrl } from '../lib/whatsapp';
  import { buttonVariants } from './ui/button';

  const inquiryUrl = buildInquiryUrl();
</script>

<section
  id="faq"
  data-reveal
  class="section scroll-mt-24"
  aria-labelledby="faq-title"
>
  <div class="shell grid gap-12 lg:grid-cols-12">
    <div class="lg:col-span-4">
      <div class="lg:sticky lg:top-28">
        <p class="eyebrow">FAQ</p>
        <h2
          id="faq-title"
          class="mt-5 text-3xl font-semibold leading-[1.05] tracking-[-0.04em] text-ivory sm:text-4xl lg:text-5xl"
        >
          Pertanyaan yang sering muncul.
        </h2>
        <p class="mt-5 text-sm leading-7 text-muted">
          Belum menemukan jawabannya? Tim kami siap membantu memilih lot yang tepat untuk
          menu dan kapasitas kafe Anda.
        </p>

        <a
          href={inquiryUrl}
          target="_blank"
          rel="noopener noreferrer"
          class={buttonVariants({ variant: 'secondary', size: 'md', class: 'mt-7' })}
        >
          <MessageCircle class="size-4" aria-hidden="true" />
          Tanya via WhatsApp
        </a>

        <div class="mt-8 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
          <Clock3 class="mt-0.5 size-4 shrink-0 text-amber-bright" aria-hidden="true" />
          <div>
            <p class="text-xs font-medium text-ivory">Jam operasional</p>
            <p class="mt-1 text-xs leading-5 text-muted">{site.hours}</p>
          </div>
        </div>
      </div>
    </div>

    <div class="lg:col-span-8">
      <div class="rounded-[2rem] border border-white/10 bg-white/[0.02] px-5 sm:px-8">
        <Accordion.Root type="single" class="divide-y divide-white/10">
          {#each faqs as faq}
            <Accordion.Item value={faq.id} class="group">
              <Accordion.Header level={3} class="m-0">
                <Accordion.Trigger
                  id={`faq-trigger-${faq.id}`}
                  aria-controls={`faq-panel-${faq.id}`}
                  class="flex w-full items-center justify-between gap-6 py-5 text-left text-base font-medium tracking-[-0.015em] text-ivory transition-colors duration-200 hover:text-amber-bright sm:py-6"
                >
                  <span>{faq.question}</span>
                  <span
                    class="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-muted transition-[transform,color,border-color] duration-300 group-data-[state=open]:rotate-180 group-data-[state=open]:border-amber/30 group-data-[state=open]:text-amber-bright"
                  >
                    <ChevronDown class="size-4" aria-hidden="true" />
                  </span>
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content
                id={`faq-panel-${faq.id}`}
                aria-labelledby={`faq-trigger-${faq.id}`}
                forceMount={false}
                class="animate-rise-soft overflow-hidden"
              >
                <p class="max-w-2xl pb-5 pr-10 text-sm leading-7 text-muted sm:pb-6">
                  {faq.answer}
                </p>
              </Accordion.Content>
            </Accordion.Item>
          {/each}
        </Accordion.Root>
      </div>
    </div>
  </div>
</section>
