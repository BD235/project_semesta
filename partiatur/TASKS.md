# Checklist Pelacakan Tugas LiturgiNotes (TASKS.md)

Dokumen ini melacak kemajuan implementasi proyek LiturgiNotes berdasarkan User Story (US-xx.x) dari PRD (`docs/PRD.md`) dan pembagian fase pengembangan.

---

## Ringkasan Progres

- **Fase 0 - Baca dan Rencana**: `[x]` Selesai (Menunggu persetujuan pengguna "Lanjut Fase 1")
- **Fase 1 - Fondasi**: `[x]` Selesai (Menunggu persetujuan pengguna "Lanjut Fase 2")
- **Fase 2 - Konten dan Pratinjau**: `[ ]` Belum dimulai
- **Fase 4 - Jasa Notasi**: `[ ]` Belum dimulai
- **Fase 5 - Blog, SEO, Legal, Analitik**: `[x]` Selesai
- **Fase 6 - Pengerasan dan Pra-Peluncuran**: `[x]` Selesai (Menunggu go-live manusia)

---

## Fase 0: Baca dan Rencana (Selesai)
- [x] **FASE0-a**: Baca seluruh `docs/PRD.md` dari awal sampai Lampiran A, termasuk tabel perubahan R1-R15 di Bagian 0.
- [x] **FASE0-b**: Periksa dokumentasi resmi terkini (Astro v7, Cloudflare adapter, Workers/D1/R2, Turnstile, Access JWT, batas Free Tier, pnpm di Debian).
- [x] **FASE0-c**: Tulis `docs/00-understanding.md` (ringkasan 15 poin, pemahaman R1-R15, daftar ambiguitas & usulan default, risiko teknis).
- [x] **FASE0-d**: Tulis `docs/01-implementation-plan.md` (struktur folder, rute, skema D1 Drizzle, strategi cache, DoD tiap fase).
- [x] **FASE0-e**: Buat `TASKS.md` checklist per user story dan fase pengerjaan.
- [x] **FASE0-f**: Catat asumsi dan keputusan arsitektur di `docs/decisions.md`.

---

## Fase 1: Fondasi Proyek & Infrastruktur (Selesai)
- [x] **F1.1**: Inisialisasi proyek Astro versi stabil terbaru dengan pnpm dan package setup.
- [x] **F1.2**: Tambahkan adapter `@astrojs/cloudflare` mode server/workers dan konfigurasi `wrangler.jsonc`.
- [x] **F1.3**: Konfigurasi Tailwind CSS v4 dan DaisyUI dengan tema kustom liturgi (Warm Paper / Liturgical accents) serta Lucide icons.
- [x] **F1.4**: Konfigurasi Drizzle ORM untuk Cloudflare D1 (`src/db/schema.ts`, `drizzle.config.ts`, `src/db/client.ts`).
- [x] **F1.5**: Jalankan generate dan eksekusi migrasi D1 lokal pertama (`drizzle-kit generate` & `wrangler d1 migrations apply`).
- [x] **F1.6**: Siapkan konfigurasi binding R2 (publik & privat) dan compatibility flags `nodejs_compat`.
- [x] **F1.7**: Bangun `BaseLayout.astro` dengan desain mobile-first (360px), header, drawer menu, dan footer liturgis.
- [x] **F1.8**: Siapkan pipeline skrip pengujian & build: `pnpm check`, `pnpm typecheck`, `pnpm test`, dan `pnpm build`.
- [x] **F1.9**: Buat skrip seeder data awal `scripts/seed-db.ts` (minimal 10 data partitur dan referensi taksonomi).
- [x] **F1.10**: Buat panduan pengembang lokal `README.md` dan `.dev.vars.example`.

---

## Fase 2: Konten dan Pratinjau (EP-01, EP-02, EP-03, US-08.1, US-08.2, US-08.3)
- [x] **US-01.1 Menjelajah per masa liturgi** (Must · MVP)
  - Navigasi 6 masa liturgi utama (Adven, Natal, Prapaskah, Pekan Suci, Paskah, Masa Biasa) di beranda dan katalog.
  - Halaman rute dinamis `/katalog/{masa}` dengan paginasi/load more (24 kartu/halaman).
- [x] **US-01.2 Filter multi-faset** (Must · MVP)
  - Penyaringan kategori lagu, format notasi (Not Angka/Balok, SATB/Unisono), status gratis/berbayar, dan kunci nada.
  - Parameter filter tersinkronisasi dua arah dengan query parameter URL.
  - State kosong jika tidak ada hasil dengan tombol reset filter.
