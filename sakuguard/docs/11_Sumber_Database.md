# 11 — Sumber dan Panduan Eksekusi Database

## Urutan Eksekusi Nyata di Supabase CLI

Untuk memulai implementasi database di lingkungan lokal dengan aman:

```bash
# 1. Inisialisasi proyek Supabase lokal
supabase init

# 2. Nyalakan kontainer PostgreSQL lokal
supabase start

# 3. Buat berkas migrasi pertama
supabase migration new initial_schema

# Salin isi dari 13_Skema_Migrasi_SQL.md atau 0001_initial_schema.sql ke berkas migrasi baru tersebut

# 4. Terapkan migrasi ke database lokal
supabase db reset

# 5. Generate TypeScript Types secara otomatis dari skema database
supabase gen types typescript --local > src/shared/contracts/database.types.ts
```

## Referensi Dokumentasi Resmi Terverifikasi

1. **Supabase Schema-First Development:** https://supabase.com/docs/guides/getting-started/the-supabase-way-to-build
2. **PostgreSQL Relational Constraints & Composite Keys:** https://www.postgresql.org/docs/current/ddl-constraints.html
3. **Ekstensi btree_gist untuk Rentang Tanggal:** https://www.postgresql.org/docs/current/btree-gist.html
4. **PostgreSQL Row Level Security (RLS):** https://supabase.com/docs/guides/database/postgres/row-level-security
5. **Supabase Database Functions (RPC):** https://supabase.com/docs/guides/database/functions
6. **DBML Syntax Documentation:** https://dbml.dbdiagram.io/docs/
