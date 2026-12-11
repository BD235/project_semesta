# Inventarisasi Pembersihan Kode & UI — Partiatur

Dokumen inventarisasi berprioritas untuk eksekusi C1 sampai C7.

---

## 1. Inventarisasi Fitur Audio (Pemisahan Kelompok A vs Kelompok B)

### Kelompok A: Pratinjau Audio Publik (DIHAPUS PADA C1)
Fitur pratinjau cuplikan lagu 30 detik untuk publik dihapus secara menyeluruh:
1. **Komponen Pemutar Audio**:
   - `src/components/score/AudioPlayer.astro` (komponen pemutar audio HTML5 dan skrip kontrolnya).
   - Penggunaan komponen pemutar di `src/pages/partitur/[slug].astro` (`<AudioPlayer audioSrc={score.sampleAudioPath} ... />`).
2. **Skema Basis Data & Tipe Drizzle**:
   - Kolom `sample_audio_path` pada tabel `scores` di `src/db/schema.ts`.
   - Referensi `sampleAudioPath` pada Zod schema / validasi / tipe di `src/pages/api/admin/scores.ts`.
3. **Formulir & Antarmuka Admin**:
   - Kolom isian dan binding `sampleAudioPath` di `src/pages/admin/partitur/tambah.astro` dan `src/pages/admin/partitur/[id].astro`.
4. **Pipeline CLI & Script Generator**:
   - Fungsi generator dummy wav / audio klip `generateSampleWav30s` di `scripts/asset-pipeline.ts`.
   - Logika output file `samples/*.mp3` di `scripts/asset-pipeline.ts`.
5. **Data Awal & Seed**:
   - Nilai `sampleAudioPath` di `scripts/seed-db.ts` dan `drizzle/seed.sql`.
   - Berkas statis audio di `public/samples/*.mp3`.
6. **Kebijakan Keamanan & Konfigurasi (CSP)**:
   - Evaluasi arahan `media-src` pada Content Security Policy di `src/middleware.ts`.
7. **Analitik & Metrik**:
   - Event analitik terkait pemutaran audio (`play_sample`).

---

### Kelompok B: Unggahan Audio Referensi Klien untuk Jasa Notasi (DIPERTAHANKAN)
Fitur unggahan berkas audio referensi oleh calon pemesan jasa notasi lagu:
1. **Konstanta Validasi Layanan**:
   - `MAX_AUDIO_SIZE = 50 * 1024 * 1024` (50 MB) di `src/lib/services.ts`.
   - `ALLOWED_AUDIO_EXTENSIONS = ['.mp3', '.m4a', '.wav']` di `src/lib/services.ts`.
   - Logika klasifikasi kategori `'audio'` di fungsi `validateAttachmentFile()` pada `src/lib/services.ts`.
2. **Formulir Unggah Klien**:
   - Atribut `accept=".mp3,.m4a,.wav,.jpg,.jpeg,.png,.pdf"` dan teks petunjuk ukuran 50 MB pada `src/pages/jasa-tulis/pesan.astro`.
3. **Endpoint Presigned Upload R2**:
   - Whitelist MIME audio (`audio/mpeg`, `audio/mp4`, `audio/wav`, `audio/x-m4a`) pada `/api/jasa/presign-upload` ke prefix `/temp/`.
4. **Pengujian Karakterisasi**:
   - `test/services.test.ts` dan `test/security.test.ts` yang memvalidasi penolakan audio > 50 MB dan penerimaan audio sah.

---

## 2. Kelas Warna Tailwind Hard-Coded (Total: 839 kemunculan)

Ditemukan pemakaian warna hard-coded seperti:
- `bg-amber-*`, `text-amber-*`, `border-amber-*` (misal di partitur, navbar, badge)
- `stone-*`, `slate-*`, `zinc-*`, `gray-*`
- `emerald-*`, `red-*`, `blue-*`
**Tindakan C2 & C4**:
Mengganti seluruhnya dengan token semantik daisyUI sesuai token DESIGN.md:
- `bg-base-100`, `bg-base-200`, `bg-base-300`, `text-base-content`
- `btn-primary`, `bg-primary`, `text-primary-content`
- `badge-neutral`, `badge-success`, `badge-warning`, `badge-error`, `badge-info`
- `season-advent`, `season-lent`, `season-ordinary`, `season-easter`, dsb.

---

## 3. Emoji di Antarmuka Pengguna

Ditemukan puluhan emoji di antarmuka publik dan admin:
- ⛪ (Gereja di Beranda)
- 🎼 (Notasi musik di Beranda, Pesanan, Jasa Tulis, Admin)
- 💡 (Petunjuk unduhan di Pesanan)
- 💬 (WhatsApp di Pesanan, Jasa Tulis, Admin)
- 🔄 (Ikon pulihkan di Pesanan)
- ✉️ (Email di Pesanan Pulihkan)
- 🔒 (Gembok keamanan di Pesanan Pulihkan)
- ⚠️ (Peringatan kelengkapan di Admin Tambah Partitur)
- 🔥 (Statistik populer di Admin Dasbor)
- 🛡️ (Keamanan di Admin Dasbor)
- 📥 (Ekspor CSV di Admin Pesanan)
- 🔍 (Pencarian di Admin Pesanan & Jasa)
- 📎 (Lampiran di Admin Jasa)
- ✍️ (Pena di Jasa Tulis)
**Tindakan C2 & C4**: Ganti seluruhnya dengan ikon resmi `lucide-astro` (stroke 1.75, 20px).