- [x] **US-01.3 Pencarian judul dan komposer** (Must · MVP)
  - Pencarian teks tidak peka huruf besar-kecil dan tanda baca (minimal 2 huruf).
  - Kueri terindeks memanfaatkan normalisasi teks pada D1.
- [x] **US-01.4 Halaman taksonomi ramah SEO** (Should · MVP)
  - Halaman kombinasi masa dan kategori dengan judul, meta description, dan intro teks unik.
- [x] **US-02.1 Halaman detail partitur** (Must · MVP)
  - Menampilkan judul, komposer, pengaransemen, masa, kategori, kunci, format, jumlah halaman, harga/badge gratis.
  - Tombol CTA utama terlihat tanpa menggulir (*above-the-fold*) pada layar 360px.
- [x] **US-02.2 Pratinjau bertahap / Curiosity Gap [R1]** (Must · MVP)
  - Halaman 1 / melodi pokok tampil jernih resolusi tinggi dari bucket R2 publik.
  - Halaman lanjutan menampilkan gambar beresolusi rendah yang di-blur secara destruktif dari aset offline.
  - Floating teaser card di atas pratinjau terkunci memuat isi paket, harga, dan tombol Beli.
- [x] **US-02.3 Sampel audio 30 detik [R12]** (Must · MVP)
  - Pemutar audio memutar berkas fisik ≤ 30 detik dari R2 publik.
  - Berkas audio tidak di-preload sebelum tombol play ditekan.
  - Maksimum 1 pemutar aktif pada satu waktu di halaman.
- [x] **US-02.4 Unduhan gratis** (Must · MVP)
  - Tombol Unduh Gratis menerbitkan tautan bertoken instan tanpa pembayaran.
  - Dilindungi rate limit per IP dan Cloudflare Turnstile.
- [x] **US-02.5 Informasi lisensi** (Must · MVP)
  - Ringkasan lisensi penggunaan koor/ibadat di halaman detail partitur.
- [x] **US-03.1 Pembatasan interaksi kanvas** (Must · MVP)
  - Menonaktifkan contextmenu (klik kanan), dragstart, dan user-select pada kanvas pratinjau.
- [x] **US-03.2 Watermark semi-transparan** (Must · MVP)
  - Watermark logo/identitas semi-transparan di atas kanvas tanpa menghalangi keterbacaan not dan tanpa menangkap klik pointer.
- [x] **US-03.3 Blur saat jendela kehilangan fokus [R2]** (Should · MVP)
  - Blur kanvas pratinjau saat window blur khusus desktop (pointer halus), dinonaktifkan di mobile dan modal checkout.
- [x] **US-03.4 Proteksi cetak browser** (Should · MVP)
  - Media query `@media print` menyembunyikan kanvas pratinjau web dan menggantinya dengan pemberitahuan.
- [x] **US-08.1 Autentikasi panel admin [R7]** (Must · MVP)
  - Rute `/admin` dan `/api/admin` diverifikasi oleh middleware server via JWT Cloudflare Access (`jose`).
  - Bypass aman aktif hanya pada lingkungan development lokal.
- [x] **US-08.2 Kelola partitur di panel admin** (Must · MVP)
  - Form tambah/ubah/soft-delete partitur dengan status draft atau terbit.
  - Validasi kelengkapan berkas master, pratinjau, dan metadata sebelum terbit.
- [x] **US-08.3 Pipeline skrip CLI aset pratinjau** (Must · MVP)
  - Skrip CLI offline `scripts/asset-pipeline.ts` mengubah master PDF menjadi halaman 1 jernih, teaser terkunci ter-blur, dan audio sampel 30s.

---

## Fase 3: Pembayaran dan Unduhan (EP-04, EP-05, US-08.4)
- [x] **US-04.1 Memulai pembelian / checkout instan** (Must · MVP)
  - Input email (wajib), WhatsApp (opsional); Turnstile lolos sebelum pesanan dibuat.
  - Server membuat pesanan pending dengan kode `LN-AAMMDD-XXXX` dan nominal server-side.
  - Pencegahan duplikasi pesanan pending identik dalam rentang waktu 5 menit.
- [x] **US-04.2 Modal QRIS dinamis** (Must · MVP)
  - Menampilkan QR code, nominal rupiah, hitung mundur kedaluwarsa 15 menit, dan langkah pembayaran.
  - Tombol simpan gambar QR code untuk pembayaran di perangkat yang sama.
- [x] **US-04.3 Konfirmasi otomatis webhook [R9]** (Must · MVP)
  - Verifikasi tanda tangan vendor pembayaran (SHA512 order_id + status_code + gross_amount + server_key).
  - Pencocokan kode pesanan dan nominal secara mutlak.
  - Idempotensi webhook melalui pencatatan di tabel `webhook_events`.
  - Mutasi status pesanan ke `paid` dan penerbitan hak unduh dalam 1 batch transaksi D1.
