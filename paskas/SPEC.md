# PasKas: Spesifikasi Teknis & Aturan Bisnis (SPEC.md)

Dokumen ini merupakan sumber kebenaran arsitektur untuk aplikasi **PasKas** (Bagian 5 sampai 8 dari Dokumen Final).
Prinsip mutlak yang tidak boleh dilanggar:
1. **AI tidak pernah menghitung uang.** Semua hasil AI berupa draf yang wajib dikonfirmasi pengguna, dan semua angka dihitung secara deterministik oleh kode yang diuji.
2. **Event log append-only.** Setiap perubahan data adalah satu `Event` yang hanya bisa ditambah. Saldo tidak disimpan sebagai sumber kebenaran, melainkan selalu dihitung dari proyeksi `posting` transaksi yang tidak dibatalkan (`voided = 0`).
3. **Modul `core` bebas ketergantungan Android.** Logika uang, event log, HLC, double-entry ledger, kriptografi segmen, dan normalisasi nominal bahasa Indonesia berada di `core` agar dapat diuji cepat dan dipakai lintas platform.

---

## Bagian 5. Spesifikasi Event Log

### 5.1 Struktur Satu Event

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `TEXT` | UUID v7 (terurut waktu) |
| `book_id` | `TEXT` | ID buku kas pemilik event |
| `device_id` | `TEXT` | ID unik perangkat pembuat event |
| `device_seq` | `INTEGER` | Nomor urut monotonik per perangkat (`1, 2, 3, ...`) |
| `hlc` | `TEXT` | Hybrid Logical Clock yang dapat diurutkan secara leksikografis |
| `type` | `TEXT` | Jenis event (lihat 5.2) |
| `entity_id` | `TEXT` | ID entitas yang diubah (transaksi, akun/dompet, anggaran, dll.) |
| `schema_version` | `INTEGER` | Versi skema payload JSON (default `1`) |
| `payload` | `TEXT` | JSON netral bahasa |
| `created_at_ms` | `INTEGER` | Timestamp pembuatan dalam milidetik epoch UTC |

### 5.2 Daftar Jenis Event

- **Buku:** `BookCreated`, `BookUpdated`, `BookArchived`
- **Akun (Dompet & Kategori):** `AccountCreated`, `AccountUpdated`, `AccountArchived`
- **Transaksi:** `TxnCreated`, `TxnEdited`, `TxnVoided`, `TxnRestored`
- **Anggaran:** `BudgetSet`, `BudgetRemoved`
- **Utang-Piutang:** `DebtCreated`, `DebtUpdated`, `DebtPaymentRecorded`, `DebtClosed`
- **Tujuan Keuangan:** `GoalSet`, `GoalContribution`, `GoalClosed`
- **Transaksi Berulang:** `RecurringRuleSet`, `RecurringRuleStopped`
- **Pembelajaran Kategori:** `CategoryRuleLearned`
- **Pengaturan Modul:** `ModuleToggled`, `SettingChanged`
- **Keanggotaan & Kunci:** `MemberAdded`, `MemberRemoved`, `KeyRotated`

> **Kompatibilitas Maju:** Event dengan `type` yang belum dikenal oleh versi aplikasi lama wajib tetap disimpan di tabel `event` dan diabaikan dengan aman saat proyeksi tanpa menyebabkan crash.

### 5.3 Urutan & Penyelesaian Konflik (CRDT / HLC)

1. **Urutan Kanonik:** Semua event diurutkan berdasarkan `(hlc ASC, device_id ASC)`.
2. **Hybrid Logical Clock (HLC):** Format `<wall_time_ms_15digit>-<logical_counter_4hex>-<device_id>`. Menolak lompatan waktu dinding yang tidak wajar (mis. > 24 jam ke depan seperti tahun 2035) dengan melempar peringatan `ClockDriftException`.
3. **Aturan Konflik Per Entitas:**
   - Edit pada entitas yang sama: event dengan `(hlc, device_id)` terbaru menang (Last-Write-Wins pada keseluruhan snapshot entitas).
   - `TxnVoided` selalu mengalahkan `TxnEdited` walaupun `TxnEdited` memiliki HLC lebih baru, **kecuali** ada `TxnRestored` dengan HLC yang lebih baru daripada `TxnVoided` tersebut.
   - Transaksi baru dari dua perangkat berbeda tidak pernah bentrok karena `id` unik.
   - Penghapusan bersifat *soft-void* (`voided = 1`), sehingga selalu bisa dipulihkan dengan `TxnRestored`.

### 5.4 Format File Sinkronisasi & Enkripsi

```
PasKas/
  book-<book_id>/
    manifest.enc
    devices/<device_id>/segment-000001.enc
    devices/<device_id>/segment-000002.enc
    snapshots/snapshot-<hlc>.enc
```

