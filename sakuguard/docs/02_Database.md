# 02 — Database SakuGuard v3

## Prinsip dan Ketetapan Arsitektur Database

1. **Schema-First di Supabase PostgreSQL:** Skema `public` menampung seluruh tabel domain bisnis. Tabel identitas pengguna dikelola oleh `auth.users`.
2. **Kunci Primer & Kepemilikan (Multi-Tenant Isolation):**
   - Setiap tabel bisnis wajib memiliki kolom `id UUID PRIMARY KEY` dan kolom `user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`.
   - Setiap tabel memiliki constraint unik `UNIQUE (id, user_id)`.
   - **Composite Foreign Key:** Seluruh relasi anak-ke-induk bisnis wajib mereferensikan pasangan `(parent_id, user_id) REFERENCES parent(id, user_id)`. Ini secara matematis menjamin bahwa entitas anak tidak akan pernah merujuk data milik user lain.
3. **Presisi Mata Uang (Zero Floating-Point Error):**
   - Kolom uang disimpan sebagai `bigint` dalam satuan Rupiah utuh (Rp1 = 1).
   - Di lapisan wire JSON / API, nilai dikirim sebagai `string` ("50000").
   - Di TypeScript Web, dikonversi ke `BigInt`. Di Kotlin Android, dikonversi ke `Long`.
4. **Derived Balance & Checkpoint Snapshot:**
   - Saldo dompet (`current_balance`) dan total pengeluaran kategori **tidak disimpan sebagai nilai mentah yang bebas diedit**.
   - Saldo dihitung dari agregasi ledger: `SUM(amount)` dari tabel `transaction_entries` yang aktif (`deleted_at IS NULL`).
   - *Optimasi Performa:* Untuk mencegah beban kueri berat pada ribuan transaksi, sistem mendukung snapshot berkala per periode pada tabel `financial_periods`.
5. **Waktu dan Kalender:**
   - Kejadian nyata memakai `timestamptz`. Tanggal jadwal/periode memakai `date`.
   - Rentang periode bersifat setengah terbuka `[start_date, end_date)` (awal inklusif, akhir eksklusif).
6. **Ekstensi PostgreSQL Wajib:**
   - `uuid-ossp` atau `pgcrypto` untuk pembuatan UUID v4.
   - `btree_gist` untuk mendukung exclusion constraint non-overlap pada `financial_periods` (`daterange` bersama kolom `user_id`).
7. **Metadata Sinkronisasi & Tombstone:**
   - Setiap tabel yang dapat dimutasi memiliki `version bigint NOT NULL DEFAULT 1` dan `deleted_at timestamptz NULL`.
   - Penghapusan data menggunakan soft-delete (tombstone). Mutasi server menaikkan nomor `version`.

---

## Kamus Data 21 Tabel Aplikasi

### 1. `profiles`
Satu baris per akun; profil dan preferensi siklus keuangan.
- `id` (uuid, PK)
- `user_id` (uuid, wajib, unik -> `auth.users.id`)
- `display_name` (text, nama tampilan)
- `timezone` (text, default 'Asia/Jakarta')
- `currency` (text, default 'IDR')
- `cycle_type` (text, 'monthly' / 'weekly' / 'custom')
- `income_day` (smallint, 1–31, tanggal terima uang saku/gaji)
- `onboarding_completed_at` (timestamptz, nullable)
- `created_at`, `updated_at` (timestamptz)
- `version` (bigint), `deleted_at` (timestamptz)

### 2. `wallets`
Kantong/rekening uang (Tunai, Bank, E-Wallet). Saldo dihitung dari ledger.
- `id` (uuid, PK)
- `user_id` (uuid, wajib)
- `name` (text, wajib, nama dompet)
- `kind` (text, 'cash' / 'bank' / 'ewallet' / 'other')
- `include_in_spendable` (boolean, default true; apakah masuk hitungan safe-to-spend)
- `archived_at` (timestamptz, nullable)
- `created_at`, `updated_at`, `version`, `deleted_at`
- *Constraints:* `UNIQUE(id, user_id)`

### 3. `categories`
Kategori transaksi 2-tingkat (Parent dan Subkategori).
- `id` (uuid, PK)
- `user_id` (uuid, wajib)
- `name` (text, wajib)
- `kind` (text, 'income' / 'expense')
- `parent_id` (uuid, nullable -> `categories.id`)
- `is_essential` (boolean, default false; penanda kebutuhan pokok/darurat)
- `icon_key` (text, identifier ikon seragam web/android)
- `sort_order` (integer, urutan tampilan)
- `created_at`, `updated_at`, `version`, `deleted_at`
- *Constraints:* `UNIQUE(id, user_id)`, `FK (parent_id, user_id) -> categories(id, user_id)`, `CHECK (parent_id != id)`

