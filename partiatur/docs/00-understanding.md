# Pemahaman Proyek LiturgiNotes (Fase 0)

Dokumen ini disusun sebagai artefak perencanaan Fase 0 berdasarkan pembacaan menyeluruh terhadap `docs/PRD.md` (Bagian 0 sampai Lampiran A) dan telaah dokumentasi resmi terkini platform Cloudflare, Astro, Drizzle, Turnstile, serta integrasi terkait.

---

## 1. Ringkasan Pemahaman (Maksimal 15 Poin)

1. **Visi & Model Bisnis**: LiturgiNotes adalah platform freemium web musik liturgi Katolik di Indonesia yang menyediakan partitur terkurasi (melodi pokok gratis, aransemen SATB/iringan berbayar per judul), blog edukasi, dan layanan jasa penulisan/aransemen notasi.
2. **Karakteristik Pengguna Utama**: Berfokus mobile-first (Android, layar mulai 360px, koneksi seluler 3G/4G) bagi dirigen paroki, organis gereja, seksi liturgi lingkungan, serta pemesan jasa notasi tanpa kewajiban membuat akun.
3. **Arsitektur Tanpa Server (Cloudflare)**: Berjalan di atas Cloudflare Workers (dengan Astro SSR + Cloudflare Adapter), Cloudflare D1 (database relasional SQLite berbasis Durable Object), Cloudflare R2 (object storage publik & privat), Turnstile, dan Cloudflare Access.
4. **Prinsip Keamanan Inti ("Secure by Design")**: Berkas master PDF dan berkas hasil jasa hanya berada di bucket R2 privat dan tidak pernah memiliki URL publik langsung. Akses unduhan hanya dimungkinkan melalui hak unduh yang divalidasi server dan dibatasi waktu serta kuota.
5. **Proteksi Pratinjau Fremium (R1 & EP-03)**: Melodi pokok/halaman 1 beresolusi tinggi di R2 publik; halaman SATB terkunci disajikan dari gambar resolusi rendah yang telah di-blur secara destruktif sejak offline pipeline (bukan blur CSS di klien). Blur CSS, proteksi klik kanan, dragstart, dan watermark hanya merupakan lapisan pelengkap (defense in depth).
6. **Sampel Audio Fisik 30 Detik (R12 & US-02.3)**: Berkas audio pratinjau dipotong fisik maksimum 30 detik dengan bitrate rendah di R2 publik. Tidak mengandalkan pembatasan durasi di tag HTML audio player.
7. **Pola Unduhan Bertoken (R3, R4 & US-05.1)**: Setelah pesanan berstatus `paid`, diterbitkan token kriptografis acak (minimal 128 bit, disimpan sebagai hash SHA-256). Hak unduh berlaku 7 hari dengan batas maksimum 5 kali pengunduhan. Setiap klik unduh menerbitkan akses sementara 15 menit via stream Worker atau presigned URL R2.
8. **Checkout QRIS Tanpa Akun (EP-04)**: Checkout instan hanya meminta email (wajib) dan WhatsApp (opsional). Nominal transaksi diverifikasi dan ditentukan sepihak oleh server. Pencegahan duplikasi pesanan pending identik dalam rentang 5 menit.
9. **Idempotensi & Transaksional Webhook (R9 & US-04.3)**: Webhook pembayaran memverifikasi tanda tangan HMAC/SHA512, mencocokkan kode pesanan dan nominal, idempoten melalui pencatatan di tabel `webhook_events`, serta memutasi status pesanan ke `paid` dan menerbitkan hak unduh dalam satu transaksi batch atomik D1.
10. **Cadangan Status & Rekonsiliasi (US-04.4, US-04.6)**: Polling berkala di frontend (3–5 detik), fallback tombol "Saya sudah bayar" dengan pemanggilan API Get Status penyedia pembayaran ke backend, serta cron rekonsiliasi terjadwal.
11. **Alur Jasa Tulis Notasi (EP-06 & R10, R15)**: Formulir publik dengan validasi nomor HP Indonesia dan Turnstile. Pengunggahan referensi klien memanfaatkan presigned PUT URL berumur pendek langsung ke R2 prefix `/temp` (audio ≤ 50MB, gambar/PDF ≤ 15MB). Alur DP 50% dan pelunasan bertahap.
12. **Panel Admin Terisolasi (R7 & EP-08)**: Seluruh rute `/admin` dan `/api/admin` diproteksi Cloudflare Access dengan verifikasi kriptografis JWT (`Cf-Access-Jwt-Assertion`) via JWKS di server menggunakan library `jose`. Bypass hanya diizinkan bila `ENV=development`.
13. **Manajemen Konten Blog (R6 & EP-07)**: Artikel blog berbasis Markdown/MDX yang dikelola via Astro Content Collections di repository (SSG), menunda tabel `articles` di D1 demi efisiensi kuota.
14. **Efisiensi Cloudflare Free Tier**: D1 dibatasi 5M baris baca/hari, 100k tulis/hari, 500MB storage; Workers Free dibatasi 100k request/hari dan 10ms CPU time/request. Desain query wajib terindeks, bebas N+1, dan memanfaatkan edge caching SWR (`CDN-Cache-Control` / `stale-while-revalidate`).
15. **Abstraksi Adapter Vendor**: Sistem pembayaran dan email diisolasi di balik interface `PaymentProvider` dan `EmailProvider`, dengan implementasi Mock untuk local development/testing dan implementasi sandbox (Midtrans default).