- Setiap perangkat hanya menulis ke folder `devices/<device_id>/` miliknya sendiri.
- Enkripsi AEAD **AES-256-GCM** dengan kunci buku 256-bit dan nonce unik 96-bit (12 byte) per file.
- Kode pemulihan berupa frasa 12 atau 24 kata deterministik untuk menurunkan kembali kunci buku.

---

## Bagian 6. Aturan Bisnis Keuangan (16 Aturan Wajib Lulus Unit Test)

1. **Bilangan Bulat Satuan Terkecil:** Uang disimpan sebagai `Long` (`amountMinor`) beserta `currencyCode` (mis. `IDR` dengan `minorUnitDigits = 0`, `USD` dengan `minorUnitDigits = 2`). Tidak ada `Float` atau `Double` untuk nilai uang.
2. **Prinsip Double-Entry:** Jumlah seluruh `posting.amountMinor` dalam satu transaksi wajib tepat `0L`. Transaksi yang tidak seimbang (`sum != 0`) wajib ditolak.
3. **Konvensi Tanda:**
   - Pada `WALLET`: `+` = uang masuk, `-` = uang keluar.
   - Pada `EXPENSE_CAT`: `+` = pengeluaran bertambah.
   - Pada `INCOME_CAT`: `-` = pemasukan bertambah.
4. **Pengeluaran Rp35.000 dari BCA kategori Makan:** `BCA = -35_000`, `Makan = +35_000` (jumlah = `0`).
5. **Pemasukan Gaji Rp5.000.000 ke BCA:** `BCA = +5_000_000`, `Gaji = -5_000_000` (jumlah = `0`).
6. **Pindah Dompet (Tarik Tunai Rp500.000 dari BCA ke Tunai):** `BCA = -500_000`, `Tunai = +500_000`. Total pengeluaran dan total pemasukan tidak berubah (`0`).
7. **Biaya Admin Transfer:** Pindah dompet Rp500.000 dengan biaya admin Rp2.500 menghasilkan 3 posting: `BCA = -502_500`, `Tunai = +500_000`, `Biaya Admin (EXPENSE_CAT) = +2_500` (jumlah = `0`).
8. **Transaksi Batal (`voided`):** Tidak dihitung dalam saldo dompet, laporan pemasukan/pengeluaran, maupun pemakaian anggaran, tetapi tetap tersimpan di riwayat transaksi.
9. **Saldo Dompet:** `openingBalanceMinor + SUM(posting.amountMinor)` untuk semua transaksi aktif (`voided == false`).
10. **Kartu Kredit / PayLater:** Saldo negatif menandakan utang berjalan. `sisaLimit = creditLimitMinor + balanceMinor`.
11. **Anggaran:** Pemakaian anggaran dihitung langsung dari jumlah posting `EXPENSE_CAT` aktif dalam rentang periode (`MONTH` atau `WEEK`).
12. **Utang-Piutang:** Pembayaran sebagian mengurangi sisa pokok (`remaining = principal - sum(payments)`). Sisa utang tidak boleh di bawah `0`.
13. **Split Bill:** Jumlah bagian semua peserta harus sama persis dengan total tagihan. Selisih pembulatan (`total - sum(shares)`) ditambahkan secara deterministik ke peserta pertama (penanggung utama).
14. **Transaksi Berulang Deterministik:** ID transaksi berulang diturunkan secara deterministik dari `ruleId + scheduledDateIso` sehingga eksekusi berulang di banyak perangkat bersifat idempoten (hanya menghasilkan 1 transaksi per jadwal).
15. **Konvergensi Urutan Event (Komutativitas):** Menggabungkan kumpulan event dari dua perangkat dalam urutan kedatangan apa pun menghasilkan saldo dompet dan laporan yang 100% identik.
16. **Kontrak Draf AI:** Hasil ekstraksi AI selalu berstatus `DraftTransaction(confirmed = false)` dan ditolak oleh ledger jika belum dikonfirmasi pengguna. Nominal selalu berasal dari fungsi normalisasi kode (`IndonesianAmountNormalizer`), bukan dari tebakan LLM.

---

## Bagian 7. Skema Database SQLDelight

Lihat `core/src/main/sqldelight/id/paskas/core/db/PasKas.sq` untuk implementasi lengkap tabel Log (`event`, `device`, `sync_state`), Proyeksi Inti (`book`, `currency`, `account`, `txn`, `posting`), dan Proyeksi Modul (`budget`, `debt`, `debt_payment`, `goal`, `goal_contribution`, `recurring_rule`, `category_rule`, `module_setting`).

---

## Bagian 8. Struktur Modul Proyek

```
paskas/
  SPEC.md
  spec/event-format.md
  core/
  app/
  feature-quickentry/
  feature-wallets/
  feature-budget/
  feature-reports/
  feature-ai-input/
  feature-notifications/
  feature-sync/
  feature-debts/
  feature-goals/
  feature-creditcard/
  feature-assistant/
  feature-business/
  feature-networth/
  web-dashboard/
```