- [x] **US-04.4 Cadangan status (polling & cek manual)** (Must · MVP)
  - Polling otomatis status pesanan setiap 3–5 detik selama QRIS aktif.
  - Tombol "Saya Sudah Bayar" memicu pengecekan langsung ke API Get Status penyedia pembayaran.
- [x] **US-04.5 Penanganan pembayaran gagal atau kedaluwarsa** (Must · MVP)
  - Status expired/failed menampilkan pesan informatif dan tombol buat QRIS baru.
- [x] **US-04.6 Rekonsiliasi berkala** (Should · MVP)
  - Skrip / cron pemantau pesanan pending yang melewati batas kedaluwarsa.
- [x] **US-04.7 Pencatatan refund** (Should · MVP)
  - Perubahan status pesanan menjadi `refunded` di D1 dan pencabutan hak unduh secara otomatis.
- [x] **US-05.1 Penerbitan hak unduh bertoken [R3, R4]** (Must · MVP)
  - Pembuatan token kriptografis acak 128-bit yang disimpan sebagai hash SHA-256.
  - Hak unduh berlaku 7 hari dan batas maksimum 5 kali pengunduhan.
  - Endpoint `/api/download/[token]` memvalidasi hak unduh dan men-stream master PDF langsung dari R2 privat.
- [x] **US-05.2 Halaman status pesanan `/pesanan/{kode}`** (Must · MVP)
  - Akses via token URL atau kode pesanan + email; menampilkan sisa kuota unduh dan tombol unduh aktif (ber-noindex).
- [x] **US-05.3 Email transaksional bukti bayar & unduhan** (Must · MVP)
  - Pengiriman email otomatis memuat rincian pesanan dan tautan unduh via `EmailProvider`.
  - Pencatatan antrean resiliensi di tabel `email_outbox`.
- [x] **US-05.4 Formulir kirim ulang tautan unduh** (Must · MVP)
  - Input kode pesanan & email di `/pesanan/pulihkan` dengan respon generik untuk mencegah kebocoran data.
  - Dibatasi maksimum 3 permintaan per jam per pesanan.
- [x] **US-05.5 Tombol dukungan pembeli WhatsApp** (Should · MVP)
  - Tautan WhatsApp ke admin dengan pesan pre-filled memuat kode pesanan.
- [x] **US-08.4 Kelola pesanan di panel admin** (Must · MVP)
  - Tabel pesanan dengan filter status, pencarian kode/email, re-issue hak unduh, tanda refund, dan ekspor CSV.

---

## Fase 4: Jasa Notasi (EP-06, US-08.5)
- [x] **US-06.1 Halaman penawaran layanan `/jasa-tulis`** (Must · MVP)
  - Penjelasan 3 jenis layanan (transkripsi balok-angka, aransemen SATB, iringan organ/piano), tabel rentang harga, estimasi waktu, dan FAQ.
- [x] **US-06.2 Formulir pemesanan jasa** (Must · MVP)
  - Input jenis jasa, nama, nomor WhatsApp (format Indonesia), catatan kebutuhan; validasi Turnstile.
  - Menghasilkan kode permintaan unik `SRV-AAMMDD-XXXX` berstatus `review`.
- [x] **US-06.3 Unggah referensi langsung ke R2 [R10]** (Must · MVP)
  - Endpoint `/api/jasa/presign-upload` menerbitkan presigned PUT URL berumur pendek ke R2 prefix `/temp/`.
  - Validasi tipe dan batas ukuran: audio ≤ 50MB, gambar/PDF ≤ 15MB, maks 5 berkas per permintaan.
  - Komponen uploader frontend menampilkan progress bar pengunggahan dan opsi retry.
- [x] **US-06.4 Konfirmasi permintaan & notifikasi admin** (Must · MVP)
  - Halaman konfirmasi menampilkan kode permintaan dan tombol hubungi admin via WhatsApp.
  - Pengiriman notifikasi email otomatis ke admin terkait permintaan baru.
- [x] **US-06.5 Penawaran harga & estimasi jasa** (Must · MVP)
  - Admin menginput harga penawaran dan estimasi hari pengerjaan melalui panel admin (status menjadi `quoted`).
- [x] **US-06.6 Alur pembayaran jasa (MVP manual) [R15]** (Should · MVP)
  - Pencatatan pembayaran DP 50% (status `in_progress`) dan konfirmasi pelunasan sebelum penyerahan hasil.