---

## 2. Pemahaman Mendalam atas Rekomendasi R1–R15

| ID | Topik | Analisis & Implementasi Teknis |
|---|---|---|
| **R1** | Keamanan pratinjau | Aset gambar halaman terkunci di-render dan di-blur secara destruktif saat pembentukan aset offline (`scripts/asset-pipeline.ts`). Tab Network DevTools tidak akan pernah mengekspos notasi asli sebelum lunas. |
| **R2** | Jebakan blur saat fokus hilang | Event `window.onblur` hanya diaktifkan di desktop (`window.matchMedia('(hover: hover) and (pointer: fine)').matches`) dan dinonaktifkan di halaman `/checkout` atau modal pembayaran agar tidak mengganggu perpindahan ke m-banking. |
| **R3** | Masa berlaku unduhan | Token hak unduh disimpan berupa hash kriptografis dengan TTL 7 hari dan counter 5 kali unduhan. Tautan akses sementara per klik unduh berumur 15 menit. |
| **R4** | Mekanisme pengiriman file | Menggunakan Worker membaca R2 privat melalui binding bawaan (`env.PRIVATE_BUCKET.get()`) dengan verifikasi token di D1, lalu di-stream langsung ke response browser. Bebas dependensi S3 credentials di runtime unduhan publik. |
| **R5** | Rendering katalog & detail | Rute `/katalog/*` dan `/partitur/*` menggunakan SSR (`prerender = false`) dengan edge caching Cloudflare via header `CDN-Cache-Control: s-maxage=..., stale-while-revalidate=...`. Halaman blog dan legal menggunakan SSG (`prerender = true`). |
| **R6** | Penyimpanan blog | Blog dikelola sebagai Astro Content Collections (`src/content/blog/*.md`). Tanpa beban baca/tulis D1. |
| **R7** | Panel admin | Rute `/admin/*` dan `/api/admin/*` diverifikasi oleh middleware server yang memvalidasi JWT Cloudflare Access melalui JWKS publik Cloudflare Team Domain. |
| **R8** | Email & pemulihan tautan | Email transaksional dikirim via `EmailProvider`. Pemulihan tautan mandiri di `/pesanan/pulihkan` dengan respons generik untuk mencegah user enumeration. |
| **R9** | Pengamanan pembayaran | Verifikasi signature SHA-512 `hash(order_id + status_code + gross_amount + server_key)`, pemeriksaan nominal mutlak, penyimpanan raw payload di tabel `webhook_events`, dan eksekusi perubahan order + entitlement dalam batch D1. |
| **R10** | Anti-penyalahgunaan | Turnstile Siteverify API pada endpoint `/api/checkout`, `/api/download/free`, `/api/jasa/request`, `/api/jasa/presign-upload`, dan `/api/order/recover`. Dilengkapi rate limiting di level IP. |
| **R11** | Hak cipta & hukum | Kebijakan kurasi konten, form takedown cepat di `/legal/takedown` dengan aksi admin soft-delete/unpublish seketika, dan kepatuhan UU PDP (retensi data minimal). |
| **R12** | Sampel audio | Pemotongan fisik MP3/M4A maksimum 30 detik bitrate 96-128kbps pada CLI script sebelum berkas diunggah ke R2 publik. |
| **R13** | Versi framework | Astro versi stabil terbaru (Astro v7 / v5+) dengan `@astrojs/cloudflare` mode server/workers, dijalankan menggunakan `pnpm`. |
| **R14** | Target KPI | Target berjenjang: konversi 1–3% setelah baseline 90 hari; LCP p75 ≤ 2,5 detik (wajib) dan target optimal ≤ 1,5 detik. |
| **R15** | Pembayaran jasa | Status permintaan jasa diperluas: `review` -> `quoted` -> `dp_paid` -> `in_progress` -> `paid_full` -> `completed`. Penyerahan hasil menggunakan token hak unduh berumur pendek. |

---

## 3. Daftar Ambiguitas & Default Usulan

