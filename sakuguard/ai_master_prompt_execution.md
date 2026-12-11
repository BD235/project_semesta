# SAKUGUARD V3 — MASTER EXECUTION DIRECTIVE & AI PROMPT
> **Target Audience:** AI Coding Agents (AntiGravity CLI / Gemini Flash / Argon 4 / Claude Code / Cursor)  
> **Project:** SakuGuard v3 (Personal Financial Operating System for Students & Young Freelancers)  
> **Source of Truth:** Dokumen arsitektur `docs/00` s.d. `docs/14`, `ANTIGRAVITY.md`, dan folder `supabase/migrations/`.

---

## 1. BATASAN MUTLAK & LARANGAN TEKNIS (STRICT CONSTRAINTS)

AI Agent **WAJIB MEMATUHI** aturan berikut tanpa perkecualian. Pelanggaran terhadap salah satu aturan ini dianggap sebagai kegagalan tugas:

1. **LARANGAN PACKAGE MANAGER NPM/YARN:**
   - **WAJIB MENGGUNAKAN `pnpm`** untuk seluruh operasi instalasi, eksekusi skrip, dan penambahan pustaka (contoh: `pnpm add`, `pnpm dlx`, `pnpm dev`, `pnpm build`).
   - **DILARANG KERAS** menggunakan `npm`, `npx`, atau `yarn`.
2. **LARANGAN TIPE DATA PECAHAN (ZERO FLOATING-POINT):**
   - Uang adalah bilangan bulat Rupiah utuh (Rp1 = 1).
   - **Database:** `BIGINT`.
   - **Wire format / JSON API:** `string` desimal ("25000").
   - **TypeScript (Web):** `BigInt` untuk seluruh operasi kalkulasi/aritmatika; `string` untuk input form/tampilan UI.
   - **Kotlin (Android):** `Long` dengan pengecekan overflow (`Math.addExact`).
   - **DILARANG KERAS** menggunakan `float`, `double`, atau `number` untuk menyimpan atau menghitung nominal uang.
3. **LARANGAN RAW WRITE KE BUKU BESAR (NO DIRECT INSERT/UPDATE):**
   - Klien DILARANG melakukan `INSERT`, `UPDATE`, atau `DELETE` langsung ke tabel:
     - `public.transactions`
     - `public.transaction_entries`
     - `public.wallets` (saldo tidak editable)
     - `public.budgets`
   - Seluruh mutasi keuangan **WAJIB melalui RPC PostgreSQL** (`post_transaction`, `transfer_wallet`, `void_transaction`, `allocate_budget`).
4. **LARANGAN EDIT FILE GENERASI SECARA MANUAL:**
   - DILARANG mengedit `src/routeTree.gen.ts` secara manual. Berkas ini wajib dihasilkan oleh plugin `@tanstack/router-plugin/vite`.
   - DILARANG mengedit `src/shared/contracts/database.types.ts` secara manual. Berkas ini wajib dihasilkan oleh `supabase gen types`.
5. **STANDAR KEBERSIHAN KODE (CLEAN CODE & READABILITY):**
   - Kode harus modular, ditulis rapi, menggunakan indentasi 2 spasi yang konsisten, dan memiliki komentar penjelasan pada bagian logika kritis.
   - Hindari file raksasa (>250 baris). Pecah komponen menjadi sub-komponen kecil, hooks, dan utilitas murni.
   - Terapkan prinsip *Early Return* untuk menghindari *nested if-else* yang dalam.
6. **ARSITEKTUR WEB ADALAH SPA (BUKAN SSR):**
   - Website adalah Single Page Application (SPA) berbasis Vite + React + TanStack Router.
   - Autentikasi menggunakan `@supabase/supabase-js` browser client dengan sesi tersimpan di browser storage.
   - DILARANG mengimplementasikan adapter SSR Cloudflare Workers / cookie streaming yang rumit.

---

## 2. ARSITEKTUR & STACK ACUAN

- **Web Frontend:** React 18/19, Vite, TanStack Router (File-Based), TanStack Query v5, Tailwind CSS v4, shadcn/ui, Lucide Icons, React Hook Form + Zod, Recharts.
- **Database & Backend:** Supabase PostgreSQL, Row Level Security (RLS), Composite FK `(reference_id, user_id) REFERENCES parent(id, user_id)`, ekstensi `btree_gist`, PL/pgSQL RPC atomik & idempoten via `mutation_receipts`.
- **Mobile (Tahap Berikutnya):** Kotlin, Jetpack Compose Material 3, Clean Architecture MVVM, Room SQLite (Local SSOT), WorkManager, Ktor Client.

