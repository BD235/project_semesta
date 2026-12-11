# Runbook Operasional LiturgiNotes

Dokumen ini memandu admin atau tim operasional dalam menangani insiden dan merespons kegagalan komponen sistem (Bagian 6.2 PRD).

## 1. Webhook Pembayaran Mati (Payment Webhook Down)
**Gejala**: Pembeli mengeluh sudah membayar (saldo terpotong) namun status pesanan di sistem tetap `pending` dan mereka tidak menerima email tautan unduhan.
**Tindakan**:
1. Verifikasi langsung ke dashboard vendor pembayaran (misal: Midtrans/Mayar) untuk memastikan transaksi tersebut berstatus `settled` / `paid`.
2. Jika terbukti lunas namun sistem belum terbarui, admin dapat masuk ke halaman pemulihan pesanan, atau menjalankan skrip rekonsiliasi manual `POST /api/admin/reconcile` (atau fitur "Sinkronkan Ulang" di Panel Admin).
3. Skrip Cron harian akan secara otomatis mencari pesanan *pending* yang sudah berusia lebih dari batas kedaluwarsa QRIS dan mengecek statusnya langsung ke vendor.

## 2. Database D1 Tidak Tersedia (D1 Outage / Corrupted)
**Gejala**: Seluruh halaman dinamis, katalog, atau dasbor admin menampilkan error 5xx, atau muncul banner "Gagal memuat data dari basis data".
**Tindakan**:
1. Periksa [Cloudflare System Status](https://www.cloudflarestatus.com/) apakah sedang terjadi insiden D1. Jika ya, aktifkan *Maintenance Mode* di Cloudflare (bisa dengan Page Rule sementara).
2. Jika data terkorupsi, ambil hasil *backup/export* otomatis terbaru dari bucket R2 `liturginotes-backups`.
3. Jalankan prosedur *restore*: unduh `.sql` lokal, dan eksekusi:
   `wrangler d1 execute liturginotes-d1-prod --file=./backup-tgl-sekian.sql --remote`

## 3. Vendor Email Bermasalah (SMTP / API Down)
**Gejala**: Baris pada tabel `email_outbox` (atau sistem log) menumpuk dengan status gagal kirim. Pengguna tidak mendapat resi.
**Tindakan**:
1. Cek kuota pengiriman layanan email (misal: Resend) atau status layanan penyedia.
2. Untuk pengguna yang komplain secara proaktif, minta *Order ID* (tertera di layar checkout) lalu admin secara manual dapat mengirimkan URL unduhannya (di-copy dari Panel Admin) via WhatsApp.
3. Setelah penyedia email pulih, sistem *retry* akan otomatis memproses ulang `email_outbox` yang gagal, atau admin dapat memicunya via endpoint operasional.

## 4. Vendor Pembayaran Bermasalah
**Gejala**: *Checkout* gagal secara masal, gambar QRIS tidak keluar, atau error koneksi API pembayaran.
**Tindakan**:
1. Cek status vendor pembayaran resmi. Jika bermasalah global, aktifkan banner pengumuman (misal via CMS atau ubah variabel env `MAINTENANCE_MSG`) yang menginformasikan bahwa pembayaran otomatis sedang gangguan.
2. Arahkan pengguna yang mendesak untuk menghubungi WhatsApp admin untuk pemesanan manual (transfer bank langsung dan pengiriman partitur manual).

## 5. Kuota Cloudflare Hampir Habis
**Gejala**: Mendapat peringatan email (dari Cloudflare Alerts) bahwa pemakaian harian D1 Reads, R2 Class A/B Ops, atau Worker Requests mendekati batas harian gratis (*Free Tier*).
**Tindakan**:
1. Periksa dasbor Cloudflare > Analytics untuk melihat pola anomali lonjakan.
2. Jika terindikasi bot scraping, perketat mode keamanan (WAF *Under Attack Mode*) dan verifikasi konfigurasi Turnstile pada endpoint `/api/download`.
3. Jika lonjakan adalah lalu lintas pengguna organik yang sehat (viral), segera siapkan kartu kredit untuk *upgrade* ke paket *Workers Paid* ($5/bln).
