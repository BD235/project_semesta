# Rencana Implementasi LiturgiNotes (Fase 0)

Dokumen ini memuat detail arsitektur teknis, struktur direktori, rute antarmuka dan API, skema basis data Cloudflare D1 lengkap, strategi edge caching, pemetaan modul, serta kriteria *Definition of Done* (DoD) per fase pengerjaan.

---

## 1. Struktur Folder Repositori

Proyek menggunakan arsitektur monorepo sederhana berbasis Astro v7 / TypeScript dengan struktur terorganisir berikut:

```text
/home/bdicky/projects/partiatur/
├── docs/
│   ├── PRD.md                       # Sumber kebenaran spesifikasi produk
│   ├── 00-understanding.md          # Analisis & ringkasan pemahaman Fase 0
│   ├── 01-implementation-plan.md   # Dokumen rencana implementasi ini
│   └── decisions.md                 # Log keputusan arsitektur & asumsi
├── drizzle/
│   ├── migrations/                  # Berkas SQL migrasi D1 (hasil generate drizzle-kit)
│   └── meta/                        # Metadata snapshots Drizzle
├── public/
│   ├── _headers                     # Custom security headers & CDN rules
│   ├── favicon.ico
│   ├── favicon.svg
│   └── robots.txt
├── scripts/
│   ├── asset-pipeline.ts            # Skrip CLI pemroses PDF master -> cover, locked blur, audio 30s
│   ├── seed-db.ts                   # Skrip pengisi data awal D1 (katalog partitur, user demo)
│   └── test-signature.ts            # Skrip uji kalkulasi signature SHA512 Midtrans
├── src/
│   ├── assets/                      # Asset CSS & brand style
│   │   └── app.css                  # Tailwind CSS v4 & tema kustom DaisyUI
│   ├── components/                  # Komponen UI Astro
│   │   ├── common/                  # Header, Footer, Toast, Skeleton, Breadcrumb
│   │   ├── catalog/                 # FilterBar, ScoreCard, LiturgicalTabs, SearchInput
│   │   ├── score/                   # PreviewCanvas, Watermark, AudioPlayer, LicenseBadge
│   │   ├── checkout/                # QrisModal, CountdownTimer, PaymentStatusPoller
│   │   ├── service/                 # ServiceRequestForm, FileUploaderProgress
│   │   └── admin/                   # AdminSidebar, StatsCard, DataTable, StatusBadge
│   ├── content/                     # Astro Content Collections (SSG)
│   │   ├── config.ts                # Schema koleksi blog
│   │   └── blog/                    # Artikel edukasi liturgi (*.md / *.mdx)
│   ├── db/                          # Konfigurasi Drizzle ORM
│   │   ├── schema.ts                # Definisi tabel D1 Drizzle ORM
│   │   └── client.ts                # Inisialisasi instance db Drizzle
│   ├── env.d.ts                     # Definisi TypeScript untuk Cloudflare Env (D1, R2, vars)
│   ├── layouts/                     # Layout Astro
│   │   ├── BaseLayout.astro         # Layout utama bertema liturgi (Mobile-first, SEO)
│   │   └── AdminLayout.astro        # Layout khusus antarmuka panel admin
│   ├── lib/                         # Modul pustaka inti & utility
│   │   ├── access.ts                # Verifikasi JWT Cloudflare Access via jose
│   │   ├── cache.ts                 # Helper header cache CDN edge (s-maxage, SWR)
│   │   ├── crypto.ts                # Pembangkit token acak 128-bit & SHA-256 hasher
│   │   ├── email/                   # Interface EmailProvider & implementasi adapter
│   │   │   ├── types.ts
│   │   │   ├── mock.ts
│   │   │   └── resend.ts
│   │   ├── payment/                 # Interface PaymentProvider & implementasi adapter
│   │   │   ├── types.ts
│   │   │   ├── mock.ts
│   │   │   └── midtrans.ts
│   │   ├── r2.ts                    # Utilitas binding R2 & presigned URL S3 generator
│   │   ├── ratelimit.ts             # In-memory / Cloudflare rate limiter
│   │   ├── turnstile.ts             # Validasi server-side Turnstile Siteverify API
│   │   └── validator.ts             # Skema validasi Zod untuk payload formulir & webhook
│   └── pages/                       # Rute halaman (Astro pages & API endpoints)
│       ├── index.astro              # Beranda (Hero, Masa Liturgi, Rekomendasi, Jasa)
│       ├── katalog/
│       │   ├── index.astro          # Katalog penuh dengan filter multi-faset & pencarian (SSR)
│       │   └── [season].astro       # Katalog tersegmentasi per masa liturgi (SSR)
│       ├── partitur/
│       │   └── [slug].astro         # Detail partitur & pratinjau freemium (SSR)
│       ├── pesanan/
│       │   ├── [code].astro         # Halaman status pesanan & unduhan bertoken (SSR)
│       │   └── pulihkan.astro       # Formulir minta kirim ulang tautan pesanan (SSR)
│       ├── jasa-tulis/
│       │   ├── index.astro          # Landing page layanan jasa notasi (SSG/SSR)
│       │   └── lacak.astro          # Halaman pelacakan status jasa klien (SSR)
│       ├── blog/
│       │   ├── index.astro          # Daftar artikel blog (SSG)
│       │   └── [slug].astro         # Isi artikel edukasi musik liturgi (SSG)
│       ├── legal/
│       │   ├── syarat-ketentuan.astro # Syarat & Ketentuan lisensi (SSG)
│       │   ├── privasi.astro          # Kebijakan Privasi UU PDP (SSG)
│       │   ├── hak-cipta.astro        # Kebijakan Hak Cipta (SSG)
│       │   └── takedown.astro         # Formulir & prosedur takedown cepat (SSG)
│       ├── admin/
│       │   ├── index.astro            # Dasbor ringkas analitik & operasional
│       │   ├── partitur/              # Kelola partitur (daftar, tambah, edit, unpublish)
│       │   ├── pesanan/               # Kelola pesanan (filter, rincian, re-issue, refund)
│       │   ├── jasa/                  # Kelola permintaan jasa (quotes, progress, files)
│       │   └── audit-log/             # Riwayat aktivitas admin
│       ├── api/
│       │   ├── checkout/
│       │   │   └── create.ts          # POST: Buat pesanan baru & QRIS charge
│       │   ├── order/
│       │   │   ├── status.ts          # GET: Polling status pembayaran pesanan
│       │   │   └── recover.ts         # POST: Kirim ulang tautan unduhan
│       │   ├── download/
│       │   │   ├── free.ts            # POST: Menerbitkan tautan unduh melodi pokok gratis
│       │   │   └── [token].ts         # GET: Unduh master PDF berbayar (validasi token)
│       │   ├── webhook/
│       │   │   └── midtrans.ts        # POST: Webhook handler Midtrans (signature & batch D1)
│       │   ├── jasa/
│       │   │   ├── request.ts         # POST: Submit formulir permintaan jasa
│       │   │   ├── presign-upload.ts  # POST: Minta presigned PUT URL unggah ke R2 /temp
│       │   │   └── status.ts          # GET: Cek status permintaan jasa
│       │   └── admin/
│       │       ├── scores.ts          # CRUD API partitur
│       │       ├── orders.ts          # Kelola status & refund pesanan
│       │       └── services.ts        # Input quote & serah-terima jasa
│       └── sitemap.xml.ts           # Endpoint sitemap dinamis
├── .dev.vars.example                # Templat konfigurasi secret Cloudflare lokal
├── astro.config.mjs                 # Konfigurasi Astro + @astrojs/cloudflare + Tailwind
├── drizzle.config.ts                # Konfigurasi drizzle-kit untuk migrasi D1
├── package.json                     # Definisi scripts & metadata
├── pnpm-lock.yaml                   # Lockfile dependensi pnpm
├── TASKS.md                         # Checklist pelacakan user story Fase 0 - Fase 6
├── tsconfig.json                    # Konfigurasi TypeScript strict
└── wrangler.jsonc                   # Konfigurasi Worker, D1 binding, R2 binding, Crons
```

