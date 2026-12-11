# DESIGN.md — Partiatur (Editorial Print & Sheet Music Library Edition)
Sumber kebenaran visual resmi. Seluruh komponen dan halaman wajib mematuhi panduan arsitektur visual ini.

## 1. Karakter & Identitas Visual
**Editorial Print, Hangat, Tegas, Terstruktur** — memadukan kehangatan lembar kertas partitur klasik (`#FDF5E2`) dengan garis kisi cetak (*editorial print grid* `1px solid #1A1714`), bilah kepala kuning mustard hangat (`#F3D53B`), serta aksen utama oranye terakota/vermilion (`#F2702C`).
Tampilan terasa seperti **aplikasi perpustakaan buku & partitur musik modern bergaya Litverse**: bersih, berbingkai tegas, tanpa dekorasi kabur, dan sangat mudah dinavigasi baik di layar ponsel `360px` maupun layar desktop `1280px+`.

## 2. Pengguna & Perangkat
Dirigen, organis, dan seksi liturgi usia 25–55 tahun, menggunakan ponsel Android (`360px`) maupun laptop/tablet (`1024px–1440px`) di ruang latihan atau gereja.
- Kontras tinggi (garis tepi tinta `1px solid #1A1714` yang tegas).
- Target sentuh minimal `44×44px` pada semua tombol, tab, dan navigasi bawah/samping.

## 3. Tipografi
- **Judul & Identitas Merek (`--font-serif`)**: `Source Serif 4` (bobot `600`), self-hosted (`@fontsource/source-serif-4`), `font-display: swap`.
- **Isi & Antarmuka (`--font-sans`)**: `Source Sans 3` (bobot `400`, `600`, `700`), self-hosted (`@fontsource/source-sans-3`).
- **Label Teknis, Tabel Metadata & Elemen Editorial (`--font-mono`)**: Stack monospace sistem dan editorial (`'DM Mono', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`) untuk memberikan nuansa katalog cetak/mesin ketik yang rapi pada label metadata, kode pesanan, dan tab kategori.
- **Skala ukuran (mobile / desktop)**:
  - H1: `28px` / `36px`
  - H2: `22px` / `28px`
  - H3: `18px` / `20px`
  - Isi (`text-body`): `16px`
  - Keterangan (`text-caption`): minimal `14px` (`0.875rem`) untuk seluruh informasi penting (`12px` / `text-badge` hanya untuk label badge/ikon navigasi kompak).
- Harga dan nomor halaman memakai angka tabular (`tabular-nums`).

## 4. Warna & Token Semantik
### Tema Terang (`partiatur-light` — Default)
- **Kanvas Luar (`--color-canvas-outer`)**: `#E6D7C3` (bingkai meja hangat di sekitar aplikasi desktop).
- **Kertas Utama (`base-100`)**: `#FDF5E2` (kertas partitur krem hangat).
- **Kertas Sekunder (`base-200`)**: `#F5E9CE` (krem gading untuk latar kartu sekunder/hover).
- **Kertas Tersier (`base-300`)**: `#E8D8B8` (pembatas/latar aktif sekunder).
- **Tinta Utama & Garis Grid (`base-content`)**: `#1A1714` (tinta hitam kecokelatan pekat).
- **Aksen Utama — Burnt Orange (`primary`)**: `#F2702C` dengan teks `primary-content #1A1714` (rasio kontras `4.61:1` WCAG AA untuk tombol, tab aktif, dan bar aksi bawah). Untuk teks aksen di atas kertas terang disediakan kelas `.text-primary-ink` (`#B8430A`, kontras `5.4:1` terhadap `#FDF5E2`).
- **Aksen Bilah Kepala — Mustard Gold (`secondary` / `--color-banner`)**: `#F3D53B` dengan teks `secondary-content #1A1714` (rasio kontras `10.5:1` WCAG AAA) untuk bilah pencarian atas, sub-header filter, dan penanda sorotan alat.
- **Netral (`neutral`)**: `#1A1714` dengan `neutral-content #FDF5E2`.
- **Status Semantik**:
  - `success`: `#266342` (`success-content #FDF5E2`)
  - `warning`: `#9E5D15` (`warning-content #FDF5E2`)
  - `error`: `#A32A2A` (`error-content #FDF5E2`)
  - `info`: `#23537A` (`info-content #FDF5E2`)