### 4. `financial_periods`
Batas siklus anggaran per pengguna. Dilarang bertumpukan (*no overlap*).
- `id` (uuid, PK)
- `user_id` (uuid, wajib)
- `start_date` (date, tanggal mulai inklusif)
- `end_date` (date, tanggal akhir eksklusif, wajib > start_date)
- `timezone_snapshot` (text, snapshot zona waktu saat periode dibuat)
- `status` (text, 'open' / 'closed')
- `created_at`, `updated_at`, `version`, `deleted_at`
- *Constraints:* `UNIQUE(id, user_id)`, `EXCLUDE USING gist (user_id WITH =, daterange(start_date, end_date, '[)') WITH &&) WHERE (deleted_at IS NULL)`

### 5. `budgets`
Pagu anggaran per kategori daun pada periode tertentu.
- `id` (uuid, PK)
- `user_id` (uuid, wajib)
- `period_id` (uuid, wajib -> `financial_periods.id`)
- `category_id` (uuid, wajib -> `categories.id`)
- `rollover_policy` (text, 'none' / 'positive_only' / 'signed')
- `created_at`, `updated_at`, `version`, `deleted_at`
- *Constraints:* `UNIQUE(id, user_id)`, `UNIQUE(user_id, period_id, category_id) WHERE (deleted_at IS NULL)`, `FK (period_id, user_id) -> financial_periods(id, user_id)`, `FK (category_id, user_id) -> categories(id, user_id)`

### 6. `budget_allocations`
Jurnal perubahan plafon budget (alokasi awal, penambahan, transfer antar-budget).
- `id` (uuid, PK)
- `user_id` (uuid, wajib)
- `budget_id` (uuid, wajib -> `budgets.id`)
- `amount` (bigint, nonzero signed delta)
- `reason` (text, 'initial' / 'increase' / 'decrease' / 'transfer' / 'rollover')
- `operation_id` (uuid, pasangan transfer atomik)
- `source_budget_id` (uuid, nullable -> `budgets.id`)
- `created_at`, `updated_at`, `version`, `deleted_at`
- *Constraints:* `UNIQUE(id, user_id)`, `FK (budget_id, user_id) -> budgets(id, user_id)`

### 7. `transactions`
Header penampung satu kejadian transaksi finansial.
- `id` (uuid, PK)
- `user_id` (uuid, wajib)
- `kind` (text, 'income' / 'expense' / 'transfer' / 'opening_balance' / 'adjustment' / 'loan' / 'repayment' / 'refund' / 'split_payment' / 'split_settlement')
- `occurred_at` (timestamptz, waktu aktual kejadian)
- `note` (text, nullable, max 1000 karakter)
- `source` (text, 'manual' / 'import' / 'recurring' / 'receipt' / 'voice')
- `reverses_transaction_id` (uuid, nullable -> `transactions.id`)
- `recurring_occurrence_id` (uuid, nullable -> `recurring_occurrences.id`)
- `created_at`, `updated_at`, `version`, `deleted_at`
- *Constraints:* `UNIQUE(id, user_id)`, `FK (reverses_transaction_id, user_id) -> transactions(id, user_id)`

### 8. `transaction_entries`
Dampak finansial dari transaksi (arus kas dompet dan pelaporan beban/pendapatan).
- `id` (uuid, PK)
- `user_id` (uuid, wajib)
- `transaction_id` (uuid, wajib -> `transactions.id`)
- `wallet_id` (uuid, nullable untuk entri non-kas -> `wallets.id`)
- `amount` (bigint, arus kas bertanda; 0 jika non-kas)
- `report_kind` (text, 'income' / 'expense' / 'none')
- `report_amount` (bigint, nilai yang masuk laporan; 0 jika 'none')
- `category_id` (uuid, nullable jika report_kind = 'none' -> `categories.id`)
- `debt_id` (uuid, nullable -> `debts.id`)
- `goal_id` (uuid, nullable -> `goals.id`)
- `split_expense_id` (uuid, nullable -> `split_expenses.id`)
- `created_at`, `updated_at`, `version`, `deleted_at`
- *Constraints:* `UNIQUE(id, user_id)`, `FK (transaction_id, user_id) -> transactions(id, user_id) ON DELETE CASCADE`, `FK (wallet_id, user_id) -> wallets(id, user_id)`, `FK (category_id, user_id) -> categories(id, user_id)`