---

## 2. Daftar Rute Halaman dan API

### A. Rute Halaman Publik (Frontend)
| URL Path | Mode Rendering | Deskripsi & Fitur Utama | Rujukan PRD |
|---|---|---|---|
| `/` | SSR / Edge Cache | Beranda: navigasi 6 masa liturgi, partitur unggulan, CTA jasa | US-01.1 |
| `/katalog` | SSR + SWR | Katalog lengkap: filter multi-faset (masa, format, kategori, harga), search bar | US-01.2, US-01.3 |
| `/katalog/[season]` | SSR + SWR | Segmentasi katalog per masa liturgi (SEO-friendly) | US-01.1, US-01.4 |
| `/partitur/[slug]` | SSR + SWR | Detail partitur: pratinjau halaman 1 jernih, teaser SATB ter-blur destruktif, audio 30 detik, tombol Beli / Unduh Gratis | US-02.1 - US-02.5 |
| `/pesanan/[code]` | SSR (Noindex) | Status pesanan, sisa hak unduh, tombol unduh aktif, kontak bantuan WhatsApp | US-05.2 |
| `/pesanan/pulihkan` | SSR | Form kirim ulang tautan unduh (input kode & email, respon generik) | US-05.4 |
| `/jasa-tulis` | SSR / SSG | Landing page jasa: jenis layanan, estimasi harga, form pemesanan dengan unggah R2 | US-06.1 - US-06.3 |
| `/jasa-tulis/lacak` | SSR | Pelacakan status pengerjaan jasa berbasis kode permintaan unik | US-06.4 |
| `/blog` | SSG | Daftar artikel edukasi musik liturgi (Astro Content Collections) | US-07.1 |
| `/blog/[slug]` | SSG | Detail artikel blog dengan rekomendasi partitur kontekstual di akhir | US-07.1, US-07.2 |
| `/legal/syarat-ketentuan` | SSG | Syarat dan Ketentuan penggunaan partitur & lisensi ibadat | US-09.3 |
| `/legal/privasi` | SSG | Kebijakan Privasi selaras UU PDP No. 27/2022 | US-09.3 |
| `/legal/hak-cipta` | SSG | Pernyataan kepemilikan hak cipta & izin karya | US-09.3 |
| `/legal/takedown` | SSG | Formulir dan prosedur permohonan takedown cepat | US-09.4 |