### Tema Gelap (`partiatur-dark`)
- `base-100`: `#181512`, `base-200`: `#221E19`, `base-300`: `#2E2822`, `base-content`: `#F5EBD6`
- `primary`: `#F2702C` (`primary-content #181512`)
- `secondary`: `#D4B429` (`secondary-content #181512`)

### Warna Masa Liturgi (Badge & Penanda Tepi)
- Adven & Prapaskah: Ungu `#5B3A7A`
- Natal & Paskah: Emas Liturgi `#B8893B`
- Masa Biasa: Hijau `#3E6B48`
- Pekan Suci: Merah `#A12B2B`

## 5. Arsitektur Tata Letak & Navigasi (App Shell)
Mengikuti struktur tata letak aplikasi perpustakaan editorial pada referensi desain:
1. **Desktop (`>= 1024px`) — 3-Zona Editorial Grid**:
   - **Bilah Samping Kiri (Left Icon Rail Sidebar, lebar `84px`, `border-r border-ink`)**:
     - Sel logo di bagian atas (`Music` / lambang Partiatur berwarna oranye `#F2702C`).
     - Menu Utama vertikal (Ikon Lucide + label teks di bawahnya):
       1. `Beranda` (`/`)
       2. `Katalog` (`/katalog`)
       3. `Jasa Notasi` (`/jasa-tulis`)
       4. `Unduhan` (`/pesanan/pulihkan`)
       5. `Artikel` (`/blog`)
     - Menu Bawah (`mt-auto`):
       1. `Info & Menu` (membuka panel kanan Informasi, Kebijakan & Layanan)
       2. `Bantuan` (tautan langsung konsultasi/bantuan WhatsApp)
       3. `Admin` (`/admin`)
   - **Bilah Kepala Atas (Top Search & Identity Bar, tinggi `64px`, `border-b border-ink`)**:
     - **Zona Tengah-Kiri (`flex-1`, latar kuning mustard `#F3D53B`, `border-r border-ink`)**: Kotak input pencarian berbingkai tegas (`bg-base-100 border border-ink`) dengan ikon kaca pembesar yang mengarah ke `/katalog`.
     - **Zona Identitas Kanan (`border-r border-ink`, `bg-base-100`)**: Menampilkan emblem liturgi + nama sistem **Partiatur** (`Perpustakaan Liturgi`) beserta pintasan cepat masa liturgi.
     - **Zona Tombol Panel Kanan (`w-16`, `bg-base-100`)**: Tombol buka/tutup panel kanan (`Info & Pengaturan Sistem`).
   - **Kolom Konten Utama & Panel Inspektor Kanan**:
     - Konten utama berada di kolom tengah (`flex-1 min-w-0`).
     - Panel kanan (`w-[340px] xl:w-[370px]`, `border-l border-ink`) menampilkan **Inspektor Cepat Partitur Pilihan** (pada Beranda/Katalog), **Kartu Penawaran & Spesifikasi Partitur** (pada Detail Partitur), atau **Panel Menu Informasi, Lisensi & Bantuan Sistem** (ketika tombol Info/Pengaturan ditekan).
2. **Mobile (`< 1024px`) — App Bar Atas + Bilah Navigasi Bawah**:
   - **Header Atas 3-Sel (`h-14`, `border-b border-ink`, `bg-base-100`)**:
     - Kiri (`w-14`, `border-r border-ink`): Tombol kembali (`←`) pada halaman dalam atau logo Partiatur pada Beranda.
     - Tengah (`flex-1`, rata tengah): Judul merek **`PARTIATUR`** (serif kapital) atau judul halaman aktif.
     - Kanan (`w-14`, `border-l border-ink`): Tombol buka Panel Menu/Informasi.
   - **Sub-Header Pencarian & Kategori (`bg-secondary #F3D53B`, `border-b border-ink`)**: Kotak pencarian berbingkai dan tab kategori/masa liturgi yang dapat digeser.
   - **Bottom Navigation Bar Lekat (`h-16`, `border-t border-ink`, `bg-base-100`, 5 kolom)**:
     - `Beranda` (`/`), `Katalog` (`/katalog`), `Jasa` (`/jasa-tulis`), `Unduhan` (`/pesanan/pulihkan`), dan `Info` (membuka drawer menu & kebijakan).

