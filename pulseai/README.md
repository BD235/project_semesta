# PulseAI

Deterministic index migrations for high-scale PostgreSQL. A production-grade
landing page built with SvelteKit 3, Svelte 5 runes, strict TypeScript, Drizzle
ORM, and hand-authored CSS.

## Stack

- **Runtime / package manager:** Bun 1.4
- **Framework:** SvelteKit 3 + Svelte 5 runes (`$state`, `$derived`, `$effect`, `$props`)
- **Language:** TypeScript 6, strict mode, zero `any`
- **Database:** PostgreSQL 16 + Drizzle ORM / Drizzle Kit
- **Styles:** scoped component CSS + a small global token layer. No Tailwind, no UI kit.
- **Fonts:** self-hosted Geist Variable and Geist Mono Variable (SIL OFL).

## Quick start

```bash
bun install
bun run dev
```

Open the URL printed by Vite. Production build:

```bash
bun run check
bun run test
bun run build
bun run preview
```

## Database

Copy the environment template, start a local PostgreSQL instance, apply the
generated migration, and seed the demo workload:

```bash
cp .env.example .env

docker run --rm -d \
  --name pulseai-db \
  -e POSTGRES_USER=pulse \
  -e POSTGRES_PASSWORD=pulse \
  -e POSTGRES_DB=pulseai \
  -p 5432:5432 \
  postgres:16-alpine

bun run db:migrate
bun run db:seed
```

Useful scripts:

| Script               | Purpose                                              |
| -------------------- | ---------------------------------------------------- |
| `bun run db:generate` | Generate SQL migrations from `db/schema.ts`          |
| `bun run db:migrate`  | Apply pending migrations                             |
| `bun run db:push`     | Push the schema directly in local development        |
| `bun run db:seed`     | Reset and seed the demo user, metrics, and query logs |
| `bun run db:studio`   | Open Drizzle Studio                                  |

### Schema

- `users` — plan tier, API key hash, activation state, timestamps.
- `metrics` — latency percentiles, QPS, CPU utilization, lock contention, cache
  hit rate. Composite b-tree index plus a BRIN index on `recorded_at`.
- `query_logs` — normalized fingerprint, full statement, typed `QueryPlan` JSONB,
  duration, rows examined/returned, recommendation, occurrence timestamp.
- Relational definitions expose `metrics` and `queryLogs` through Drizzle's
  `db.query` API.

The seed uses a deterministic PRNG and idempotent user upsert, so repeated runs
produce a stable dataset.

## Selvia.js

There is no published `selvia` or `selvia.js` package on the npm registry. To
avoid installing an unverifiable dependency, the required primitives live in
`src/lib/selvia.ts`:

- `cx` — conditional class composition.
- `copyText` — clipboard write with a selection fallback.
- `prefersReducedMotion` — animation capability check.
- `pointerSpotlight` — small Svelte action for the bento-card pointer highlight.

The module is dependency-free and safe to replace with a real package if one
becomes available.

## Structure

```text
db/
  client.ts          PostgreSQL pool + Drizzle client
  schema.ts          typed tables, enums, relations, indexes
  seed.ts            deterministic demo dataset
drizzle/             generated SQL migration + metadata
src/
  app.css            design tokens, global primitives, scrollbar
  app.html           document shell + font preload
  lib/
    highlight.ts     SQL / TypeScript tokenizer
    metrics.ts       lock-contention series + SVG path builders
    pricing.ts       tier data, log-scale slider, savings model
    selvia.ts        local DOM / composition helpers
    site.ts          nav + benchmark content
    components/      navbar, hero, terminal, pricing, footer
  routes/
    +layout.svelte
    +layout.ts
    +page.svelte
static/
  pulse-architecture.md
  fonts/
```

## Design and performance notes

- Midnight black `#0A0A0A`, off-white `#FAFAFA`, lime `#00FF66`.
- Glass panels use one-pixel borders, 8/12px radii, and restrained negative space.
- The hero terminal is fully keyboard-navigable with the WAI-ARIA tabs pattern.
- The lock chart pauses updates while the tab is hidden and respects
  `prefers-reduced-motion`.
- The pricing slider uses a logarithmic scale, native range input semantics, and
  a derived CPU reclaim estimate.
- Fonts are preloaded and self-hosted; no external font or analytics requests.
- Every interactive control has a visible lime focus ring.
- The site is fully prerendered via `@sveltejs/adapter-static`.

## Verification

- `bun run check` — Svelte + TypeScript diagnostics.
- `bun run test` — pricing, tokenizer, contention-model, and helper tests.
- `bun run build` — static production build in `build/`.

## License

The sample application is provided under the Apache 2.0 license. Geist fonts are
licensed under the SIL Open Font License; see `static/fonts/OFL.txt`.
