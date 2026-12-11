# Keputusan Arsitektur & Catatan Asumsi (LiturgiNotes)

Dokumen ini mencatat keputusan arsitektur, asumsi teknis, dan deviasi/klarifikasi yang dibuat selama pengerjaan proyek LiturgiNotes sesuai Aturan Utama 3 & 5. PRD (`docs/PRD.md`) tetap menjadi satu-satunya sumber kebenaran persyaratan produk.

---

## Log Keputusan Arsitektur (Decisions Record)

### DEC-01: Penyedia Pembayaran Default (Adapter Pattern)
- **Konteks**: PRD Bagian 0 (R9), Bagian 1.6, dan Bagian 8.2 menyebutkan vendor pembayaran belum difinalisasi (antara Midtrans, Mayar, atau lainnya).
- **Keputusan**: Dibuat layer abstraksi `PaymentProvider` dengan method `createQris`, `verifyWebhook`, dan `getStatus`. Disediakan implementasi `MockPaymentProvider` untuk keperluan test/development offline, dan `MidtransPaymentProvider` (Core API QRIS dengan acquirer GoPay) sebagai implementasi sandbox default.
- **Rasional**: Mencegah keterikatan erat (*vendor lock-in*) pada satu gateway pembayaran dan memungkinkan switching vendor tanpa mengubah alur logika checkout di core application.

### DEC-02: Format Unduhan Melodi Pokok Gratis
- **Konteks**: PRD Bagian 8.5 menanyakan apakah melodi pokok gratis dapat diunduh sebagai PDF atau hanya dilihat di layar.
- **Keputusan**: Sesuai Persona P3 (Seksi Liturgi yang butuh mencetak panduan ibadat) dan US-02.4, sistem menyediakan tombol unduh master PDF melodi pokok. Pengunduhan dilindungi Cloudflare Turnstile dan rate-limiting IP untuk mencegah scraping massal.
- **Rasional**: Mendukung adopsi pengguna liturgi di paroki sambil tetap menjaga kontrol lalu lintas server.

### DEC-03: Alur Pembayaran Jasa Notasi MVP
- **Konteks**: PRD Bagian 3 (US-06.6) dan Bagian 8.8 mendefinisikan alur pembayaran jasa (DP 50% dan pelunasan). MVP manual, P2 otomatis.
- **Keputusan**: Pada MVP Fase 4, admin dapat menginput penawaran nominal di Panel Admin, menghasilkan invoice/instruksi pembayaran (atau tautan QRIS manual via payment provider), dan mencatat konfirmasi pembayaran DP/lunas di admin panel untuk mengubah status ke `in_progress` atau `completed`.
- **Rasional**: Memenuhi kebutuhan pencatatan dan status tracking transparan tanpa menambah kompleksitas modul billing otomatis multi-tahap yang dijadwalkan pada Phase 2.

### DEC-04: Penyedia Email Transaksional (Adapter Pattern)
- **Konteks**: PRD Bagian 1.6 & 4.4 menyebut dependensi email transaksional dan tabel outbox D1 untuk ketahanan pengiriman.
- **Keputusan**: Dibuat abstraksi `EmailProvider` dengan `MockEmailProvider` (mencatat email ke console log dan tabel `email_outbox`) serta adapter untuk REST API penyedia email (Resend atau Cloudflare MailChannels).
- **Rasional**: Sistem dapat diuji secara penuh tanpa memerlukan kredensial SMTP/API live di lingkungan lokal/CI.

### DEC-05: Autentikasi Admin di Lingkungan Development
- **Konteks**: PRD Bagian 3 (US-08.1) mewajibkan proteksi Cloudflare Access dengan verifikasi JWT di server untuk rute `/admin` dan `/api/admin`. Cloudflare Access tidak dapat dijalankan secara native di server development lokal tanpa tunnel.
- **Keputusan**: Middleware autentikasi server memeriksa environment. Jika `NODE_ENV === 'development'` atau `ENV === 'development'`, middleware mengizinkan bypass sesi lokal jika header `x-admin-dev-bypass: true` disertakan atau cookie sesi dev lokal ada. Pada lingkungan selain development, bypass dinonaktifkan secara absolut dan validasi JWT RS256 terhadap JWKS Cloudflare Access wajib lolos.
- **Rasional**: Menjamin keamanan mutlak di produksi tanpa menghambat proses pengembangan dan pengujian lokal tim pengembang.