### B. Rute Panel Admin (Proteksi Cloudflare Access)
| URL Path | Mode Rendering | Deskripsi | Rujukan PRD |
|---|---|---|---|
| `/admin` | SSR (Noindex) | Dasbor ringkas: total pendapatan, volume pesanan, tren jasa, notifikasi sistem | US-08.6 |
| `/admin/partitur` | SSR (Noindex) | Manajemen katalog partitur (daftar, tambah, edit, soft-delete, unpublish takedown) | US-08.2, US-09.4 |
| `/admin/pesanan` | SSR (Noindex) | Manajemen pesanan, filter status, penerbitan ulang token unduh, catat refund, ekspor CSV | US-08.4 |
| `/admin/jasa` | SSR (Noindex) | Manajemen permintaan jasa: review naskah, input quote, upload hasil selesai | US-08.5 |
| `/admin/audit-log` | SSR (Noindex) | Log audit aktivitas admin (siapa, aksi apa, kapan) | US-08.1 |

### C. Rute API Endpoints (`/api/*`)
| URL Path | HTTP Method | Proteksi & Validasi | Fungsi Utama | Rujukan PRD |
|---|---|---|---|---|
| `/api/checkout/create` | POST | Turnstile + Zod + Rate Limit | Buat pesanan baru, generate kode `LN-...`, panggil `PaymentProvider.createQris()` | US-04.1, US-04.2 |
| `/api/order/status` | GET | Rate Limit IP | Cek status pesanan (database lokal & fallback API vendor jika user klik "Saya Sudah Bayar") | US-04.4 |
| `/api/order/recover` | POST | Turnstile + Rate Limit (3/jam/order) | Kirim ulang tautan unduhan via email jika pesanan valid (respons selalu HTTP 200 generik) | US-05.4 |
| `/api/download/free` | POST | Turnstile + Rate Limit IP | Terbitkan akses unduh instan master PDF melodi pokok gratis | US-02.4 |
| `/api/download/[token]` | GET | Hash token lookup + Expiry check | Validasi hak unduh di D1, kurangi kuota unduh, stream berkas master PDF dari R2 privat | US-05.1 |
| `/api/webhook/midtrans` | POST | Verifikasi Signature SHA512 + Raw payload | Terima notifikasi status Midtrans, validasi nominal & order_id, batch commit D1 | US-04.3 |
| `/api/jasa/presign-upload` | POST | Turnstile + Whitelist MIME & Size | Terbitkan AWS S3 Presigned PUT URL ke R2 prefix `/temp/` (audio ≤50MB, doc ≤15MB) | US-06.3 |
| `/api/jasa/request` | POST | Turnstile + Zod (Format No. ID) | Rekam permohonan jasa baru berstatus `review`, kirim notifikasi email ke admin | US-06.2, US-06.4 |
| `/api/jasa/status` | GET | Kode permintaan + WhatsApp | Cek status pengerjaan jasa & akses berkas hasil jika status `completed` | US-06.4, US-06.7 |
| `/api/admin/*` | ALL | Cloudflare Access JWT Server Verification | Operasi CRUD data partitur, pesanan, jasa, dan re-issue hak unduh | US-08.1 |

