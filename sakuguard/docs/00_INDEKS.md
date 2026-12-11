# SakuGuard — Dokumentasi Terpadu v3

Status: Rancangan Resmi Terpadu (Revisi Opsi 2: Vite SPA + TanStack Router/Query, Supabase RPC, Email/Google OAuth, AntiGravity CLI + Gemini Flash & Argon 4). Dokumen ini adalah Single Source of Truth (SSOT) yang menggantikan seluruh draf versi sebelumnya.

## Daftar Berkas Dokumentasi

1. **01_Produk.md** — Kebutuhan produk, persona mahasiswa, scope MVP, alur onboarding, dan kriteria penerimaan.
2. **02_Database.md** — Kamus data 21 tabel, aturan integritas, composite foreign keys, exclusion constraint btree_gist, dan pencegahan bottleneck agregasi.
3. **03_Fitur_Perhitungan.md** — Aturan matematis finansial, formula safe-to-spend, algoritma pembulatan patungan, utang, goal, dan test fixtures.
4. **04_Android.md** — Arsitektur Android offline-first: Kotlin, Jetpack Compose M3, Clean MVVM, Room SSOT, Hilt, WorkManager, Biometric Keystore.
5. **05_Website.md** — Arsitektur Web Opsi 2: React + Vite SPA, TanStack Router (file-based) + TanStack Query v5, shadcn/ui, Tailwind, Supabase JS Browser Client (bebas kerumitan SSR cookie di Cloudflare Workers).
6. **06_Keamanan.md** — Kebijakan autentikasi (Email/Password + Google OAuth), Row Level Security (RLS), App Lock, enkripsi token, dan privasi data minimum.
7. **07_Alur_Pengguna.md** — Alur interaksi pengguna, navigasi, pencatatan transaksi cepat, transfer, split bill, dan resolusi konflik offline.
8. **08_Roadmap_Pengujian.md** — 4 fase tahapan eksekusi vibe coding, Definition of Done (DoD), dan matriks pengujian (pgTAP, Vitest, JUnit).
9. **09_Kontrak_Sinkronisasi.md** — Wire format RPC JSON, idempotensi mutation receipts, revision counter per-user, dan protokol push/pull outbox.
10. **10_Database.dbml** — Diagram relasional DBML 21 tabel tersinkronisasi dengan kamus data.
11. **11_Sumber_Database.md** — Referensi resmi Supabase CLI, PostgreSQL constraints, dan urutan implementasi schema-first.
12. **12_Aturan_AI_AntiGravity.md** — Panduan operasional dan system prompt khusus untuk AntiGravity CLI, Gemini Flash, dan Argon 4.
13. **13_Skema_Migrasi_SQL.md** — Panduan migrasi database dan penjelasan skrip DDL SQL.
14. **14_Kontrak_DTO_Zod_Fixtures.md** — Skema validasi Zod TypeScript, DTO kontrak bersama, dan dataset uji coba (fixtures).

## Keputusan Arsitektur Tunggal

- **Web Frontend (Opsi 2 Dipilih):** React 18/19 + Vite SPA, TanStack Router (file-based type-safe), TanStack Query v5, Tailwind CSS, shadcn/ui, Lucide Icons, React Hook Form + Zod, Recharts, `@supabase/supabase-js`. Menggunakan mode Single Page Application (SPA) murni yang dideploy ke Cloudflare Pages atau Vercel; tidak menggunakan SSR edge server untuk dashboard privat guna menghindari kendala cookie session.
- **Android Mobile:** Kotlin Coroutines & Flow, Clean Architecture + MVVM, Jetpack Compose Material 3, Room SQLite (Local SSOT), Hilt DI, WorkManager (Background Sync), BiometricPrompt + Android Keystore, Ktor Client + kotlinx.serialization, Coil Compose.
- **Backend & Database:** Supabase PostgreSQL managed schema. Seluruh mutasi finansial wajib melalui PostgreSQL RPC Functions bertransaksi atomik. Dilarang menulis langsung (raw write) ke tabel ledger dari client. RLS diaktifkan di seluruh tabel publik.
- **Autentikasi:** Supabase Auth berbasis **Email + Password** dan **Google OAuth 2.0**. Menghilangkan ketergantungan nomor HP SMS OTP wajib untuk mencegah biaya langganan provider SMS bagi mahasiswa. Nomor HP dijadikan metadata profil opsional.
- **Konvensi Mata Uang (Anti-Floating-Point Bug):**
  - Database: `bigint` (satuan Rupiah utuh, Rp1 = 1).
  - API / JSON payload: `string` desimal ("25000") untuk mencegah pemotongan presisi pada parser JSON.
  - TypeScript (Web): `BigInt` untuk kalkulasi aritmatika; `string` untuk input form/tampilan.
  - Kotlin (Android): `Long` dengan pengecekan overflow (`Math.addExact`).
- **Ledger Personal:** Menggunakan pola Header (`transactions`) dan Dampak (`transaction_entries`). Saldo dompet dihitung dari agregasi ledger (`SUM(amount)`), bukan field editable bebas.
- **Patungan (Split Bill):** Tahap awal adalah pencatatan pribadi (*personal record*) tanpa memerlukan teman menginstal aplikasi. Mendukung multi-pembayar dan pembagian rata/persentase/bobot.
- **Vibe Coding Workflow:** Menggunakan AntiGravity CLI dengan pembagian peran model AI: **Gemini Flash** untuk scanning dokumen, perancangan komponen UI, skema form, dan unit test; **Argon 4** untuk pembuatan migrasi SQL, fungsi PL/pgSQL RPC, dan algoritma rekonsiliasi sync Android.

## Hierarki Acuan

1. Database (`02_Database.md` & `13_Skema_Migrasi_SQL.md`) menetapkan tabel, constraint relasional, dan RPC atomik.
2. Perhitungan (`03_Fitur_Perhitungan.md`) menetapkan semantik pergerakan uang dan logika safe-to-spend.
3. Kontrak (`09_Kontrak_Sinkronisasi.md` & `14_Kontrak_DTO_Zod_Fixtures.md`) menetapkan format wire format antar platform.
4. Kode klien (Android & Web) wajib tunduk pada ketiga aturan di atas.