### DEC-06: Strategi Pencarian Partitur MVP
- **Konteks**: PRD Bagian 3 (US-01.3) mempertimbangkan antara SQLite FTS5 atau pola kueri `LIKE` dengan menimbang biaya baca D1.
- **Keputusan**: Untuk fase MVP dengan katalog awal ratusan judul, implementasi pencarian menggunakan normalisasi teks (case-folding dan pembersihan tanda baca) yang disimpan pada kolom indeks `title_normalized` dan `composer_normalized`, dieksekusi dengan klausa `LIKE ?` terindeks.
- **Rasional**: Menghemat alokasi tabel virtual FTS5, menjaga D1 query statement di bawah batas 100KB, dan menekan kuota tulis D1 saat seeding dan penambahan partitur. Pencarian FTS5 tetap dialokasikan untuk Phase 2 saat katalog melampaui 1.000 judul.

### DEC-08: Penyesuaian Nama Aplikasi Menjadi "Partiatur"
- **Konteks**: Berdasarkan keputusan produk pada Tahap Clean Code & Redesain UI, nama aplikasi diperbarui dari "LiturgiNotes" menjadi "Partiatur".
- **Keputusan**: Seluruh teks antarmuka publik, judul halaman, dan identitas merek disesuaikan menjadi Partiatur. Nama basis data atau pengikatan infrastruktur Cloudflare tetap kompatibel.
- **Rasional**: Memperkuat identitas produk musik liturgi yang elegan, berwibawa, dan mudah diingat bagi dirigen dan organis Katolik.

### DEC-09: Penghapusan Menyeluruh Fitur Pratinjau Audio Publik (Deviasi PRD C1)
- **Konteks**: Evaluasi produk menetapkan bahwa fitur pemutar sampel audio 30 detik publik (US-02.3, R12, bagian audio US-08.3, event analitik `play_sample`) dihilangkan untuk menjaga fokus produk pada pratinjau visual partitur beresolusi tinggi, menekan biaya penyimpanan/bandwidth, serta menyederhanakan antarmuka.
- **Keputusan**:
  1. Komponen pemutar audio (`AudioPlayer.astro`) dan pemutar HTML5 dihapus dari seluruh halaman.
  2. Kolom basis data `sample_audio_path` dihapus dari tabel `scores` (migrasi D1 `0001_dry_joseph.sql`).
  3. Form admin, validasi kelengkapan sebelum terbit, pipeline generator SVG/audio, dan CSP `media-src` dibersihkan dari audio sampel.
  4. **PENGECUALIAN PENTING (Kelompok B)**: Fitur unggahan berkas audio referensi oleh klien pada formulir jasa notasi (EP-06: `.mp3`, `.m4a`, `.wav` maks. 50 MB via presigned PUT ke `/temp/`) TETAP DIPERTAHANKAN sepenuhnya karena merupakan masukan penting dari pelanggan.
- **Rasional**: Sesuai arahan C1, fokus keterlibatan diarahkan ke lembar musik visual (*Curiosity Gap* halaman 1 jernih & halaman 2 ter-blur destruktif).

