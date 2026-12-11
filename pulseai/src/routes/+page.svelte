<script lang="ts">
  import BenchmarksSection from "#lib/components/BenchmarksSection.svelte";
  import DocsSection from "#lib/components/DocsSection.svelte";
  import EngineSection from "#lib/components/EngineSection.svelte";
  import FeatureGrid from "#lib/components/features/FeatureGrid.svelte";
  import FinalCta from "#lib/components/FinalCta.svelte";
  import Hero from "#lib/components/Hero.svelte";
  import PricingCalculator from "#lib/components/PricingCalculator.svelte";
</script>

<svelte:head>
  <title>PulseAI — Postgres index migrations from real query plans</title>
  <link rel="canonical" href="https://pulseai.dev/" />
  <meta
    name="description"
    content="PulseAI reads PostgreSQL execution plans, derives the missing index, and ships concurrent Drizzle migrations. p99 drops up to 84%. No proxy, no ORM changes."
  />
  <meta name="author" content="PulseAI" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="PulseAI" />
  <meta property="og:title" content="PulseAI — Postgres index migrations from real query plans" />
  <meta
    property="og:description"
    content="Read the plan. Ship the index. Deterministic query optimization for high-scale PostgreSQL, with a read-only sidecar and a fail-closed CI gate."
  />
  <meta property="og:url" content="https://pulseai.dev/" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="PulseAI — Postgres index migrations from real query plans" />
  <meta
    name="twitter:description"
    content="Deterministic index migrations, sub-millisecond plan analysis, and a CI gate that fails closed on p99 regression."
  />
</svelte:head>

<Hero />
<FeatureGrid />
<EngineSection />
<DocsSection />
<BenchmarksSection />
<PricingCalculator />
<FinalCta />