| No | Ambiguitas di PRD | Default Usulan (Paling Aman) | Rujukan Keputusan |
|---|---|---|---|
| 1 | **Status Usaha & Vendor Pembayaran**: Midtrans vs Mayar vs Lainnya. | Menggunakan arsitektur adapter `PaymentProvider` dengan Midtrans Core API (QRIS via GoPay acquirer) sebagai default sandbox dan `MockPaymentProvider` untuk dev/test. | `docs/decisions.md` (DEC-01) |
| 2 | **Format Unduhan Melodi Pokok Gratis**: PDF atau hanya tampilan layar? | Disediakan tombol unduh master PDF melodi pokok dengan token gratis ber-rate limit dan Turnstile, agar praktis dicetak oleh seksi liturgi (sesuai Persona P3). | `docs/decisions.md` (DEC-02) |
| 3 | **Alur Pembayaran Jasa MVP (US-06.6)**: Manual chat WhatsApp vs QRIS otomatis. | Di Fase MVP, penagihan DP dan pelunasan dapat dibuatkan order manual QRIS atau payment link oleh admin, status dicatat di panel admin. | `docs/decisions.md` (DEC-03) |
| 4 | **Penyedia Email Transaksional**: Vendor belum ditentukan secara definitif. | Abstraksi `EmailProvider` dengan implementasi Resend / Cloudflare MailChannels adapter, serta `MockEmailProvider` default yang mencatat ke log dan outbox D1. | `docs/decisions.md` (DEC-04) |
| 5 | **Metode Verifikasi Admin di Dev Lokal**: Cloudflare Access tidak aktif di localhost. | Di lingkungan development (`ENV=development` atau `import.meta.env.DEV`), middleware mengaktifkan Mock Admin Header (`x-admin-dev-bypass: true` atau mock cookie), sedangkan di staging/production wajib memvalidasi JWT Access. | `docs/decisions.md` (DEC-05) |
| 6 | **Pencarian Katalog (FTS5 vs LIKE)**: Dipertimbangkan antara fleksibilitas dan kuota D1. | Pada katalog MVP (volume < 500 judul), menggunakan query SQL `LIKE %term%` yang dinormalisasi huruf kecil tanpa tanda baca pada kolom terindeks (`title_normalized`, `composer_normalized`) untuk menghemat kompleksitas FTS5 dan kuota tulis. | `docs/decisions.md` (DEC-06) |

---

## 4. Analisis Risiko Teknis & Mitigasi

| ID | Risiko Teknis | Dampak | Mitigasi Terencana |
|---|---|---|---|
| **RK-T01** | Batas CPU Time 10ms pada Workers Free Tier | Eksekusi SSR atau verifikasi kriptografi yang berat berpotensi memicu Error 1102 (*Exceeded CPU Limit*). | Hindari pemrosesan komputasi berat di Workers (semua pemrosesan audio/PDF dilakukan offline di CLI). Gunakan library kripto Web Crypto API / `jose` yang efisien. Optimalkan render Astro tanpa hidrasi komponen berlebih. |
| **RK-T02** | Batas Kuota Baca D1 (5M baris/hari) | Lonjakan pengunjung pada hari raya liturgi (Paskah, Natal) dapat menghabiskan kuota baca. | Pasang HTTP edge cache agresif (`stale-while-revalidate`) pada halaman katalog dan detail partitur sehingga 90%+ request ditangani edge cache tanpa menyentuh D1. |
| **RK-T03** | Transaksi Atomik D1 Tanpa Interaktif Transaction | D1 tidak mendukung transaksi `BEGIN ... COMMIT` interaktif bergaya PostgreSQL/MySQL biasa. | Gunakan fitur batch atomik `env.DB.batch([...preparedStatements])` atau `db.batch([...])` pada Drizzle untuk memastikan idempotensi webhook dan pembaruan pesanan/hak unduh bersifat all-or-nothing. |
| **RK-T04** | Kebocoran Master PDF Akibat Direct Object Reference | ID pesanan atau token dapat ditebak bila formatnya berurutan (*predictable*). | Token unduhan dibuat menggunakan `crypto.getRandomValues()` minimal 128 bit entropi acak tinggi, disimpan dalam bentuk hash SHA-256 di basis data, dan kunci objek R2 disimpan secara acak terisolasi. |
| **RK-T05** | Kegagalan Webhook Provider atau Jaringan Seluler Pembeli | Pembeli sudah membayar di m-banking namun webhook terlambat sampai, atau pembeli menutup browser sebelum halaman teralihkan. | Disediakan polling otomatis tiap 4 detik di halaman checkout, tombol "Saya Sudah Bayar" dengan server-side status check langsung ke provider, pengiriman tautan via email outbox, dan halaman pemulihan pesanan di `/pesanan/pulihkan`. |
| **RK-T06** | Spamming Unggahan Berkas Referensi Jasa ke R2 | Penyerang mengisi R2 dengan berkas sampah lewat presigned URL. | Presigned PUT dibatasi TTL 15 menit, terikat nama file unik acak di bawah prefix `/temp/`, validasi MIME type dan ukuran berkas maksimum di server sebelum URL diterbitkan, serta Turnstile wajib sebelum presign diizinkan. Dibuat Lifecycle rule pembersihan berkas `/temp/` setelah 7 hari. |

---
*Status: Selesai Fase 0 Bagian C.*
