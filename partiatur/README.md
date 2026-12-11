# Partiatur

Platform Web Musik Liturgi Katolik — Partitur Siap Pakai, Aransemen SATB, Iringan Organ, dan Jasa Penulisan Notasi.

Dibangun di atas ekosistem modern serverless **Cloudflare** (Workers, D1 Database, R2 Object Storage, Turnstile, Cloudflare Access) dan framework **Astro** mode on-demand serverless SSR & static SSG.

---

## 🛠️ Tech Stack

- **Framework**: [Astro v7](https://astro.build/) dengan adapter [`@astrojs/cloudflare`](https://docs.astro.build/en/guides/integrations-guide/cloudflare/) (runtime `workerd`)
- **Package Manager**: `pnpm` (v12+)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) + [DaisyUI v5](https://daisyui.com/)
- **Ikon**: `lucide-astro`
- **Database**: Cloudflare D1 (SQLite berbasis Durable Object) + [Drizzle ORM](https://orm.drizzle.team/)
- **Object Storage**: Cloudflare R2 (Bucket Publik & Privat)
- **Keamanan & Auth**: Cloudflare Turnstile, Cloudflare Access (JWT verification via `jose`), Web Crypto API (128-bit tokens + SHA-256)
- **Testing**: [Vitest](https://vitest.dev/)

---

## 🚀 Memulai Pengembangan Lokal (Setup)

### 1. Prasyarat Sistem
- Node.js `v22` atau `v24`
- `pnpm` (`v12+`)

### 2. Pemasangan Dependensi
```bash
pnpm install
```

### 3. Konfigurasi Variabel Lingkungan
Salin file templat `.dev.vars.example` menjadi `.dev.vars`:
```bash
cp .dev.vars.example .dev.vars
```

### 4. Migrasi & Seeding Basis Data D1 Lokal
Jalankan migrasi D1 lokal dan isi data dummy partitur liturgi awal:
```bash
# Generate berkas migrasi SQL (jika skema schema.ts berubah)
pnpm db:generate

# Terapkan migrasi ke database D1 lokal
pnpm db:migrate:local

# Seed data partitur liturgi awal
pnpm db:seed
```

### 5. Menjalankan Server Pengembangan
```bash
pnpm dev
```
Aplikasi akan aktif di `http://localhost:4321`.

---

## 📋 Perintah Skrip Tersedia

| Perintah | Deskripsi |
|---|---|
| `pnpm dev` | Menjalankan Astro development server lokal |
| `pnpm build` | Typecheck dan kompilasi production bundle Cloudflare Worker |
| `pnpm preview` | Pratinjau bundle produksi di runtime simulasi lokal |
| `pnpm check` | Pemeriksaan diagnostik Astro (`astro check`) |
| `pnpm typecheck` | Pemeriksaan tipe TypeScript menyeluruh (`tsc --noEmit`) |
| `pnpm test` | Menjalankan suite pengujian unit dengan Vitest |
| `pnpm db:generate` | Menghasilkan berkas migrasi SQL Drizzle dari `src/db/schema.ts` |
| `pnpm db:migrate:local` | Menerapkan migrasi D1 ke lingkungan lokal `.wrangler/` |
| `pnpm db:seed` | Mengisi data katalog awal ke database D1 lokal |

---

## 🏛️ Struktur Direktori

```text
├── docs/                     # PRD, pemahaman, rencana implementasi, keputusan
├── drizzle/                  # Berkas migrasi SQL D1 & seed script
├── public/                   # Asset statis, favicon, robots.txt, headers
├── scripts/                  # Skrip CLI offline (seeder, pipeline aset, tools)
├── src/
│   ├── assets/               # CSS Tailwind v4 & tema DaisyUI kustom
│   ├── components/           # Komponen UI Astro
│   ├── db/                   # Skema Drizzle D1 dan koneksi client
│   ├── layouts/              # Layout BaseLayout (mobile-first, liturgi)
│   ├── lib/                  # Kriptografi, pembayaran, email, Turnstile, Access
│   └── pages/                # Halaman Astro dan API endpoints
├── wrangler.jsonc            # Konfigurasi Cloudflare Workers & resource bindings
└── TASKS.md                  # Checklist pelacakan kemajuan per user story PRD
```

---

## 🔒 Kebijakan Keamanan & Lisensi

- **Master PDF**: Berada di bucket R2 privat dan tidak pernah memiliki URL publik tetap.
- **Teaser Partitur**: Menggunakan gambar resolusi rendah yang sudah di-blur destruktif saat pembentukan aset offline.
- **Lisensi**: Selaras dengan hak cipta komposer, UU PDP No. 27/2022, dan prosedur takedown cepat.