---

## 3. Skema Basis Data D1 (Drizzle ORM)

Skema dirancang memenuhi persyaratan awal PRD dan Bagian 9 (status draft/terbit, hash token, hak unduh & log, idempotensi webhook_events, outbox email, status refunded, log audit admin, serta indeks optimasi kuota baca D1).

```typescript
// src/db/schema.ts
import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

/**
 * 1. TABEL PARTITUR (scores)
 * Menyimpan metadata partitur katalog, status terbit, dan kunci objek R2.
 */
export const scores = sqliteTable('scores', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull(),
  title: text('title').notNull(),
  titleNormalized: text('title_normalized').notNull(), // Untuk pencarian LIKE case/accent-insensitive
  composer: text('composer').notNull(),
  composerNormalized: text('composer_normalized').notNull(),
  arranger: text('arranger'),
  liturgicalSeason: text('liturgical_season').notNull(), // adven, natal, prapaskah, pekan_suci, paskah, biasa
  songCategory: text('song_category').notNull(),         // pembuka, mazmur, bait_pengantar, persembahan, komuni, penutup
  notationFormat: text('notation_format').notNull(),     // not_angka, not_balok, satb, unisono
  keySignature: text('key_signature').notNull(),         // e.g. C, G, F, Bes
  pageCount: integer('page_count').notNull().default(1),
  description: text('description'),
  price: integer('price').notNull().default(0),          // 0 = gratis; nominal IDR bulat
  isFree: integer('is_free', { mode: 'boolean' }).notNull().default(false),
  status: text('status').notNull().default('draft'),     // draft, published, archived
  
  // Referensi Objek R2
  coverImagePath: text('cover_image_path'),               // R2 publik: cover / halaman 1 jernih
  previewLockedImagePath: text('preview_locked_image_path'), // R2 publik: teaser destruktif di-blur
  sampleAudioPath: text('sample_audio_path'),             // R2 publik: klip audio maks 30s
  masterPdfPath: text('master_pdf_path').notNull(),       // R2 privat: berkas PDF master asli
  
  // Kepatuhan Hak Cipta
  copyrightNotice: text('copyright_notice').notNull(),
  licenseTerms: text('license_terms').notNull(),
  
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  slugIdx: uniqueIndex('scores_slug_idx').on(table.slug),
  filterIdx: index('scores_filter_idx').on(table.status, table.liturgicalSeason, table.songCategory, table.notationFormat),
  searchTitleIdx: index('scores_search_title_idx').on(table.titleNormalized),
  searchComposerIdx: index('scores_search_composer_idx').on(table.composerNormalized),
}));

/**
 * 2. TABEL PESANAN (orders)
 * Menyimpan transaksi pembelian partitur via QRIS tanpa akun.
 */
export const orders = sqliteTable('orders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  orderCode: text('order_code').notNull(),               // Format: LN-AAMMDD-XXXX
  scoreId: integer('score_id').notNull().references(() => scores.id),
  customerEmail: text('customer_email').notNull(),
  customerWhatsapp: text('customer_whatsapp'),
  grossAmount: integer('gross_amount').notNull(),        // Ditentukan sepihak oleh server
  paymentStatus: text('payment_status').notNull().default('pending'), // pending, paid, expired, failed, refunded
  paymentMethod: text('payment_method').default('qris'),
  paymentProvider: text('payment_provider').default('midtrans'),
  
  providerTransactionId: text('provider_transaction_id'),
  qrisPayload: text('qris_payload'),                     // QR string atau URL render QRIS
  expiresAt: text('expires_at').notNull(),               // Default 15 menit dari pembuatan
  paidAt: text('paid_at'),
  refundedAt: text('refunded_at'),
  
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  orderCodeIdx: uniqueIndex('orders_code_idx').on(table.orderCode),
  statusLookupIdx: index('orders_status_lookup_idx').on(table.customerEmail, table.scoreId, table.paymentStatus),
  createdTimeIdx: index('orders_created_time_idx').on(table.createdAt),
}));

/**
 * 3. TABEL HAK UNDUH (download_entitlements)
 * Menyimpan token berumur panjang (hash SHA-256) pembeli terverifikasi.
 */
export const downloadEntitlements = sqliteTable('download_entitlements', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  orderId: integer('order_id').notNull().references(() => orders.id),
  tokenHash: text('token_hash').notNull(),               // SHA-256 dari token acak 128-bit
  maxDownloads: integer('max_downloads').notNull().default(5),
  downloadCount: integer('download_count').notNull().default(0),
  expiresAt: text('expires_at').notNull(),               // 7 hari sejak penerbitan
  isRevoked: integer('is_revoked', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  tokenHashIdx: uniqueIndex('entitlements_token_hash_idx').on(table.tokenHash),
  orderLookupIdx: index('entitlements_order_lookup_idx').on(table.orderId),
}));

/**
 * 4. TABEL LOG UNDUHAN (download_logs)
 * Mencatat setiap upaya pengunduhan berkas master untuk audit & pembatasan kuota.
 */
export const downloadLogs = sqliteTable('download_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  entitlementId: integer('entitlement_id').notNull().references(() => downloadEntitlements.id),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  downloadedAt: text('downloaded_at').notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  entitlementLogIdx: index('download_logs_entitlement_idx').on(table.entitlementId),
}));

/**
 * 5. TABEL IDEMPOTENSI WEBHOOK (webhook_events)
 * Mencegah pemrosesan ganda notifikasi pembayaran vendor.
 */
export const webhookEvents = sqliteTable('webhook_events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  provider: text('provider').notNull(),                  // midtrans
  eventId: text('event_id').notNull(),                   // provider transaction_id atau composite key
  orderCode: text('order_code').notNull(),
  eventType: text('event_type').notNull(),
  rawPayload: text('raw_payload').notNull(),
  isProcessed: integer('is_processed', { mode: 'boolean' }).notNull().default(true),
  processedAt: text('processed_at').notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  providerEventIdx: uniqueIndex('webhook_events_provider_event_idx').on(table.provider, table.eventId),
  orderLookupIdx: index('webhook_events_order_idx').on(table.orderCode),
}));

/**
 * 6. TABEL PERMINTAAN JASA NOTASI (transcription_requests)
 * Menyimpan data pemesanan jasa transkripsi dan aransemen notasi.
 */
export const transcriptionRequests = sqliteTable('transcription_requests', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  requestCode: text('request_code').notNull(),           // Format: SRV-AAMMDD-XXXX
  serviceType: text('service_type').notNull(),           // transkripsi, aransemen_satb, iringan_organ
  clientName: text('client_name').notNull(),
  clientWhatsapp: text('client_whatsapp').notNull(),
  notes: text('notes'),
  attachmentPaths: text('attachment_paths'),             // JSON array string kunci berkas R2 permanen
  status: text('status').notNull().default('review'),    // review, quoted, dp_paid, in_progress, paid_full, completed, cancelled
  
  quotedAmount: integer('quoted_amount'),
  estimatedDays: integer('estimated_days'),
  adminNotes: text('admin_notes'),
  resultFilePath: text('result_file_path'),              // R2 privat untuk penyerahan hasil
  resultTokenHash: text('result_token_hash'),            // Hash token unduhan hasil jasa
  
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  requestCodeIdx: uniqueIndex('services_code_idx').on(table.requestCode),
  serviceStatusIdx: index('services_status_idx').on(table.status),
}));

/**
 * 7. TABEL OUTBOX EMAIL (email_outbox)
 * Antrean email transaksional untuk memastikan resiliensi pengiriman.
 */
export const emailOutbox = sqliteTable('email_outbox', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  recipientEmail: text('recipient_email').notNull(),
  subject: text('subject').notNull(),
  htmlBody: text('html_body').notNull(),
  status: text('status').notNull().default('pending'),   // pending, sent, failed
  retryCount: integer('retry_count').notNull().default(0),
  lastError: text('last_error'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  sentAt: text('sent_at'),
}, (table) => ({
  statusIdx: index('email_outbox_status_idx').on(table.status),
}));

/**
 * 8. TABEL AUDIT LOG ADMIN (admin_audit_logs)
 * Rekam jejak seluruh aksi sensitif yang dilakukan melalui Panel Admin.
 */
export const adminAuditLogs = sqliteTable('admin_audit_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  adminEmail: text('admin_email').notNull(),
  action: text('action').notNull(),                      // e.g. score.publish, order.reissue, score.takedown
  targetResource: text('target_resource').notNull(),     // e.g. scores:12, orders:LN-261008-001
  details: text('details'),                              // JSON string payload perubahan
  ipAddress: text('ip_address'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  adminActionIdx: index('audit_logs_action_idx').on(table.action),
  adminCreatedIdx: index('audit_logs_created_idx').on(table.createdAt),
}));
```

