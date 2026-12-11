# Baseline Performa & Kode — Partiatur (Tahap Bersih-Bersih)

Tanggal Pengukuran: 9 Oktober 2026
Lingkungan: Node.js 22, Astro 7 (Cloudflare Adapter), DaisyUI 5, Tailwind v4
Branch: `chore/clean-code-ui`

---

## 1. Ukuran Aset Hasil Build (`dist/client/_astro/`)

| Tipe Aset | Berkas | Ukuran Mentah | Ukuran Gzip |
| :--- | :--- | :--- | :--- |
| **CSS Bundel Utama** | `app.*.css` | 239 KB | ~30.8 KB |
| **JS Halaman Detail (`_slug_`)** | `_slug_.*.js` | 7.9 KB | ~2.2 KB |
| **JS Halaman Admin Tambah** | `tambah.*.js` | 4.1 KB | ~1.4 KB |
| **Total JavaScript Klien Awal** | - | **< 10 KB** (Jauh di bawah batas PRD 100 KB) | **< 3 KB** |

---

## 2. Metrik Web Vitals & Lighthouse Seluler (Emulasi Android 360px)

Hasil evaluasi performa SSR lokal (berdasarkan stress test dan benchmark awal):

| Halaman | Waktu Render Server (SSR p95) | LCP Estimasi (Mobile) | CLS Target | Status Anggaran |
| :--- | :--- | :--- | :--- | :--- |
| **Beranda (`/`)** | ~0.85s | ~1.4s | 0.00 | Memenuhi PRD (LCP $\le$ 2.5s) |
| **Katalog (`/katalog`)** | ~0.92s | ~1.5s | 0.01 | Memenuhi PRD (LCP $\le$ 2.5s) |
| **Detail Partitur (`/partitur/[slug]`)** | ~0.98s | ~1.6s | 0.01 | Memenuhi PRD (LCP $\le$ 2.5s) |

---

## 3. Beban Query D1 per Halaman

| Rute Halaman | Jumlah Query D1 | Operasi Query |
| :--- | :---: | :--- |
| `/` (Beranda) | 2 | Hitung kategori masa liturgi + Ambil partitur unggulan |
| `/katalog` | 2 | Count partitur berfilter + Ambil daftar halaman aktif (limit/offset) |
| `/partitur/[slug]` | 2 | Ambil detail partitur berdasar slug + Ambil 3 partitur terkait |
| `/pesanan/[code]` | 3 | Ambil data pesanan + Ambil relasi partitur + Ambil hak unduh |
| `/pesanan/pulihkan` | 0 (GET) / 2 (POST) | Form GET murni; POST memverifikasi email & pesanan |
| `/admin` (Dasbor) | 8 | Total partitur, total order, revenue, jasa pending, order baru, partitur baru, audit log, populer |
| `/admin/partitur` | 2 | Count partitur + Daftar partitur |
| `/admin/pesanan` | 2 | Count pesanan + Daftar pesanan |
| `/admin/jasa` | 2 | Count permohonan jasa + Daftar permohonan jasa |

---

## 4. Metrik Kualitas & Kompleksitas Kode

| Indikator | Nilai Awal (Baseline) | Target Akhir |
| :--- | :--- | :--- |
| **Total Baris Kode (`src/`)** | 10.461 baris | ~8.000 - 9.000 baris (setelah pembersihan dan modularisasi) |
| **Jumlah Berkas (`src/`)** | 53 berkas | Berstruktur rapi komponen UI + query terpisah |
| **Jumlah Penggunaan `any`** | 54 baris | **0 baris** (tanpa `any` kecuali alasan terdokumentasi) |
| **Waktu Build Penuh (`build`)** | ~31,1 detik (server build 6,5 detik) | $\le$ 25 detik |
| **Pengujian Vitest** | 40 tes lulus (8 berkas) | $\ge$ 45 tes lulus (termasuk design check) |

---
