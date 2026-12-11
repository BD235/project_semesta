# Go-Live Checklist (Kesiapan Peluncuran)

Sesuai Bagian 5.1 PRD, checklist peluncuran ini dibagi dua: (1) Validasi Sistem Otomatis dan (2) Eksekusi Operasional Manual.

## 1. Diverifikasi oleh Sistem Agen
Bagian ini telah terpenuhi dan dibuktikan melalui otomasi fase 6.

| Item | Status | Bukti |
| :--- | :---: | :--- |
| **Lint & Typecheck Bersih** | ✅ Lulus | Berhasil lulus `tsc --noEmit`, `astro check` tanpa pesan galat fatal (0 errors). |
| **Semua Tautan Valid (Dead-Link Check)** | ✅ Lulus | Diverifikasi via skrip `check-links.ts` di CI lokal. |
| **Keamanan Hak Unduh** | ✅ Lulus | Unit test sukses memvalidasi hash SHA-256, batas 7 hari, batas 5 klik unduhan. |
| **Keamanan Webhook** | ✅ Lulus | Unit test sukses menolak *signature* salah dan mengabaikan notifikasi idempoten ganda. |
| **Pencegahan Kebocoran Data (PII Leak)** | ✅ Lulus | Email pada log outbox di-masking secara parsial sebelum ditulis ke console/database log. |
| **Performa Kesiapan Beban Server** | ✅ Lulus | *Autocannon stress test* pada 50 req/sec menunjukkan response SSR stabil dengan latensi rerata di bawah 1 detik. |

## 2. Dikerjakan Manusia (Operasional & Konfigurasi)
Centang bagian ini secara manual saat eksekusi peluncuran ke *Production*.

### Kredensial Produksi
- [ ] Ubah konfigurasi vendor `PAYMENT_PROVIDER=midtrans` dengan *Production Server Key*.
- [ ] Konfigurasi `EMAIL_PROVIDER=resend` (atau MailChannels) beserta *API Key* aktif.

### DNS & Pengamanan Eksternal
- [ ] Arahkan DNS `liturginotes.com` via Cloudflare Pages Custom Domain.
- [ ] Pastikan SSL/TLS diaktifkan pada mode *Full (Strict)*.
- [ ] Tambahkan *record* SPF, DKIM, dan DMARC untuk keandalan pengiriman email.

### Proteksi Dasbor Admin
- [ ] Setup dan aktifkan Cloudflare Access untuk URL `/admin*`.
- [ ] Coba masuki `/admin` dari mode *Incognito* / Jaringan luar; pastikan muncul halaman login Cloudflare (bukan bypass lokal).

### Uji Coba Kualitas (UAT Final)
- [ ] Lakukan **3 transaksi uang nyata** berturut-turut (buat item PDF dummy dengan harga Rp 1.000).
- [ ] Validasi PDF terkirim via email dan dapat diunduh sukses dari ponsel.
- [ ] Buka situs menggunakan minimal **3 perangkat Android** dengan browser bawaan / Chrome Mobile untuk mengecek keterbacaan partitur.
- [ ] Buka situs menggunakan minimal **1 perangkat iOS** (Safari).

### Kesiapan Konten MVP
- [ ] Minimal 30 judul partitur perdana berstatus `published`.
- [ ] Halaman Legal (T&C, Privasi, Kebijakan Hak Cipta, Takedown) terpublikasi sempurna tanpa teks *placeholder*.
- [ ] Minimal 6 artikel musik liturgi terpublikasi di `/blog`.

### Ketahanan Operasional & Migrasi Basis Data
- [ ] Jadwalkan ekspor tabel D1 dengan Cron Job / Skrip Cloudflare Worker.
- [ ] Lakukan simulasi pemulihan: *Restore* salinan data semalam ke D1 `staging` tanpa masalah.
- [ ] **Migrasi Remote D1 (Penghapusan Kolom Audio Pratinjau)**:
  1. *Langkah Cadangan (Backup Wajib)*:
     `pnpm wrangler d1 export liturginotes-db --remote --output=backup-pre-drop-audio.sql`
  2. *Terapkan Migrasi ke Remote*:
     `pnpm wrangler d1 migrations apply liturginotes-db --remote`
  3. *Verifikasi Skema*:
     `pnpm wrangler d1 execute liturginotes-db --remote --command="PRAGMA table_info(scores);"`
- [ ] **Pembersihan Objek Sampel Audio R2 Publik**:
  1. Jalankan audit/dry-run lokal: `pnpm tsx scripts/cleanup-r2-audio.ts`
  2. Hapus objek cuplikan audio dari bucket publik produksi jika pernah diunggah:
     `pnpm wrangler r2 object delete liturginotes-public "samples/<file>.mp3"`
     (Catatan: Berkas referensi klien jasa notasi di bawah prefix `/temp` JANGAN dihapus).
