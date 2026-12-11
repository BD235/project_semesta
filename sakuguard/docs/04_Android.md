# 04 — Arsitektur Android (Offline-First)

## Stack Teknologi

- **Bahasa & Runtime:** Kotlin 2.0+, Coroutines, Kotlin Flow.
- **Arsitektur:** Clean Architecture + MVVM, Unidirectional Data Flow (UDF).
- **UI Toolkit:** Jetpack Compose dengan Material 3 (token desain Zinc/Slate, tanpa shadow berlebih).
- **Penyimpanan Lokal (SSOT):** Room SQLite Database.
- **Dependency Injection:** Hilt.
- **Background Sync:** WorkManager dengan constraint jaringan terhubung.
- **Keamanan:** BiometricPrompt + Android Keystore (MasterKey untuk penyimpanan token sesi).
- **HTTP Client:** Ktor Client + kotlinx.serialization.
- **Image Loading:** Coil Compose.

---

## Struktur Folder Modular (Single Module Modularized Packages)

```text
app/src/main/java/com/sakuguard/
├── core/
│   ├── model/         # Domain model, Value objects (Money Long), Result wrapper
│   ├── database/      # Room DB, DAO, Entities, Room Migrations, Outbox entity
│   ├── network/       # Ktor client engine, Supabase REST DTO, RPC caller
│   ├── security/      # Android Keystore, Biometric auth helper, Token vault
│   ├── sync/          # SyncWorker, Outbox reconciler, Conflict resolver
│   └── designsystem/  # Token warna Zinc, Tipografi Geist/Inter, Komponen UI M3
└── feature/
    ├── auth/          # Login, Register, Google Sign-in launcher
    ├── onboarding/    # Setup profil, dompet awal, siklus anggaran
    ├── dashboard/     # Ringkasan saldo, safe-to-spend card, transaksi terkini
    ├── transactions/  # Form catat cepat, detail, list filter
    ├── wallets/       # Manajemen dompet, form transfer antar-dompet
    ├── categories/    # Pengaturan kategori & subkategori
    ├── budgets/       # Plafon anggaran & status konsumsi
    ├── splitbill/     # Pembuatan grup, kalkulator pembagian, pencatatan pelunasan
    ├── debts/         # Buku utang-piutang & form pembayaran cicilan
    ├── goals/         # Target tabungan & reservasi saldo
    └── settings/      # Kunci aplikasi (PIN/Fingerprint), ekspor data
```

---

## Pola Alur Data (Unidirectional Data Flow & SSOT)

```
[User Action] ──► [ViewModel] ──► [UseCase] ──► [Repository]
                                                     │
                             ┌───────────────────────┴───────────────────────┐
                             ▼                                               ▼
                   [Simpan ke Room DB]                           [Catat ke Tabel Outbox]
                             │                                               │
                             ▼                                               ▼
                      [Room Flow]                                    [WorkManager Sync]
                             │                                               │
                             ▼                                               ▼
                     [UI StateFlow]                                   [Ktor HTTP RPC]
                             │                                               │
                             ▼                                               ▼
                    [Compose Re-render]                           [Update ACK ke Room]
```

1. **Room adalah Satu-Satunya Sumber Kebenaran (SSOT):** UI tidak pernah membaca data langsung dari network. Semua hasil fetch network disimpan ke Room terlebih dahulu, lalu Room memancarkan data terbaru melalui `Flow` ke UI.
2. **Pola Outbox Offline:**
   - Saat pengguna mencatat transaksi tanpa internet, transaksi disimpan ke tabel lokal Room dengan status `pending_sync` dan dicatat ke tabel `outbox_operations`.
   - UI langsung terupdate secara optimistik (angka saldo langsung berubah).
   - `SyncWorker` di background akan membaca antrean outbox secara FIFO dan mengirimkannya ke Supabase RPC saat internet tersedia.
3. **Penyimpanan Token Aman:**
   - Token refresh dan akses Supabase dienkripsi menggunakan `EncryptedSharedPreferences` yang didukung oleh Android Keystore hardware-backed.
   - App Lock lokal (PIN/Sidik Jari) dapat diaktifkan tanpa memutus sesi login cloud.