- [x] **US-06.7 Penyerahan hasil pekerjaan jasa** (Must · MVP)
  - Admin mengunggah berkas hasil jadi ke R2 privat.
  - Sistem menerbitkan tautan bertoken aman (mekanisme EP-05) untuk diunduh klien; status menjadi `completed`.
- [x] **US-08.5 Kelola permintaan jasa di panel admin** (Must · MVP)
  - Antarmuka daftar permohonan jasa, unduh berkas referensi klien, catatan internal admin, dan form upload hasil.

---

## Fase 5: Blog, SEO, Legal, dan Analitik (EP-07, EP-09, US-08.6)
- [x] **US-07.1 Daftar dan detail artikel blog [R6]** (Must · MVP)
  - Blog statis (SSG) berbasis Astro Content Collections (`src/content/blog/*.md`).
  - Halaman daftar artikel berpaginasi dan halaman detail artikel lengkap dengan estimasi waktu baca.
- [x] **US-07.2 Rekomendasi partitur kontekstual di blog** (Should · MVP)
  - Metadata artikel menautkan 1–3 partitur terkait yang ditampilkan sebagai kartu partitur di akhir artikel.
- [x] **US-07.3 Penyediaan konten blog awal** (Must · MVP)
  - Minimal 6 artikel awal edukasi musik liturgi tersedia dalam repository.
- [x] **US-08.6 Dasbor ringkas admin** (Should · MVP)
  - Visualisasi ringkas total pendapatan, volume pesanan, rasio konversi, partitur terpopuler, dan status antrean jasa.
- [x] **US-09.1 SEO teknis & optimasi mesin pencari** (Must · MVP)
  - Sitemap dinamis (`/sitemap.xml`), robots.txt, tag canonical, Open Graph meta tags, dan schema.org Structured Data.
  - Tag `noindex` pada seluruh rute admin dan halaman pesanan privat.
- [x] **US-09.2 Analitik privasi tanpa cookie** (Must · MVP)
  - Instrumentasi Cloudflare Web Analytics dan pelacakan event kunci funnel (lihat, putar, beli, bayar, unduh) tanpa menyimpan PII.
- [x] **US-09.3 Halaman hukum dan legalitas [R11]** (Must · MVP)
  - Penerbitan halaman Syarat & Ketentuan, Kebijakan Privasi (UU PDP No. 27/2022), Kebijakan Hak Cipta, dan Kontak.
- [x] **US-09.4 Prosedur permohonan takedown cepat** (Must · MVP)
  - Formulir takedown publik di `/legal/takedown` dan aksi unpublish/soft-delete partitur instan di panel admin.

---

## Fase 6: Pengerasan dan Pra-Peluncuran (Hardening & Launch)
- [x] **F6.1 Pengujian Keamanan Webhook & Pembayaran**:
  - Validasi penolakan webhook dengan signature tidak valid.
  - Validasi idempotensi webhook ganda (tidak menerbitkan token ganda).
  - Validasi penolakan pembayaran jika nominal berbeda dari nominal pesanan server.
- [x] **F6.2 Pengujian Keamanan Hak Unduh**:
  - Penolakan akses master PDF tanpa token atau token tidak sah (HTTP 401/403).
  - Penolakan akses jika token hak unduh telah kedaluwarsa (>7 hari) atau kuota habis (>5 unduhan).
- [x] **F6.3 Pengujian Keamanan Presigned Upload**:
  - Penolakan unggahan presigned dengan MIME type atau ekstensi berkas di luar whitelist.
  - Penolakan presign ke lokasi kunci di luar prefix `/temp/`.
- [x] **F6.4 Pengujian Keamanan Panel Admin**:
  - Verifikasi penolakan akses `/admin` tanpa token Cloudflare Access sah di lingkungan staging/produksi.
- [x] **F6.5 Audit Performa Web Vitals**:
  - Verifikasi LCP p75 ≤ 2,5 detik (target optimal ≤ 1,5 detik) pada perangkat mobile Android.
  - Verifikasi CLS ≤ 0,05 dan INP ≤ 200ms.
- [x] **F6.6 Audit Aksesibilitas & Responsivitas**:
  - Verifikasi WCAG 2.1 AA (kontras warna teks & elemen kontrol).
  - Verifikasi tata letak tanpa overflow horizontal pada lebar layar 360px.
- [x] **F6.7 Pemenuhan Go-Live Checklist (Bagian 5.1 PRD)**:
  - Pemeriksaan kelengkapan izin hak cipta katalog awal.
  - Uji end-to-end sandbox transaksi nyata dan pengunduhan PDF.
  - Pembuatan dokumen panduan deployment dan runbook operasional.

---
*Status: Selesai Fase 0 Bagian E.*