---

## 3. MASTER PLAN & URUTAN PROMPT EKSEKUSI

Eksekusikan tahapan di bawah ini secara sekuensial. Jalankan verifikasi terminal di setiap akhir langkah sebelum melangkah ke langkah berikutnya.

```
┌────────────────────────────────────────────────────────────────────────┐
│ FASE 1: Database & RPC Setup (Supabase CLI)                            │
├────────────────────────────────────────────────────────────────────────┤
│ FASE 2: Web Scaffolding & TanStack Router (Vite + Tailwind + shadcn)   │
├────────────────────────────────────────────────────────────────────────┤
│ FASE 3: Autentikasi & Guard (Supabase Client + Login/Register)         │
├────────────────────────────────────────────────────────────────────────┤
│ FASE 4: Vertical Slice Transaksi (Form Zod + RPC post_transaction)     │
├────────────────────────────────────────────────────────────────────────┤
│ FASE 5: Dashboard Finansial & Kalkulasi Safe-to-Spend (Pure BigInt)    │
└────────────────────────────────────────────────────────────────────────┘
```

---

### FASE 1: Inisialisasi Database & RPC PostgreSQL
*Model AI Disarankan:* **Argon 4**

#### Instruksi:
1. Pastikan kontainer Supabase lokal berjalan (`supabase start`).
2. Periksa bahwa berkas migrasi `supabase/migrations/0001_initial_schema.sql` dan `supabase/migrations/0002_core_rpc.sql` telah tersedia di direktori proyek.
3. Jalankan reset database lokal untuk menguji seluruh DDL, ekstensi `btree_gist`, constraint composite foreign key, dan fungsi RPC:
   ```bash
   supabase db reset
   ```
4. Generate TypeScript interface resmi dari skema database:
   ```bash
   mkdir -p sakuguard-web/src/shared/contracts
   supabase gen types typescript --local > sakuguard-web/src/shared/contracts/database.types.ts
   ```
*Verifikasi Sukses:* Terminal menyatakan `Reset complete.` dan berkas `database.types.ts` terisi penuh.

---

### FASE 2: Scaffolding Web SPA & TanStack Router
*Model AI Disarankan:* **Gemini Flash**

#### Instruksi:
1. Masuk ke direktori web atau buat proyek jika belum ada:
   ```bash
   pnpm create vite sakuguard-web --template react-ts
   cd sakuguard-web
   ```
2. Pasang pustaka menggunakan **pnpm**:
   ```bash
   pnpm add @tanstack/react-router @tanstack/react-query @supabase/supabase-js zod react-hook-form @hookform/resolvers lucide-react clsx tailwind-merge
   pnpm add -D @tanstack/router-plugin @tanstack/react-query-devtools tailwindcss @types/node
   ```
3. Konfigurasi `vite.config.ts`:
   - Tambahkan `TanStackRouterVite({ target: 'react', autoCodeSplitting: true })` sebelum plugin `react()`.
   - Setup path alias `@` merujuk ke `./src`.
4. Inisialisasi Tailwind CSS dan buat struktur direktori berikut di dalam `src/`:
   - `src/shared/{components,contracts,calculations,lib,utils}`
   - `src/features/{auth,dashboard,transactions,wallets,budgets,split-bill,debts,goals}`
   - `src/routes/`
5. Jalankan pemeriksaan build awal:
   ```bash
   pnpm build
   ```
*Verifikasi Sukses:* `pnpm build` menghasilkan kode tanpa error dan file `src/routeTree.gen.ts` tergenerate.

---

### FASE 3: Modul Autentikasi & Route Guard
*Model AI Disarankan:* **Gemini Flash**

#### Instruksi:
1. Buat modul Supabase singleton di `src/shared/lib/supabase.ts`:
   - Inisialisasi `createClient<Database>` dengan `import.meta.env.VITE_SUPABASE_URL` dan `import.meta.env.VITE_SUPABASE_ANON_KEY`.
   - Aktifkan `auth.persistSession: true`.
2. Buat file `.env.example` dan `.env.local` dengan nilai URL dan Key Supabase lokal.
3. Buat routing di `src/routes/`:
   - `src/routes/__root.tsx`: Komponen root dengan `Outlet` dan TanStack Query Provider.
   - `src/routes/login.tsx`: Form login (Email & Password) dengan opsi Google OAuth.
   - `src/routes/register.tsx`: Form pendaftaran akun baru.
   - `src/routes/_authenticated.tsx`: Layout wrapper dengan `beforeLoad` guard yang memverifikasi sesi Supabase. Jika user `null`, lemparkan `redirect({ to: '/login' })`.
   - `src/routes/_authenticated/dashboard.tsx`: Placeholder halaman beranda.