---

## 4. Strategi Cache & Batas Free Tier

Untuk menekan penggunaan kuota Cloudflare Free Tier (maksimum 100k requests/hari Workers dan 5M baris baca/hari D1), strategi cache berikut diterapkan:

```text
Pengunjung Web -> Cloudflare Edge Cache (CDN) -> Astro SSR Worker -> Cloudflare D1 / R2
                      (Cache HIT)                  (Cache MISS / SWR)
```

1. **Header Edge Caching (SWR)**:
   - Rute `/katalog` & `/katalog/[season]`: Diberikan header `CDN-Cache-Control: public, s-maxage=300, stale-while-revalidate=3600`. Pengunjung akan dilayani dari cache edge Cloudflare (latensi < 100ms) tanpa menyentuh D1.
   - Rute `/partitur/[slug]`: Diberikan header `CDN-Cache-Control: public, s-maxage=600, stale-while-revalidate=86400`. Perubahan metadata partitur jarang terjadi.
   - Rute `/blog/*`, `/legal/*`: SSG penuh (`prerender = true`), disajikan sebagai static asset ber-cache abadi dengan hash.
2. **Bypass Cache untuk Transaksi**:
   - Rute `/api/checkout/*`, `/api/webhook/*`, `/pesanan/[code]`, `/admin/*`, dan `/api/download/*` wajib memiliki header `Cache-Control: no-store, no-cache, must-revalidate` untuk menjamin konsistensi data finansial dan keamanan otorisasi.
