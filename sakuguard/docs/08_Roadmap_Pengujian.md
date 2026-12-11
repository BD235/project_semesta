# 08 — Roadmap dan Pengujian (Vibe Coding Sprints)

## Rencana Eksekusi Bertahap (Sprint Roadmap)

Roadmap ini dirancang khusus untuk alur kerja **Vibe Coding** dengan AntiGravity CLI, Gemini Flash, dan Argon 4 agar pengembangan berjalan teratur tanpa terjebak *refactoring loop*:

```
┌────────────────────────────────────────────────────────────────────────┐
│ SPRINT 1 (FONDASI): Database Migrasi, Ekstensi & RPC Atomik (Argon 4)  │
├────────────────────────────────────────────────────────────────────────┤
│ SPRINT 2 (WEB MVP): React + Vite SPA, Auth & Ledger Form (Gemini Flash)│
├────────────────────────────────────────────────────────────────────────┤
│ SPRINT 3 (MOBILE): Android Kotlin, Room SSOT & Outbox Sync (Kolaborasi)│
├────────────────────────────────────────────────────────────────────────┤
│ SPRINT 4 (FITUR): Safe-to-Spend, Split Bill, Utang & Goals             │
└────────────────────────────────────────────────────────────────────────┘
```

### Sprint 1: Fondasi Database & Logika RPC (Fokus: Argon 4)
- Eksekusi file migrasi `0001_initial_schema.sql` di Supabase lokal (`supabase start`).
- Implementasi fungsi RPC inti di `0002_core_rpc.sql` (`post_transaction`, `transfer_wallet`, `void_transaction`).
- Penulisan tes pgTAP untuk memverifikasi isolasi RLS dua akun dan penolakan transaksi duplikat idempoten.

### Sprint 2: Web Frontend SPA (Fokus: Gemini Flash)
- Inisialisasi Vite + React + TanStack Router + TanStack Query + Tailwind + shadcn/ui.
- Setup klien Supabase browser dan listener status autentikasi (Email & Google).
- Halaman Onboarding, Dashboard, dan Form Pencatatan Transaksi cepat.
- Uji integrasi end-to-end form mutasi memanggil RPC dan mengupdate cache query.

### Sprint 3: Android Client Offline-First (Kolaborasi Gemini Flash & Argon 4)
- Setup project Android: Hilt, Room DB, Ktor client.
- Pembuatan DAO Room dan tabel `outbox_operations`.
- Implementasi `SyncWorker` menggunakan WorkManager.
- Pengujian skenario offline: catat transaksi saat mode pesawat, nyalakan koneksi, dan verifikasi sinkronisasi otomatis ke server.

### Sprint 4: Modul Finansial Lanjutan & Hardening
- Implementasi modul kalkulasi Safe-to-Spend di Web dan Android.
- Modul pembagian patungan (Split Bill) dengan uji pembulatan ganjil.
- Pengaturan App Lock lokal (PIN & Biometrik).
- Verifikasi fitur ekspor data CSV dengan sanitasi formula injection.

---

## Matriks Pengujian Terotomasi

| Level | Lingkup Pengujian | Tooling | Target Lolos |
|---|---|---|---|
| **Database** | RLS policy, composite FK constraint, idempotensi RPC, atomic rollback | pgTAP / Supabase Test Runner | 100% lulus pada skenario 2 user berbeda |
| **Kalkulasi** | Safe-to-spend, split remainder, debt balance, rounding rupiah | Vitest (TS) / JUnit 5 (Kotlin) | Uji dengan fixture JSON yang sama di kedua bahasa |
| **Komponen UI** | Form validation Zod, keypad input, empty/error state | Vitest + React Testing Library | Bebas render crash & form submission teruji |
| **Offline Sync** | Pembuatan outbox lokal, retry backoff, ACK receipt handling | Android Robolectric / Instrumentation Test | Data lokal tidak terhapus saat koneksi putus |
| **Build & Deploy** | Typecheck strict, linting, packaging | `tsc --noEmit`, `biome check`, `./gradlew lint` | Zero error, zero type warning |