### 9. `recurring_rules`
Aturan tagihan/pendapatan berulang (langganan kos, internet, kiriman ortu).
- `id` (uuid, PK), `user_id` (uuid, wajib)
- `name` (text, wajib), `kind` (text, 'income' / 'expense')
- `amount` (bigint, positif)
- `wallet_id` (uuid -> `wallets.id`), `category_id` (uuid -> `categories.id`)
- `frequency` (text, 'daily' / 'weekly' / 'monthly')
- `interval_count` (integer, > 0)
- `anchor_date` (date, tanggal dasar jadwal)
- `timezone` (text), `next_due_date` (date), `end_date` (date, nullable)
- `mode` (text, 'remind_only' / 'auto_post')
- `is_active` (boolean, default true)
- `created_at`, `updated_at`, `version`, `deleted_at`

### 10. `recurring_occurrences`
Jadwal spesifik dari recurring rule yang telah dievaluasi.
- `id` (uuid, PK), `user_id` (uuid, wajib)
- `rule_id` (uuid, wajib -> `recurring_rules.id`)
- `due_date` (date, tanggal jatuh tempo)
- `expected_amount` (bigint, positif)
- `status` (text, 'planned' / 'posted' / 'skipped')
- `created_at`, `updated_at`, `version`, `deleted_at`
- *Constraints:* `UNIQUE(user_id, rule_id, due_date) WHERE (deleted_at IS NULL)`

### 11. `debts`
Buku catatan utang atau piutang dengan pihak ketiga.
- `id` (uuid, PK), `user_id` (uuid, wajib)
- `direction` (text, 'i_owe' / 'owed_to_me')
- `counterparty_name` (text, nama teman/pihak lain)
- `principal_amount` (bigint, pokok utang awal, positif)
- `opened_on` (date), `due_date` (date, nullable)
- `opening_transaction_id` (uuid, nullable -> `transactions.id`)
- `note` (text, nullable)
- `created_at`, `updated_at`, `version`, `deleted_at`

### 12. `debt_payments`
Catatan pembayaran/cicilan pokok dan bunga utang.
- `id` (uuid, PK), `user_id` (uuid, wajib)
- `debt_id` (uuid, wajib -> `debts.id`)
- `transaction_id` (uuid, wajib unik -> `transactions.id`)
- `principal_amount` (bigint, > 0, pembayaran pokok)
- `interest_amount` (bigint, >= 0, bunga/biaya tambahan)
- `paid_at` (timestamptz)
- `created_at`, `updated_at`, `version`, `deleted_at`
- *Constraints:* `UNIQUE(user_id, transaction_id)`

### 13. `split_groups`
Grup pencatatan patungan pribadi (misal: "Trip Liburan", "Makan Malam").
- `id` (uuid, PK), `user_id` (uuid, wajib)
- `name` (text), `description` (text, nullable)
- `archived_at` (timestamptz, nullable)
- `created_at`, `updated_at`, `version`, `deleted_at`

### 14. `split_members`
Daftar orang dalam grup patungan. Tepat satu anggota bertanda `is_self = true`.
- `id` (uuid, PK), `user_id` (uuid, wajib)
- `group_id` (uuid, wajib -> `split_groups.id`)
- `display_name` (text), `is_self` (boolean, default false)
- `created_at`, `updated_at`, `version`, `deleted_at`
- *Constraints:* `UNIQUE(user_id, group_id, is_self) WHERE (is_self = true AND deleted_at IS NULL)`

### 15. `split_expenses`
Tagihan patungan yang terjadi di dalam grup.
- `id` (uuid, PK), `user_id` (uuid, wajib)
- `group_id` (uuid, wajib -> `split_groups.id`)
- `title` (text, nama pengeluaran)
- `total_amount` (bigint, total bon)
- `occurred_at` (timestamptz)
- `split_method` (text, 'equal' / 'percentage' / 'weight' / 'custom')
- `category_id` (uuid -> `categories.id` untuk porsi pengeluaran pribadi)
- `status` (text, 'draft' / 'finalized')
- `created_at`, `updated_at`, `version`, `deleted_at`

### 16. `split_payments`
Siapa saja yang menalangi/membayar ke merchant untuk tagihan patungan.
- `id` (uuid, PK), `user_id` (uuid, wajib)
- `split_expense_id` (uuid -> `split_expenses.id`)
- `member_id` (uuid -> `split_members.id`)
- `amount` (bigint, nominal yang dibayarkan)
- `transaction_id` (uuid, nullable, hanya diisi jika pembayar adalah `is_self`)
- `created_at`, `updated_at`, `version`, `deleted_at`