3. **Invalidasi Cache Saat Publikasi (US-08.2)**:
   - Ketika admin menerbitkan partitur baru atau mengubah status partitur, Worker memanggil cache tag invalidation atau melakukan purge cache rute terkait.
4. **Pencegahan Kueri N+1 & Indeks Ketat**:
   - Setiap halaman katalog mengeksekusi tepat 1 kueri utama terindeks (`scores_filter_idx`).
   - Kueri pencarian teks dinormalisasi dan memanfaatkan kolom indeks (`title_normalized`).

---

## 5. Pemetaan Epic PRD ke Modul Arsitektur

| ID Epic | Nama Epic | Modul / Berkas Implementasi Terkait |
|---|---|---|
| **EP-01** | Katalog dan Penemuan | `src/pages/katalog/*`, `src/components/catalog/*`, `src/lib/cache.ts` |
| **EP-02** | Detail Partitur & Pratinjau Freemium | `src/pages/partitur/[slug].astro`, `src/components/score/*`, `scripts/asset-pipeline.ts` |
| **EP-03** | Proteksi Tampilan Konten | `src/components/score/PreviewCanvas.astro`, `src/assets/app.css` |
| **EP-04** | Checkout QRIS Tanpa Akun | `src/pages/api/checkout/*`, `src/pages/api/webhook/*`, `src/lib/payment/*`, `src/components/checkout/*` |
| **EP-05** | Pengiriman Unduhan & Manajemen Pesanan | `src/pages/pesanan/*`, `src/pages/api/download/*`, `src/lib/crypto.ts`, `src/lib/email/*` |
| **EP-06** | Jasa Tulis Notasi | `src/pages/jasa-tulis/*`, `src/pages/api/jasa/*`, `src/components/service/*`, `src/lib/r2.ts` |
| **EP-07** | Blog Edukasi | `src/content/blog/*`, `src/pages/blog/*`, `src/content/config.ts` |
| **EP-08** | Panel Admin | `src/pages/admin/*`, `src/pages/api/admin/*`, `src/lib/access.ts`, `src/components/admin/*` |
| **EP-09** | SEO, Analitik, dan Halaman Legal | `src/pages/legal/*`, `src/pages/sitemap.xml.ts`, `public/robots.txt`, `BaseLayout.astro` |