## 6. Bentuk, Garis & Sudut
- **Sudut Tegas (`0px`)**: `--radius-selector: 0px`, `--radius-field: 0px`, `--radius-box: 0px`. Seluruh kotak input, tab kategori, bingkai sampul partitur, kartu, dan tombol menggunakan sudut siku editorial yang tegas.
- **Garis Tinta Tegas (`1px solid #1A1714`)**: Kelas `.border-ink` menggunakan warna tinta penuh (`var(--color-border-subtle)`) untuk membentuk struktur kisi (*grid*) antar-panel, baris pengaturan, dan kisi 3-tombol aksi.
- **Bingkai Sampul Buku/Partitur**: Sampul partitur dibingkai ganda (`p-1.5 bg-base-100 border border-ink`) sehingga tampak seperti sampul cetakan buku/partitur di rak perpustakaan.

## 7. Komponen Kunci
- **Tab Kategori / Masa Liturgi (`SeasonNav`)**: Deretan tombol persegi panjang berbingkai `1px solid #1A1714`. Tab aktif berwarna oranye `#F2702C` (`bg-primary text-primary-content`), tab lainnya berlatar kertas `#FDF5E2`.
- **Kartu Partitur (`ScoreCard`)**:
  - Desktop: Kisi sampul partitur vertikal berbingkai (`aspect-[3/4]`, bingkai dalam `border border-ink`), judul di bawah sampul, nama komposer, indikator kunci nada & halaman, harga tabular, serta ikon simpan/inspeksi.
  - Mobile / Daftar: Tampilan kartu editorial horizontal seperti layar *Saved* pada referensi (sampul berbingkai di kiri, judul + komposer bergaris bawah + ringkasan di kanan, tombol bar oranye `"Lihat Pratinjau"` di bawahnya, serta baris aksi `Unduh PDF` dan `Detail Lembar`).
- **Layar Detail Partitur (`/partitur/[slug]`)**:
  - **Hamparan Lembar Partitur 2-Halaman (`PreviewViewer`)**: Menampilkan Halaman 1 (Melodi Pokok jernih) di sisi kiri dan Halaman 2+ (Aransemen terkunci dengan *destructive blur*) di sisi kanan layaknya buku partitur terbuka (`border border-ink`), dilengkapi nomor halaman di bawah, tombol alat mengambang di tepi kanan (`Zoom In`, `Zoom Out`, `Info Cetak`), serta **Bilah Aksi Bawah Oranye (`#F2702C`)** yang memuat sampul kecil, judul, komposer, kunci nada, harga, dan tombol beli/unduh.
  - **Panel Inspektor Penawaran (`OfferCard`)**: Menampilkan sampul kecil + judul + komposer bergaris bawah, 2 tombol penuh bertumpuk (tombol garis `"Baca Pratinjau Lembar"` & tombol oranye `"Beli Partitur Sekarang"`), kisi 3-kotak bersekat (`Unduh PDF` | `Jumlah Hlm` | `Kunci Nada`), tabel metadata baris-ke-baris (`Masa Liturgi`, `Kategori`, `Format`, `Nada Dasar`, `Lisensi`), garis pemisah horizontal, dan deskripsi lengkap.
- **Panel Menu & Informasi Sistem**: Daftar baris terstruktur dengan garis bawah `1px solid #1A1714` untuk seluruh tautan sistem, panduan, dan dokumen hukum, ditutup dengan tombol penuh berwarna oranye `"Hubungi Bantuan WhatsApp"`.

## 8. Aturan Anti-Slop & Kepatuhan Keamanan
- **Tanpa Emoji**: Seluruh ikon menggunakan SVG Lucide (`stroke 1.75`).
- **Tanpa Warna Hard-Coded**: Dilarang memakai kelas warna Tailwind bawaan (`amber-*`, `stone-*`, dll.) di luar berkas token.
- **Ukuran Teks Minimal `14px`**: Seluruh teks konten dan informasi memakai minimal `14px` (`text-caption`).
- **Keamanan & Performa**:
  - Mematuhi Content Security Policy (CSP) berbasis nonce, perlindungan Cloudflare Turnstile pada form publik, dan *Zero JS by default* (interaksi klien hanya untuk modal `<dialog>`, drawer menu, zoom lembar, dan polling QRIS).