### DEC-10: Sistem Desain daisyUI Semantic Tokens, Self-Hosted Fonts, dan Penyesuaian Kontras WCAG AA
- **Konteks**: Pelaksanaan C2 mengharuskan implementasi sistem desain berbasis token dari `DESIGN.md`, tipografi mandiri (self-host Source Serif 4 & Source Sans 3), penghapusan font eksternal Google Fonts, dan verifikasi rasio kontras WCAG AA untuk seluruh kombinasi warna teks dan latar.
- **Keputusan**:
  1. Font dimuat secara mandiri menggunakan paket `@fontsource/source-serif-4` dan `@fontsource/source-sans-3` dengan `font-display: swap` tanpa permintaan jaringan ke Google Fonts.
  2. Implementasi daisyUI v5 menggunakan custom semantic color theme (`partiatur-light` dan `partiatur-dark`) dengan penyesuaian token CSS variables dan eliminasi kelas Tailwind warna bawaan hard-coded (`amber-*`, `stone-*`, dsb.).
  3. **Penyesuaian Nilai Kontras Warna Peringatan (Warning Hex)**: Nilai awal token warning pada `DESIGN.md` (`#A8641B`) di atas latar kertas `base-100` (`#FBF7EF`) menghasilkan rasio kontras 4.36:1 (sedikit di bawah ambang batas minimal WCAG AA untuk teks reguler yaitu 4.5:1). Nilai hex disesuaikan menjadi `#9E5D15`, menghasilkan rasio kontras 4.88:1 pada `base-100` dan 5.21:1 pada putih murni (`#FFFFFF`), sehingga sepenuhnya memenuhi standar aksesibilitas WCAG AA.
  4. Komponen UI native dibangun murni dengan HTML/Astro tanpa pulau JavaScript (Zero JS by default) kecuali skrip interaksi terisolasi pada Zoom dan Dialog.

### DEC-11: Perombakan Desain Frontend Bergaya Editorial Print & Sheet Music Library (Litverse Edition)
- **Konteks**: Pengguna meminta perombakan menyeluruh tampilan frontend dan struktur navigasi agar mengikuti referensi visual *Editorial Print / Book & Sheet Music Library* (kertas krem `#FDF5E2`, garis grid tinta tegas `1px solid #1A1714`, bilah pencarian kuning mustard `#F3D53B`, aksen utama oranye terakota `#F2702C`, sudut siku `0px`, bilah samping ikon vertikal di desktop, panel inspektor kanan, serta header 3-sel & navigasi bawah di mobile).
- **Keputusan**:
  1. Memperbarui [`DESIGN.md`](file:///home/bdicky/projects/partiatur/DESIGN.md) dan [`src/assets/app.css`](file:///home/bdicky/projects/partiatur/src/assets/app.css) dengan token warna baru (`--color-base-100: #FDF5E2`, `--color-primary: #F2702C`, `--color-secondary: #F3D53B`, `--color-border-subtle: #1A1714`, `--radius-*: 0px`).
  2. Merombak `BaseLayout.astro` dan `Navbar.astro` menjadi arsitektur **3-Zona Editorial Grid** di desktop (Left Icon Rail Sidebar + Top Mustard Search & Identity Bar + Right Context/Settings Drawer) dan **3-Cell App Header + Fixed Bottom Navigation Bar** di mobile.
  3. Menyediakan **Panel Inspektor Cepat & Menu Sistem** di sisi kanan yang beradaptasi dengan fitur Partiatur (Katalog Masa Liturgi, Jasa Transkripsi & SATB, Pulihkan Unduhan, Artikel, Kebijakan Hak Cipta/Lisensi/Privasi/Takedown, dan Bantuan WhatsApp).
  4. Merombak halaman Detail Partitur (`/partitur/[slug]`) dengan tampilan **Hamparan Buku Partitur 2-Halaman (`PreviewViewer`)** disertai bilah aksi bawah berwarna oranye (`#F2702C`) dan kartu penawaran bergaya inspektor (`OfferCard` dengan kisi 3-kotak bersekat dan tabel metadata).
- **Rasional**: Menghadirkan pengalaman visual yang khas, rapi, responsif di mobile maupun desktop, berkinerja tinggi (*Zero JS by default*), dan tetap memenuhi standar aksesibilitas WCAG AA serta kebijakan keamanan CSP.

---
*Status: Diperbarui pada Tahap Perombakan Desain Editorial Print (DEC-11).*