---

## 6. Definisi Selesai (Definition of Done) Tiap Fase

### Fase 1: Fondasi
- [ ] Inisialisasi proyek Astro dengan pnpm dan adapter Cloudflare mode Workers.
- [ ] Konfigurasi Tailwind CSS v4 + DaisyUI dengan tema kustom liturgi (Emerald / Purple / Warm Paper) dan Lucide icons.
- [ ] Konfigurasi Drizzle ORM dengan driver D1 lokal (`wrangler d1`), berkas migrasi tersimpan di `drizzle/migrations/`.
- [ ] Konfigurasi `wrangler.jsonc` untuk D1 database, R2 public bucket, R2 private bucket, dan compatibility flag `nodejs_compat`.
- [ ] Layout dasar `BaseLayout.astro` mobile-first (360px), header, navigasi liturgi, footer, dan dark/light mode siap.
- [ ] CI pipeline lokal / GitHub Action siap: perintah `pnpm lint`, `pnpm typecheck`, `pnpm test`, dan `pnpm build` lulus 100% tanpa error.
- [ ] Skrip seeding data (`scripts/seed-db.ts`) berhasil mengisi minimal 10 partitur dummy dan status D1 teruji.
- [ ] `README.md` memuat panduan setup dan menjalankan project dengan pnpm.

### Fase 2: Konten dan Pratinjau (EP-01, EP-02, EP-03, US-08.1, US-08.2, US-08.3)
- [ ] Katalog berfungsi penuh dengan filter multi-faset (masa, kategori, format, kunci, harga) dan pencarian berbasis parameter URL.
- [ ] Halaman detail partitur `/partitur/[slug]` menampilkan metadata lengkap, breadcrumb liturgis, dan CTA responsif 360px.
- [ ] Curiosity Gap (R1): Halaman 1 beresolusi tinggi jernih; halaman SATB lanjutan menampilkan gambar beresolusi rendah yang di-blur permanen. DevTools Network tidak membocorkan gambar asli.
- [ ] Skrip CLI offline `scripts/asset-pipeline.ts` mampu memproses PDF master menjadi gambar halaman 1, gambar teaser blur, dan klip audio 30 detik (bitrate rendah).
- [ ] Pemutar audio sampel 30 detik (R12) berfungsi tanpa pemuatan awal (*no preload*), hanya satu pemutar aktif sekaligus.
- [ ] Lapisan proteksi tampilan EP-03 aktif: disable contextmenu & dragstart di kanvas, watermark identitas semi-transparan, CSS print protection, dan blur on window blur khusus desktop non-checkout.
- [ ] Autentikasi Panel Admin (US-08.1) terpasang di `/admin` dengan verifikasi JWT Cloudflare Access (`jose`) dan bypass aman untuk dev.
- [ ] Manajemen partitur admin (US-08.2) mampu melakukan tambah/edit/hapus (soft-delete) partitur.
- [ ] Tombol dan alur unduhan melodi pokok gratis (US-02.4) berfungsi dengan Turnstile dan rate limit.

### Fase 3: Pembayaran dan Unduhan (EP-04, EP-05, US-08.4)
- [ ] Formulir checkout instan tanpa akun (email wajib, WhatsApp opsional) tervalidasi dengan Turnstile.
- [ ] Pencegahan duplikasi pesanan pending identik dalam rentang 5 menit berjalan.
- [ ] Modal QRIS dinamis menampilkan countdown timer (15 menit), nominal server-authoritative, petunjuk bayar, dan tombol simpan gambar QR.
- [ ] Adapter `PaymentProvider` (`MockPaymentProvider` & `MidtransPaymentProvider`) terintegrasi.
- [ ] Webhook handler `/api/webhook/midtrans` memverifikasi signature SHA512, mencocokkan kode order & nominal, idempoten via `webhook_events`, dan memutasi status pesanan serta menerbitkan hak unduh dalam 1 batch transaksi D1.
- [ ] Mekanisme polling frontend (3–5 detik) dan tombol "Saya Sudah Bayar" dengan verifikasi status langsung ke provider berjalan mulus.
- [ ] Penerbitan hak unduh bertoken acak 128-bit (disimpan hash SHA-256), TTL 7 hari, maksimum 5 kali pengunduhan.
- [ ] Endpoint `/api/download/[token]` memverifikasi token hash, memeriksa kuota & masa berlaku, dan melakukan streaming PDF master dari R2 privat. Akses langsung tanpa token ditolak (HTTP 401/403).
- [ ] Email transaksional dikirim via `EmailProvider` dan tercatat di outbox D1.
- [ ] Halaman `/pesanan/[code]` dan formulir pemulihan tautan `/pesanan/pulihkan` berfungsi dengan respon generik.
- [ ] Manajemen pesanan di panel admin (US-08.4) mampu melihat daftar pesanan, menerbitkan ulang token unduh, dan menandai refund.

