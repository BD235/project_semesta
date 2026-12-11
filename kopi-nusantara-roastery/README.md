# Kopi Nusantara Roastery

Landing page statis untuk roastery kopi single-origin Nusantara. Satu halaman, responsif, dengan katalog interaktif dan alur pesanan yang berakhir di WhatsApp.

Semua halaman di-prerender saat build. Tidak ada server aplikasi, database, atau API internal.

## Fitur

- Navbar sticky dengan glass blur, menu mobile native, dan penanda section aktif.
- Hero dengan foto lokal teroptimasi, metrik kepercayaan, dan animasi masuk yang ringan.
- Bento keunggulan dengan reveal saat scroll.
- Katalog interaktif: filter kategori, harga, catatan rasa, dan tombol **Pilih & Pesan**.
- Pemilihan produk dari katalog langsung mengisi formulir pesanan dan scroll ke bagian kontak, termasuk saat island formulir belum ter-hydrate.
- Testimoni carousel dengan kontrol keyboard dan indikator posisi.
- FAQ accordion aksesibel berbasis `bits-ui`, plus JSON-LD `FAQPage`.
- Formulir pesanan dengan validasi real-time, status loading 600 ms, ringkasan pesanan, dan tautan WhatsApp yang sudah ter-encode.
- Tema gelap carbon/ivory/amber, tipografi Inter self-hosted, dan reduced-motion support.
- Halaman 404, sitemap, robots, Open Graph image, serta konfigurasi Caddy siap produksi.

## Stack

| Bagian | Teknologi |
| --- | --- |
| Framework | Astro 7 (`output: 'static'`) |
| UI island | Svelte 5 (runes) |
| Styling | Tailwind CSS 4 + token `@theme` |
| Primitif UI | `bits-ui`, pola komponen ala shadcn-svelte, `tailwind-variants` |
| Animasi | GSAP + ScrollTrigger, CSS keyframes untuk hero |
| Ikon | `@lucide/astro` dan `@lucide/svelte` |
| Test | Vitest |
| Package manager | pnpm |

## Menjalankan

Prasyarat: Node.js `>=22.23.4` dan pnpm `12.16.1` (lihat `package.json`).

```bash
corepack enable
pnpm install
pnpm dev
```

Buka URL yang ditampilkan Astro, biasanya `http://localhost:4321`.

Build pertama memerlukan akses jaringan untuk mengunduh font Inter dari Fontsource. Setelah itu font disajikan sebagai aset lokal dari `/_astro/fonts/`.

Perintah lain:

```bash
pnpm check      # astro check + svelte-check
pnpm test       # Vitest, sekali jalan
pnpm build      # build statis ke dist/
pnpm preview    # pratinjau hasil build
pnpm verify     # check + test + build
```

Gunakan `pnpm` untuk semua perintah. Jangan mencampur dengan `npm` agar lockfile dan resolusi dependensi tetap konsisten.

## Struktur

```text
kopi-nusantara-roastery/
├── Caddyfile
├── .gitignore
├── .nvmrc
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── public/
│   ├── apple-touch-icon.png
│   ├── favicon.svg
│   ├── og-cover.jpg
│   ├── robots.txt
│   └── sitemap.xml
├── src/
│   ├── assets/
│   │   ├── hero-roastery.jpg
│   │   └── products/
│   ├── components/
│   │   ├── ui/               # Button, Badge, kelas form
│   │   ├── BentoFeatures.astro
│   │   ├── BrandLogo.astro
│   │   ├── FaqSection.svelte
│   │   ├── Footer.astro
│   │   ├── Hero.astro
│   │   ├── InteractiveCatalog.svelte
│   │   ├── Navbar.astro
│   │   ├── OrderForm.svelte
│   │   ├── SectionHeading.astro
│   │   ├── SocialIcon.astro
│   │   └── Testimonials.svelte
│   ├── layouts/BaseLayout.astro
│   ├── lib/                  # data, validasi, format, WhatsApp, event
│   ├── pages/
│   │   ├── 404.astro
│   │   └── index.astro
│   ├── scripts/
│   │   ├── motion.ts         # GSAP lazy + ScrollTrigger
│   │   └── navbar.ts
│   └── styles/global.css
├── tests/
├── astro.config.mjs
├── svelte.config.js
├── tsconfig.json
└── vitest.config.ts
```

## Kustomisasi brand

Sebagian besar konten pusat berada di `src/lib/`.

| File | Isi |
| --- | --- |
| `src/lib/site.ts` | Nama brand, nomor WhatsApp, email, alamat, jam, navigasi, sosial |
| `src/lib/catalog.ts` | Produk, harga, kategori, catatan rasa |
| `src/lib/testimonials.ts` | Testimoni |
| `src/lib/faq.ts` | Pertanyaan dan jawaban |
| `src/styles/global.css` | Token warna, font, animasi, container |
| `src/components/Hero.astro` | Headline dan metrik hero |
| `astro.config.mjs` | Domain `site` dan konfigurasi font |

**Wajib sebelum produksi:** ganti `site.whatsapp` dari `6281234567890` ke nomor asli. Nomor ini dipakai oleh semua tautan WhatsApp dan tombol konsultasi.

Checklist singkat:

1. Ganti nomor WhatsApp, email, alamat, dan tautan sosial di `src/lib/site.ts`.
2. Ganti domain di `astro.config.mjs`, `public/robots.txt`, `public/sitemap.xml`, `Caddyfile`, dan metadata `BaseLayout.astro` bila perlu.
3. Ganti foto di `src/assets/` dan sesuaikan `src/lib/product-images.ts` serta `imageAlt`.
4. Perbarui `public/og-cover.jpg` (1200×630) dan `public/apple-touch-icon.png` (180×180).
5. Sesuaikan katalog, testimoni, dan FAQ agar sesuai bisnis Anda.
6. Jalankan `pnpm verify`.

## Alur pesanan

1. Pengunjung memilih produk di katalog.
2. `InteractiveCatalog.svelte` memublikasikan `kn:order-select` dan menyimpan pilihan di `data-order-product` pada elemen `<html>`.
3. Isian produk di formulir diperbarui. Mekanisme dataset memastikan pilihan tidak hilang jika island formulir belum ter-hydrate saat tombol diklik.
4. Formulir divalidasi di setiap blur dan saat submit. Jika valid, `submitOrder()` mensimulasikan proses 600 ms.
5. Ringkasan pesanan tampil. Tautan **Kirim Pesanan via WhatsApp** membuka `wa.me` dengan pesan yang sudah di-URI-encode.

Titik integrasi backend ada di `src/lib/order-service.ts`. Ganti simulasi `setTimeout` dengan `fetch` ke endpoint Anda. Tautan WhatsApp tetap bisa dipakai sebagai fallback.

## Deployment dengan Caddy

### 1. Build

```bash
pnpm install --frozen-lockfile
pnpm verify
```

Hasil build ada di `dist/`.

### 2. Unggah ke server

```bash
sudo mkdir -p /var/www/kopi-nusantara-roastery
rsync -av --delete dist/ user@server:/var/www/kopi-nusantara-roastery/dist/
```

### 3. Pasang Caddyfile

`Caddyfile` di root proyek sudah memuat:

- HTTPS otomatis dan redirect `www` ke apex.
- Cache immutable untuk `/_astro/*`.
- Cache seminggu untuk aset publik.
- `no-cache` untuk HTML.
- Security headers dan CSP.
- Halaman 404 dari `404.html`.

Salin konfigurasi ke server, lalu sesuaikan domain dan path root bila berbeda:

```bash
sudo cp Caddyfile /etc/caddy/Caddyfile
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

Caddy akan mengurus sertifikat TLS. Pastikan DNS `A`/`AAAA` untuk domain sudah mengarah ke server dan port 80/443 terbuka.

### 4. Verifikasi produksi

```bash
curl -I https://kopinusantara.id
curl -s https://kopinusantara.id | grep -o '<title>[^<]*</title>'
```

Periksa juga:

- Tautan WhatsApp memakai nomor asli.
- `https://kopinusantara.id/robots.txt` dan `/sitemap.xml` dapat diakses.
- Halaman 404 mengembalikan status 404.
- Gambar produk tampil dan tidak ada layout shift.

### Update rilis

```bash
pnpm build
rsync -av --delete dist/ user@server:/var/www/kopi-nusantara-roastery/dist/
```

Karena aset Astro memakai hash pada nama file, cache immutable aman dipakai. HTML selalu diambil ulang.

## Performa dan aksesibilitas

- Hero image `loading="eager"` + `fetchpriority="high"`. Gambar produk `loading="lazy"` dan dimensi eksplisit.
- Container gambar memakai aspect ratio agar CLS minimal.
- Animasi hanya memakai `transform` dan `opacity`; GSAP dimuat dinamis dan dilewati saat `prefers-reduced-motion: reduce`.
- Headline hero memakai CSS keyframes agar LCP tidak menunggu hidrasi.
- Formulir memakai label eksplisit, `aria-invalid`, `aria-describedby`, fokus ke field pertama yang error, dan status sukses yang difokuskan.
- Navigasi mobile memakai `<details>` sehingga tetap berfungsi tanpa JavaScript.
- Ada fallback `<noscript>` ke WhatsApp.
- Font Inter diambil dari Fontsource saat build dan disajikan dari domain sendiri.

## Test

```bash
pnpm test
```

Test mencakup:

- Integritas data katalog dan filter.
- Format harga Rupiah.
- Normalisasi dan validasi nomor WhatsApp.
- Penyusunan pesan dan URL WhatsApp.
- Validasi seluruh field formulir.
- Durasi simulasi pengiriman pesanan.

## Kredit foto

Foto berasal dari Unsplash dan disimpan ulang secara lokal, lalu di-crop serta di-grade agar konsisten dengan tema gelap.

- Hero: [photo-1442512595331-e89e73853f31](https://images.unsplash.com/photo-1442512595331-e89e73853f31)
- Gayo Aceh: [photo-1447933601403-0c6688de566e](https://images.unsplash.com/photo-1447933601403-0c6688de566e)
- Toraja Sapan: [photo-1559525839-b184a4d698c7](https://images.unsplash.com/photo-1559525839-b184a4d698c7)
- Kintamani Honey: [photo-1512568400610-62da28bc8a13](https://images.unsplash.com/photo-1512568400610-62da28bc8a13)
- Flores Bajawa: [photo-1587734195503-904fca47e0e9](https://images.unsplash.com/photo-1587734195503-904fca47e0e9)
- Cafe Starter: [photo-1511081692775-05d0f180a065](https://images.unsplash.com/photo-1511081692775-05d0f180a065)
- Bisnis 20 kg: [photo-1611854779393-1b2da9d400fe](https://images.unsplash.com/photo-1611854779393-1b2da9d400fe)

Lisensi Unsplash tidak mewajibkan atribusi, tetapi kredit ini disertakan untuk kejelasan sumber.
