# 13 — Panduan Skema Migrasi SQL

Dokumen ini berisi dokumentasi dan petunjuk untuk dua berkas migrasi SQL resmi yang disertakan dalam paket ini di folder `supabase/migrations/`:

1. **`0001_initial_schema.sql`**: Berisi seluruh DDL 21 tabel aplikasi, ekstensi PostgreSQL (`uuid-ossp`, `btree_gist`), constraint composite foreign key, partial unique indexes, dan konfigurasi Row Level Security (RLS).
2. **`0002_core_rpc.sql`**: Berisi fungsi-fungsi bisnis PL/pgSQL utama untuk mutasi atomik:
   - `post_transaction`: Mencatat transaksi pemasukan atau pengeluaran secara idempoten.
   - `transfer_wallet`: Memindahkan saldo antar-dompet secara atomik dengan biaya admin opsional.
   - `void_transaction`: Membatalkan transaksi beserta seluruh dampaknya menggunakan pola cascading tombstone.
   - `allocate_budget`: Mengalokasikan dana ke anggaran kategori tertentu.
   - `record_debt_payment`: Mencatat pembayaran cicilan utang atau piutang.

## Cara Menggunakan Berkas Migrasi

Salin kedua berkas SQL dari folder `supabase/migrations/` ke proyek Supabase lokal Anda:

```bash
# Salin berkas ke direktori proyek lokal
cp supabase/migrations/*.sql your-project/supabase/migrations/

# Terapkan migrasi secara bersih
supabase db reset
```