### Fase 4: Jasa Notasi (EP-06, US-08.5)
- [ ] Halaman layanan `/jasa-tulis` menyajikan 3 jenis jasa, contoh hasil, panduan harga, FAQ, dan form pemesanan.
- [ ] Validasi formulir permohonan jasa dengan Turnstile dan format nomor telepon Indonesia (+62/08...).
- [ ] Pengunggahan referensi langsung ke R2: server menerbitkan presigned PUT URL berumur pendek di bawah prefix `/temp/`, validasi tipe (audio/gambar/PDF) dan ukuran (≤50MB/≤15MB).
- [ ] Komponen uploader frontend menampilkan progress bar pengunggahan dan opsi coba ulang jika gagal.
- [ ] Permintaan terekam di D1 berstatus `review`, menghasilkan kode unik `SRV-...`, tombol WhatsApp konfirmasi ke admin, dan notifikasi email ke admin.
- [ ] Panel admin jasa (US-08.5) dapat melihat permohonan, mengunduh berkas referensi klien, memasukkan penawaran harga & estimasi, serta mencatat status pembayaran (DP/lunas).
- [ ] Penyerahan hasil jasa: admin mengunggah hasil jadi ke R2 privat dan sistem menerbitkan tautan bertoken untuk klien.

### Fase 5: Blog, SEO, Legal, dan Analitik (EP-07, EP-09, US-08.6)
- [ ] Blog edukasi dibangun dengan Astro Content Collections (SSG) memuat minimal 6 artikel awal.
- [ ] Setiap artikel blog dapat menautkan partitur terkait secara kontekstual di bagian akhir.
- [ ] Halaman legal lengkap terbit: Syarat & Ketentuan lisensi, Kebijakan Privasi (UU PDP), Hak Cipta, dan Takedown.
- [ ] Formulir takedown berfungsi dan admin dapat melakukan penarikan partitur seketika melalui panel admin.
- [ ] SEO teknis lengkap: tag Open Graph, canonical URL, sitemap XML otomatis (`sitemap.xml.ts`), robots.txt, schema.org data terstruktur, noindex pada rute pesanan/admin.
- [ ] Dasbor ringkas admin (US-08.6) menampilkan visualisasi metrik pendapatan, pesanan, konversi, dan partitur terpopuler.
- [ ] Instrumentasi analitik tanpa cookie (Cloudflare Web Analytics + event internal tanpa PII).

### Fase 6: Pengerasan dan Pra-Peluncuran
- [ ] Pengujian keamanan otomatis & manual:
  - Webhook palsu / signature salah ditolak (HTTP 400/401).
  - Webhook ganda menghasilkan status idempoten tanpa duplikasi token.
  - Webhook nominal tidak cocok menandai pesanan untuk review admin.
  - Master PDF tidak bisa diakses dari bucket privat tanpa token valid.
  - Token unduh kedaluwarsa (>7 hari) atau melebihi kuota (>5 kali) ditolak.
  - Validasi ketat presigned PUT (kunci di luar `/temp/` ditolak).
  - Bypass panel admin ditolak di lingkungan non-development.
- [ ] Audit performa seluler: LCP p75 ≤ 2,5 detik (target 1,5 detik), CLS ≤ 0,05, INP ≤ 200ms, ukuran JS bundle terkompresi < 100KB.
- [ ] Verifikasi uji kompatibilitas responsive layout 360px di browser mobile (Android/iOS).
- [ ] Pemenuhan checklist go-live Bagian 5.1 PRD.
- [ ] Dokumentasi panduan operasional deploy dan runbook insiden di `docs/deploy-guide.md`.

---
*Status: Selesai Fase 0 Bagian D.*