4. Uji typecheck:
   ```bash
   pnpm tsc --noEmit
   ```
*Verifikasi Sukses:* Akses halaman root tanpa sesi langsung dialihkan ke `/login`.

---

### FASE 4: Vertical Slice Transaksi & Integrasi RPC
*Model AI Disarankan:* **Gemini Flash (UI/Form) & Argon 4 (Integrasi RPC)**

#### Instruksi:
1. Buat skema validasi Zod di `src/shared/contracts/mutations.ts` berdasarkan dokumen `docs/14_Kontrak_DTO_Zod_Fixtures.md`:
   - `MoneyStringSchema`: Validasi regex `^[0-9]+$` dengan `refine(val => BigInt(val) > 0n)`.
   - `PostTransactionSchema`: Objek form input transaksi.
2. Buat komponen `QuickTransactionModal.tsx` di `src/features/transactions/components/`:
   - Form modal bersih menggunakan Tailwind dan ikon Lucide.
   - Dropdown memilih dompet (`wallets`) dan kategori (`categories`).
   - Input nominal uang (teks string) dan radio tombol jenis (`expense` / `income`).
   - Tombol submit memanggil mutasi TanStack Query:
     ```typescript
     const { data, error } = await supabase.rpc('post_transaction', {
       p_operation_id: crypto.randomUUID(),
       p_base_version: 1,
       p_wallet_id: values.walletId,
       p_category_id: values.categoryId,
       p_amount: values.amountString,
       p_report_kind: values.reportKind,
       p_occurred_at: new Date().toISOString(),
       p_note: values.note || null,
     });
     ```
   - Invalidate query key `['wallets']` dan `['transactions']` saat sukses.
3. Buat komponen tabel riwayat transaksi terkini di `src/features/transactions/components/RecentTransactionsList.tsx`.
*Verifikasi Sukses:* Mencatat pengeluaran melalui UI berhasil menyimpan data ke PostgreSQL dan saldo dompet langsung terupdate reaktif.

---

### FASE 5: Kalkulator Safe-to-Spend & Dashboard Finansial
*Model AI Disarankan:* **Argon 4**

#### Instruksi:
1. Buat fungsi murni BigInt di `src/shared/calculations/safeToSpend.ts`:
   - Baca formula deterministik dari `docs/03_Fitur_Perhitungan.md`.
   - Input:
     - `liquidWallets`: BigInt
     - `goalReserves`: BigInt
     - `upcomingObligations`: BigInt
     - `budgetRemaining`: BigInt
     - `daysRemaining`: number / bigint
     - `hasActiveBudget`: boolean
   - Hitung $C = L - G - O$. Jika $C < 0n$, kembalikan $0n$.
   - Jika $D \le 0$, kembalikan $0n$.
   - Kembalikan hasil pembagian floor BigInt: $\lfloor \max(0, \min(C, B)) / D \rfloor$.
2. Buat unit test di `src/shared/calculations/safeToSpend.test.ts` menggunakan Vitest:
   - Uji skenario data dari `docs/14_Kontrak_DTO_Zod_Fixtures.md` (kasus normal, defisit kas, dan hari terakhir siklus).
   - Jalankan:
     ```bash
     pnpm vitest run src/shared/calculations/safeToSpend.test.ts
     ```
3. Pasang kartu ringkasan Safe-to-Spend di `src/routes/_authenticated/dashboard.tsx`:
   - Tampilkan nominal harian berukuran besar (format IDR).
   - Tampilkan indikator status (Aman jika > 0, Kritis jika 0 atau defisit).
*Verifikasi Sukses:* Seluruh unit test Vitest lolos (100% passed) dan kartu dashboard menampilkan angka yang akurat.

---

## 4. PROTOKOL QUALITY GATE (SEBELUM MENYATAKAN SELESAI)

Sebelum menyelesaikan tugas atau memberikan kode akhir ke pengguna, jalankan skrip verifikasi terminal berikut:

```bash
# 1. Typecheck ketat
pnpm tsc --noEmit

# 2. Linter & Formatting
pnpm biome check .

# 3. Unit Test Vitest
pnpm vitest run

# 4. Production Build Test
pnpm build
```

Semua perintah di atas harus keluar dengan **Exit Code 0 (Zero Error)**.