---

## 4. Teks Kecil di Bawah 14px pada Konten (Total: 396 kemunculan)

Ditemukan `text-xs`, `text-[10px]`, `text-[11px]`, `text-[12px]`, `text-[13px]` di berbagai halaman konten penting.
**Tindakan C2, C3, C4**:
- Atur tipografi sesuai skala DESIGN.md:
  - H1: 28px (mobile) / 36px (desktop)
  - H2: 22px / 28px
  - H3: 18px / 20px
  - Isi teks: 16-17px
  - Keterangan penting: minimum 14px (`text-sm`)
  - Label dekoratif non-kritis (badge kecil) diperbolehkan 12-13px dengan daftar putih beralasan.

---

## 5. Penggunaan Tipe `any` (Total: 54 kemunculan)

Daftar berkas dengan `any`:
1. `src/pages/blog/index.astro`: sorting dan mapping blog post
2. `src/pages/blog/[id].astro`: rendering post content dan relasi
3. `src/pages/api/download/[token].ts`: error catch
4. `src/pages/api/admin/scores.ts`: error catch
5. `src/pages/api/admin/jasa.ts`: body parsing & error catch
6. `src/pages/api/admin/orders.ts`: body parsing & error catch
7. `src/pages/api/orders/status.ts`: error catch
8. `src/pages/api/orders/checkout.ts`: error catch
9. `src/pages/api/jasa/request.ts`: body parsing & error catch
10. `src/pages/api/jasa/upload.ts`: error catch
11. `src/pages/api/jasa/download/[token].ts`: error catch
12. `src/pages/api/webhooks/payment.ts`: payload & error catch
13. `src/pages/partitur/[slug].astro`: error catch
14. `src/pages/pesanan/[code].astro`: env & error catch
15. `src/pages/pesanan/pulihkan.astro`: env & error catch
16. `src/pages/admin/partitur/index.astro`: scoreList array & error catch
17. `src/pages/admin/partitur/[id].astro`: score object & error catch
18. `src/pages/admin/partitur/tambah.astro`: error catch
19. `src/pages/admin/index.astro`: recentScores, recentLogs, popularScores & error catch
20. `src/pages/admin/pesanan/index.astro`: orderList array
21. `src/pages/admin/jasa/index.astro`: requestList array
22. `src/pages/jasa-tulis/index.astro`: env support number
23. `src/pages/jasa-tulis/pesan.astro`: env site key
24. `src/pages/jasa-tulis/konfirmasi.astro`: error catch & env
25. `src/lib/payment.ts`: res.json() cast
26. `src/lib/access.ts`: error catch
27. `src/lib/email.ts`: res.json() cast & error catch
**Tindakan C6**: Ganti dengan tipe kuat `InferSelectModel<typeof scores>`, Zod inferred types, dan type guard `err instanceof Error`.

---

## 6. Berkas Melebihi 300 Baris (Perlu Modularisasi)

1. `src/pages/partitur/[slug].astro`: 728 baris -> Pecah menjadi sub-komponen: `OfferCard`, `StickyBuyBar`, `PreviewViewer`.
2. `src/pages/admin/jasa/index.astro`: 624 baris -> Pecah ke `AdminLayout`, `DataTable`, `StatusBadge`.
3. `src/pages/admin/partitur/tambah.astro`: 506 baris -> FormField modular.
4. `src/pages/admin/partitur/[id].astro`: 503 baris -> FormField modular.
5. `src/pages/admin/index.astro`: 495 baris -> `StatCard`, query agregat terpisah di `src/db/queries/admin.ts`.
6. `src/pages/pesanan/[code].astro`: 433 baris -> `OrderStatusTimeline`, `QrisModal`.
7. `src/pages/admin/pesanan/index.astro`: 403 baris -> `DataTable`, query terpisah di `src/db/queries/orders.ts`.
8. `src/pages/jasa-tulis/pesan.astro`: 347 baris -> `UploadField`, form field modular.
9. `src/pages/api/admin/orders.ts`: 328 baris -> Pisahkan handler logika ke `src/lib/orders.ts`.
10. `src/pages/admin/partitur/index.astro`: 328 baris -> `DataTable`.
11. `src/pages/api/admin/scores.ts`: 309 baris -> Pisahkan handler logika ke `src/lib/scores.ts`.

---

## 7. Query Drizzle Langsung di Halaman `.astro` dan `select()` Tanpa Kolom

- Ditemukan 31 pemanggilan `.select()` tanpa spesifikasi kolom.
- Ditemukan query SQL/Drizzle langsung di dalam frontmatter 10 halaman `.astro`.
**Tindakan C6**:
- Buat modul query per agregat di `src/db/queries/scores.ts`, `orders.ts`, `services.ts`, `admin.ts`.
- Setiap query memilih kolom secara eksplisit (hanya kolom yang diperlukan untuk rendering/tampilan) dan selalu menggunakan `limit()`.

---

## 8. Logika Bisnis & `console.log`

- `src/lib/email.ts:27`: Masking PII sudah diterapkan; ubah `console.log` ke logger formal atau debug flag.