### 17. `split_shares`
Kewajiban bayar masing-masing anggota atas tagihan patungan.
- `id` (uuid, PK), `user_id` (uuid, wajib)
- `split_expense_id` (uuid -> `split_expenses.id`)
- `member_id` (uuid -> `split_members.id`)
- `weight` (numeric(18,6), nullable)
- `basis_points` (integer, nullable, 10000 = 100%)
- `amount_due` (bigint, bagian kewajiban)
- `created_at`, `updated_at`, `version`, `deleted_at`

### 18. `split_settlements`
Pencatatan transfer penggantian uang antar teman dalam grup.
- `id` (uuid, PK), `user_id` (uuid, wajib)
- `group_id` (uuid -> `split_groups.id`)
- `from_member_id` (uuid -> `split_members.id`)
- `to_member_id` (uuid -> `split_members.id`)
- `amount` (bigint, > 0)
- `paid_at` (timestamptz)
- `transaction_id` (uuid, nullable, diisi jika melibatkan self)
- `created_at`, `updated_at`, `version`, `deleted_at`

### 19. `goals`
Target tabungan spesifik (misal: "Beli Laptop", "Dana Darurat").
- `id` (uuid, PK), `user_id` (uuid, wajib)
- `name` (text), `target_amount` (bigint, > 0)
- `deadline` (date, nullable)
- `status` (text, 'active' / 'completed' / 'cancelled')
- `created_at`, `updated_at`, `version`, `deleted_at`

### 20. `goal_contributions`
Cadangan dana yang disisihkan pada dompet tertentu untuk target tabungan.
- `id` (uuid, PK), `user_id` (uuid, wajib)
- `goal_id` (uuid -> `goals.id`)
- `wallet_id` (uuid -> `wallets.id`, lokasi fisik dana yang disisihkan)
- `amount` (bigint, signed setoran [+] atau penarikan [-])
- `contributed_at` (timestamptz)
- `transaction_id` (uuid, nullable -> `transactions.id`)
- `created_at`, `updated_at`, `version`, `deleted_at`

### 21. `receipt_attachments`
Struk foto bukti transaksi untuk arsip atau bahan OCR.
- `id` (uuid, PK), `user_id` (uuid, wajib)
- `transaction_id` (uuid -> `transactions.id`)
- `storage_path` (text, path file privat di Supabase Storage)
- `mime_type` (text, 'image/jpeg' / 'image/png' / 'image/webp')
- `size_bytes` (bigint, max 5MB)
- `upload_status` (text, 'pending' / 'ready' / 'failed')
- `extracted_data` (jsonb, hasil analisis OCR)
- `confirmed_at` (timestamptz, nullable)
- `created_at`, `updated_at`, `version`, `deleted_at`

---

## Tabel Metadata & Infrastruktur Sinkronisasi

- **`notification_preferences`**: Pengaturan notifikasi (anggaran, tagihan, jam tenang). Satu baris per user.
- **`notifications`**: Antrean notifikasi in-app yang digenerate oleh server.
- **`devices`**: Pendaftaran token push perangkat Android/Web untuk notifikasi.
- **`mutation_receipts`**: Tabel penyimpanan tanda terima mutasi untuk menjamin idempotensi request jaringan.
- **`sync_state`**: Baris status per pengguna yang menyimpan `last_revision` untuk penguncian konkurensi serial.
- **`change_batches`**: Log perubahan revision yang ditarik oleh klien mobile saat sinkronisasi inkremental.

---

## Mekanisme Posting Ledger & Pencegahan Anomali

1. **Saldo Dompet (Cash Movement):**
   - Transaksi Makan: Dompet Tunai `-Rp25.000`, Laporan Beban Makanan `+Rp25.000`.
   - Transfer Dompet: Dompet Asal `-Rp100.000`, Dompet Tujuan `+Rp100.000`, Laporan Beban `None`. Biaya transfer dicatat pada baris terpisah: Dompet Asal `-Rp2.500`, Laporan Beban Biaya Admin `+Rp2.500`.
2. **Cascading Soft-Delete (Tombstoning):**
   - Jika suatu transaksi di-void, trigger atau RPC `void_transaction` wajib memberikan `deleted_at = now()` pada baris `transactions` bersangkutan beserta seluruh baris `transaction_entries`, `debt_payments`, dan `split_payments` yang merujuknya dalam satu transaksi PostgreSQL atomik.
3. **Pencegahan Bottleneck Kueri:**
   - Kueri saldo harian tidak melakukan scan tabel dari awal zaman. Pada penutupan periode di `financial_periods`, sistem dapat menyimpan snapshot saldo akhir sehingga perhitungan dashboard hanya menghitung transaksi sejak periode aktif dibuka.
