# ATURAN OPERASIONAL AI: ANTIGRAVITY CLI (SAKUGUARD V3)

Dokumen ini adalah aturan absolut (System Prompt / Context Rules) untuk agen pengembang yang menggunakan **AntiGravity CLI** dengan model **Gemini Flash** dan **Argon 4**.

## 1. Pembagian Peran Model AI (Model Specialization)

- **Gemini Flash (Cepat, Konteks 1M+):**
  - Tugas: Memindai seluruh dokumentasi proyek, scaffolding awal direktori, pembuatan komponen UI React (Tailwind/shadcn), form validation Zod, pembuatan Unit Tests, dan entitas Room Android.
  - Perhatian Khusus: Gemini Flash cenderung menggunakan tipe data default; pastikan outputnya tidak pernah menyelipkan `float`/`double` untuk uang atau mock data palsu jika skema resmi sudah ada.
- **Argon 4 (Penalaran Mendalam / Deep Reasoning):**
  - Tugas: Menulis dan men-debug skrip SQL DDL, fungsi PL/pgSQL RPC atomik, algoritma pembulatan pecahan patungan, formula Safe-to-Spend, dan algoritma rekonsiliasi sync WorkManager di Android.
  - Perhatian Khusus: Selalu minta Argon 4 memvalidasi isolasi RLS dan penanganan error rollback atomik.

## 2. Aturan Emas Keuangan (Financial Integrity Rules)

1. **Dilarang Floating Point:** Uang adalah bilangan bulat Rupiah (`bigint` di DB, `string` desimal di wire JSON/API, `BigInt` di TypeScript, `Long` di Kotlin).
2. **Dilarang Raw Write Ledger:** Klien Web dan Android DILARANG melakukan `INSERT`/`UPDATE` langsung ke tabel `transactions`, `transaction_entries`, `wallets`, dan `budgets`. Seluruh mutasi WAJIB memanggil RPC PostgreSQL.
3. **Wajib Idempoten:** Setiap request mutasi wajib membawa UUID `operation_id`. Jika operasi dengan ID yang sama dikirim ulang, server wajib mengembalikan hasil dari `mutation_receipts` tanpa menduplikasi transaksi.
4. **Composite Foreign Key:** Seluruh referensi antar-tabel bisnis wajib menyertakan `user_id` untuk memastikan isolasi kepemilikan data.

## 3. Standar Implementasi Web (Vite + TanStack SPA)

- Gunakan React + Vite SPA (bukan SSR).
- Routing wajib menggunakan TanStack Router file-based generation (`routeTree.gen.ts`).
- Data fetching menggunakan `@tanstack/react-query` v5.
- Supabase client diinisialisasi via browser SDK `@supabase/supabase-js` dengan session tersimpan di localStorage.
- Form menggunakan React Hook Form + validasi Zod.

## 4. Standar Implementasi Android

- Kotlin Coroutines & Flow. Room SQLite adalah Single Source of Truth (SSOT).
- UI Jetpack Compose Material 3 mengamati `StateFlow` dari ViewModel.
- Sinkronisasi background dieksekusi oleh WorkManager membaca tabel `outbox_operations`.

## 5. Protokol Verifikasi AntiGravity CLI

Sebelum menyatakan suatu tugas selesai, AntiGravity CLI wajib menjalankan pemeriksaan terminal berikut:
- Web: `pnpm biome check` dan `pnpm tsc --noEmit`.
- Android: `./gradlew lintDebug` atau unit test terkait.
- Database: `supabase db reset` berjalan sukses tanpa syntax error.
