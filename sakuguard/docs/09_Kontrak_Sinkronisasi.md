# 09 — Kontrak API dan Sinkronisasi

## Wire Format Protokol Mutasi (Push)

Seluruh permintaan mutasi dari klien (Android dan Web) dikirim melalui format standar ke RPC Supabase:

```json
{
  "operation_id": "c7a8b3d2-4e1f-4a8b-9c3d-2e1f4a8b9c3d",
  "base_version": 1,
  "kind": "post_transaction",
  "payload": {
    "wallet_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "category_id": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
    "amount": "25000",
    "report_kind": "expense",
    "occurred_at": "2026-11-05T14:30:00Z",
    "note": "Nasi Padang Siang"
  }
}
```

### Aturan Wire Format:
1. `operation_id` wajib berupa UUID v4 yang dibangkitkan oleh klien sebelum request dikirim atau disimpan di outbox offline.
2. `amount` selalu dikirim sebagai `string` bilangan bulat desimal untuk menghindari bug pemotongan presisi floating point.
3. Klien tidak mengirimkan `user_id`. Server secara otomatis mengekstrak identitas pemilik dari token sesi via fungsi `auth.uid()`.

---

## Alur Eksekusi Transaksi Atomik di Server

Setiap pemanggilan fungsi RPC mutasi menjalankan langkah-langkah berikut di dalam satu blok transaksi PostgreSQL (`BEGIN ... COMMIT`):

1. **Lock Baris Serialisasi Pengguna:**
   Mengambil kunci baris pada `sync_state` milik user:
   ```sql
   SELECT last_revision FROM public.sync_state WHERE user_id = auth.uid() FOR UPDATE;
   ```
2. **Pemeriksaan Idempotensi:**
   Mengecek apakah `operation_id` sudah pernah diproses di tabel `mutation_receipts`. Jika sudah ada, transaksi langsung mengembalikan hasil tanda terima lama tanpa mengeksekusi ulang perubahan data.
3. **Validasi Kepemilikan & Integritas:**
   Memverifikasi bahwa `wallet_id` dan `category_id` benar-benar milik pengguna yang sedang login (`auth.uid() = user_id`) dan belum dihapus.
4. **Penerapan Mutasi Data:**
   Membuat baris header `transactions` dan baris detail `transaction_entries`.
5. **Pencatatan Change Batch:**
   Menaikkan nilai `sync_state.last_revision = last_revision + 1` dan menulis log perubahan ke tabel `change_batches` untuk dikonsumsi klien lain.
6. **Penerbitan Tanda Terima (Receipt):**
   Menyimpan tanda terima mutasi ke `mutation_receipts` dan mengembalikan respons sukses ke klien.

---

## Protokol Sinkronisasi Inkremental (Pull)

Klien Android yang kembali online melakukan sinkronisasi inkremental dengan menyuplai kursor revisi terakhir yang dimilikinya (`last_known_revision`):

```sql
SELECT revision, operation_id, changes, created_at 
FROM public.change_batches 
WHERE user_id = auth.uid() AND revision > :last_known_revision 
ORDER BY revision ASC 
LIMIT 50;
```

1. Klien menerima daftar entitas yang dibuat, diubah, atau dihapus (*upsert & tombstones*).
2. Klien menerapkan pembaruan tersebut ke dalam Room Database lokal dalam satu transaksi SQLite.
3. Klien memperbarui nilai kursor lokal ke angka `revision` tertinggi yang berhasil diterima.
4. Jika `last_known_revision` klien lebih lama dari `min_available_revision` (misal setelah 90 hari offline), server mengembalikan status `RESYNC_REQUIRED`, yang mewajibkan klien melakukan penarikan snapshot data utuh secara bersih.
