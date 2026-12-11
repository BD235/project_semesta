# Panduan Deployment (Staging & Production) — Partiatur

Panduan ini berisi langkah-langkah berurutan untuk meluncurkan **Partiatur** ke lingkungan staging atau production menggunakan Cloudflare Workers (`@astrojs/cloudflare`), D1, dan R2.

## 1. Buat Basis Data D1
```bash
wrangler d1 create liturginotes-prod-db
```
Catat `database_id` yang dihasilkan dan masukkan ke dalam `wrangler.jsonc` pada blok `env.production.d1_databases`.

## 2. Jalankan Migrasi D1
Pastikan tabel terbentuk sebelum mendeploy aplikasi.
```bash
wrangler d1 migrations apply liturginotes-db --env production
```

## 3. Buat Bucket R2
Buat dua bucket, satu untuk aset publik (gambar sampul dan pratinjau lembar musik) dan satu untuk master PDF privat serta berkas lampiran jasa.
```bash
wrangler r2 bucket create liturginotes-public-prod
wrangler r2 bucket create liturginotes-private-prod
```
Tautkan `liturginotes-public-prod` ke Custom Domain di dashboard Cloudflare R2 dan pastikan master PDF diunggah ke `liturginotes-private-prod` dengan key `master/<nama-file>.pdf` (bukan di direktori publik).

## 4. Atur CORS dan Lifecycle (Temp Uploads)
Buat *bucket lifecycle rule* di Dashboard R2 pada `liturginotes-private-prod` untuk prefix `temp/` agar berkas sementara terhapus otomatis setelah 1 hari (mencegah penumpukan berkas gagal submit dari formulir jasa).

## 5. Simpan Secrets (Rahasia)
Masukkan variabel rahasia sesuai definisi di `env.d.ts` melalui command line:
```bash
wrangler secret put TURNSTILE_SECRET_KEY --env production
wrangler secret put RESEND_API_KEY --env production
wrangler secret put MIDTRANS_SERVER_KEY --env production
wrangler secret put CF_ACCESS_TEAM_DOMAIN --env production
wrangler secret put CF_ACCESS_AUD --env production
```
Selain itu, pastikan variabel publik berikut diatur pada `wrangler.jsonc` (di bawah `env.production.vars`) atau dashboard Cloudflare:
- `ENV`: `"production"`
- `PUBLIC_SITE_URL`: `"https://partiatur.com"`
- `PUBLIC_TURNSTILE_SITE_KEY`: Site Key Cloudflare Turnstile produksi
- `PUBLIC_CF_ANALYTICS_TOKEN`: Token Cloudflare Web Analytics (opsional)
- `EMAIL_FROM`: `"Partiatur <noreply@partiatur.com>"`
- `ADMIN_NOTIFICATION_EMAIL`: Email pengelola untuk notifikasi permohonan jasa & takedown

## 6. Integrasi Cloudflare Access (Admin)
1. Buka Cloudflare Zero Trust Dashboard.
2. Buat aplikasi Self-Hosted untuk URL `https://partiatur.com/admin*` dan `https://partiatur.com/api/admin*`.
3. Tentukan policy (hanya izinkan email pengelola resmi).
4. Ambil **Application Audience (AUD) Tag** dan **Team Domain** (`https://<team>.cloudflareaccess.com`) dari dashboard Access, lalu simpan sebagai secret `CF_ACCESS_AUD` dan `CF_ACCESS_TEAM_DOMAIN`.

## 7. Build & Deploy ke Cloudflare Workers
Aplikasi menggunakan `@astrojs/cloudflare` dengan entrypoint Worker (`@astrojs/cloudflare/entrypoints/server`):
```bash
pnpm run verify
wrangler deploy --env production
```

## 8. Rollback (Pemulihan Cepat)
Jika terjadi kendala pada deployment baru:
```bash
wrangler rollback --env production
```
Atau melalui Dashboard Cloudflare Workers & Pages > pilih service `liturginotes-prod` > tab **Deployments** > pilih versi stabil sebelumnya lalu klik **Rollback**.
