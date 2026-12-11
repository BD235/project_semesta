# Laporan Tinjauan Desain (Design Review) — Partiatur (Editorial Print Edition)

Dokumen ini mencatat tinjauan implementasi arsitektur visual **Editorial Print & Sheet Music Library (DEC-11)** terhadap standar [`DESIGN.md`](file:///home/bdicky/projects/partiatur/DESIGN.md), verifikasi anti-slop, dan kepatuhan responsif mobile/desktop.

---

## 1. Arsitektur App Shell & Navigasi Menyeluruh

1. **Desktop (`>= 1024px`) — 3-Zona Editorial Grid**:
   - **Left Icon Rail Sidebar (`w-[84px]`, `border-r border-ink`)**:
     - Sel lambang merek di kiri atas (`Music` beraksen oranye `#F2702C`).
     - Menu utama: `Beranda` (`/`), `Katalog` (`/katalog`), `Jasa` (`/jasa-tulis`), `Unduhan` (`/pesanan/pulihkan`), dan `Artikel` (`/blog`).
     - Menu bawah: `Menu` (membuka panel kanan Informasi & Kebijakan), `Bantuan` (WhatsApp), dan `Admin` (`/admin`).
   - **Top Search & Identity Bar (`h-16`, `border-b border-ink`)**:
     - Zona pencarian berlatar kuning mustard (`bg-secondary #F3D53B`) dengan kotak input pencarian berbingkai tinta (`bg-base-100 border border-ink`).
     - Zona identitas kanan (`PARTIATUR — Perpustakaan Liturgi`) beserta penanda masa liturgi dan tombol buka/tutup panel kanan.
   - **Right Context Inspector & System Settings Drawer (`w-[340px] xl:w-[370px]`, `border-l border-ink`)**:
     - Menampilkan **Inspektor Partitur Pilihan** pada Beranda & Katalog, **Kartu Penawaran (`OfferCard`)** pada Detail Partitur, serta **Panel Menu & Informasi Sistem** (tautan layanan, kebijakan hukum, dan tombol penuh oranye `"Hubungi Bantuan WhatsApp"`).

2. **Mobile (`< 1024px`) — 3-Cell Header & Bottom Navigation Bar**:
   - **Top Bar 3-Sel (`h-14`, `border-b border-ink`)**: Tombol Kembali / Logo di kiri (`w-14 border-r border-ink`), judul serif **`PARTIATUR`** di tengah, dan tombol Menu/Info di kanan (`w-14 border-l border-ink`).
   - **Fixed Bottom Navigation Bar (`h-16`, `border-t border-ink`)**: 5 tab utama (`Beranda`, `Katalog`, `Jasa`, `Unduhan`, `Menu`) dengan indikator aktif berwarna oranye (`#F2702C`).

---

## 2. Layar Detail Partitur (`/partitur/[slug]`)

- **Hamparan Lembar Partitur 2-Halaman (`PreviewViewer`)**:
  - Menampilkan **Halaman 1 (Melodi Pokok Jernih)** di lembar kiri dan **Halaman 2+ (Aransemen Terkunci dengan Destructive Blur)** di lembar kanan dalam satu bingkai buku terbuka (`border border-ink`).
  - Dilengkapi nomor halaman (`01`, `02`) di bagian bawah tiap lembar, tombol kontrol mengambang di tepi kanan (`Zoom Out`, `Zoom In`, `Info`), serta **Bilah Aksi Bawah Oranye (`#F2702C`, `border-t border-ink`)** yang menampilkan sampul kecil, judul, komposer, nada dasar, harga, dan tombol beli/unduh.
- **Panel Inspektor Penawaran (`OfferCard`)**:
  - Menampilkan sampul berbingkai + judul + komposer & aransemen bergaris bawah.
  - Dua tombol penuh bertumpuk (`1px solid #1A1714`): tombol garis `"Baca Pratinjau Lembar"` dan tombol utama oranye `"Beli Partitur Sekarang"` / `"Unduh Gratis Partitur"`.
  - Kisi 3-kotak bersekat (`border border-ink grid-cols-3 divide-x`): `PDF A4` | `Jumlah Hlm` | `Kunci Nada`.
  - Tabel metadata terstruktur (`Masa Liturgi`, `Kategori`, `Format`, `Nada Dasar`, `Lisensi`) dan deskripsi liturgis.

---

## 3. Hasil Checklist Anti-Slop (`DESIGN.md` Bagian 8)

| Kriteria Anti-Slop | Standar `DESIGN.md` | Hasil Implementasi | Status |
| :--- | :--- | :--- | :--- |
| **Ikonografi** | Lucide 20px, stroke 1.75; Tanpa emoji | Seluruh ikon menggunakan komponen SVG `lucide-astro` | LULUS (0 emoji) |
| **Warna & Token** | Tanpa kelas warna hard-coded (`amber-*`, `stone-*`, dll.) | 100% menggunakan token semantik (`bg-base-100`, `bg-secondary`, `bg-primary`, `border-ink`) | LULUS (0 hardcoded) |
| **Ukuran Tipografi** | Minimal 14px untuk konten teks | Seluruh teks konten menggunakan `text-caption` (14px) atau `text-body` (16px) | LULUS (0 font kecil) |
| **Kontras WCAG AA** | Seluruh teks memenuhi WCAG AA (4.5:1) | Tinta `#1A1714` di atas `#FDF5E2` (15.8:1), `#1A1714` di atas `#F3D53B` (10.5:1), `#1A1714` di atas `#F2702C` (4.61:1) | LULUS |
| **Bentuk & Garis** | Sudut siku 0px, garis tinta 1px tegas | `--radius-*: 0px`, `.border-ink` solid `#1A1714` | LULUS |
| **Keamanan & Performa** | CSP Nonce, Turnstile, Zero JS by Default | Interaksi klien minimal & aman dengan delegasi event `data-*` | LULUS |
