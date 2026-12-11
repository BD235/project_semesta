# 05 — Arsitektur Website (Vite + TanStack SPA)

## Keputusan Arsitektur: Mengapa Opsi 2 (Vite SPA)?

Website SakuGuard mengadopsi **Opsi 2: React + Vite Single Page Application (SPA)** dengan **TanStack Router** dan **TanStack Query v5**, menggantikan pendekatan full-stack SSR TanStack Start di Cloudflare Workers.

### Alasan Keputusan:
1. **Dashboard di Balik Login (SEO Tidak Relevan):** Seluruh fitur transaksi, saldo, dan budget adalah data privat yang mewajibkan autentikasi. Rendering di server (SSR) tidak memberikan manfaat SEO.
2. **Menghilangkan Masalah Cookie SSR di Edge:** Di lingkungan Cloudflare Workers, penanganan cookie sesi Supabase `@supabase/ssr` rentan terhadap race condition header dan streaming error. Mode SPA menggunakan client SDK resmi `@supabase/supabase-js` yang menyimpan sesi di storage browser secara stabil dan bebas masalah.
3. **Type-Safety Penuh TanStack:** Tetap menikmati seluruh keunggulan ekosistem TanStack: *file-based routing type-safe*, *search params validation*, dan *smart caching* TanStack Query.
4. **Deploy Sangat Cepat & Murah:** Hasil build berupa file statis di folder `dist/` yang dapat dideploy gratis ke Cloudflare Pages, Vercel, atau GitHub Pages.

---

## Stack Teknologi Web

- **Framework & Bundler:** React 18/19 + Vite 6+.
- **Routing:** TanStack Router (File-based route generation via `@tanstack/router-plugin`).
- **Data Fetching & Cache:** TanStack Query v5 (`@tanstack/react-query`).
- **Styling & UI:** Tailwind CSS v4, shadcn/ui, Lucide React Icons.
- **Form & Validasi:** React Hook Form + Zod (skema validasi uang & string integer).
- **Visualisasi Data:** Recharts (via komponen shadcn chart).
- **Backend SDK:** `@supabase/supabase-js` v2.
- **Testing:** Vitest + React Testing Library (RTL).
- **Package Manager & Linter:** pnpm, Biome (linter + formatter).

---

## Struktur Folder Proyek (Hybrid Vertical Slice)

```text
sakuguard-web/
├── package.json
├── pnpm-lock.yaml
├── biome.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── index.html
├── public/
└── src/
    ├── main.tsx             # Entry point, query client provider, supabase listener
    ├── router.tsx           # Inisialisasi router type-safe
    ├── routeTree.gen.ts     # Auto-generated oleh TanStack Router Vite Plugin
    ├── routes/              # Flat file-based routes
    │   ├── __root.tsx       # Root layout, notification toaster, devtools
    │   ├── index.tsx        # Landing page publik
    │   ├── login.tsx        # Halaman masuk
    │   ├── register.tsx     # Halaman pendaftaran
    │   └── _authenticated/  # Layout terproteksi (Guard sesi)
    │       ├── dashboard.tsx
    │       ├── transactions.index.tsx
    │       ├── transactions.$transactionId.tsx
    │       ├── wallets.tsx
    │       ├── categories.tsx
    │       ├── budgets.tsx
    │       ├── split-bill.index.tsx
    │       ├── split-bill.$groupId.tsx
    │       ├── debts.tsx
    │       ├── goals.tsx
    │       └── settings.tsx
    ├── features/            # Feature slices
    │   ├── auth/            # Auth forms, Supabase listener hook
    │   ├── dashboard/       # Safe-to-spend banner, balance summary widget
    │   ├── transactions/    # Quick input modal, ledger table, filters
    │   ├── wallets/         # Wallet cards, transfer dialog
    │   ├── budgets/         # Budget progress bars, allocation transfer dialog
    │   ├── split-bill/      # Share calculator, member manager
    │   └── debts/           # Debt item cards, payment modal
    └── shared/              # Shared assets across slices
        ├── components/      # UI primitives (button, dialog, input dari shadcn)
        ├── contracts/       # Zod schemas, API DTO types
        ├── calculations/    # Fungsi matematika pure BigInt (safe-to-spend, split)
        ├── lib/             # Supabase client singleton (`supabase.ts`)
        └── utils/           # Currency formatter (IDR), Date formatter
```

---

## Integrasi Supabase Client & RPC

Inisialisasi klien browser Supabase sangat bersih dan terpusat di `src/shared/lib/supabase.ts`:

```typescript
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../contracts/database.types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
```

### Mutasi Melalui RPC:
Form input transaksi tidak melakukan insert tabel langsung, melainkan mengeksekusi RPC atomik:

```typescript
const mutation = useMutation({
  mutationFn: async (payload: PostTransactionInput) => {
    const { data, error } = await supabase.rpc('post_transaction', {
      p_operation_id: crypto.randomUUID(),
      p_base_version: payload.baseVersion,
      p_wallet_id: payload.walletId,
      p_category_id: payload.categoryId,
      p_amount: payload.amountString,
      p_report_kind: payload.reportKind,
      p_occurred_at: payload.occurredAt,
      p_note: payload.note,
    });
    if (error) throw error;
    return data;
  },
  onSuccess: () => {
    // Invalidate query terkait agar dashboard dan saldo langsung terbarui
    queryClient.invalidateQueries({ queryKey: ['wallets'] });
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  },
});
```
