# 06 — Keamanan, Privasi, dan Autentikasi

## Batas Kepercayaan (Threat Model)

SakuGuard bukan aplikasi perbankan dan tidak menyimpan kredensial bank pengguna. Namun, karena memuat data finansial privat (riwayat transaksi dan saldo dompet), prinsip pertahanan berlapis (*defense-in-depth*) wajib ditegakkan:
1. **Isolasi Database Cloud:** Dilindungi oleh Row Level Security (RLS) PostgreSQL. Operator tidak mengekspos endpoint baca tanpa otentikasi.
2. **Koneksi Jaringan:** Wajib TLS 1.3 / HTTPS untuk semua transmisi data.
3. **Data Lokal Perangkat:** Sandbox aplikasi OS dilindungi sandi/biometrik perangkat dan enkripsi kunci lokal.

---

## Kebijakan Autentikasi Pengguna (Email & Google OAuth)

Untuk menghindari biaya operasional langganan SMS OTP berbayar (yang membebani pengembang mahasiswa), SakuGuard menggunakan sistem autentikasi:
1. **Email & Password:**
   - Standar Supabase Auth dengan konfirmasi email.
   - Password minimal 8 karakter; disarankan frasa sandi (*passphrase*).
   - Fitur reset sandi melalui tautan aman ke email terdaftar.
2. **Google OAuth 2.0:**
   - Single Sign-On (SSO) satu ketukan untuk Android dan Web.
   - Tidak memerlukan kata sandi terpisah; token verifikasi ditangani oleh Google Identity Services.
3. **Nomor HP Opsional:**
   - Nomor HP disimpan hanya sebagai atribut profil biasa untuk keperluan pencatatan nama di kontak patungan teman, bukan sebagai kredensial login utama.

---

## Keamanan di Sisi Android

1. **App Lock Lokal Mandiri:**
   - Pengguna dapat mengaktifkan PIN atau Sidik Jari (BiometricPrompt) saat membuka aplikasi.
   - Mengaktifkan atau menonaktifkan App Lock tidak mempengaruhi token login Supabase di cloud.
2. **Android Keystore:**
   - Kunci enkripsi untuk `EncryptedSharedPreferences` dibuat dan disimpan di hardware Keystore perangkat.
   - Token refresh Supabase disimpan dalam format terenkripsi; dilarang menyimpan token mentah di SharedPreferences biasa.
3. **Isolasi Cache Struk:**
   - Gambar struk yang diunduh disimpan di direktori privat internal cache (`context.cacheDir`) yang terisolasi dari galeri publik perangkat.

---

## Keamanan di Sisi Web (Vite SPA)

1. **Pencegahan XSS & Injeksi Token:**
   - Seluruh input form divalidasi ketat oleh Zod sebelum diproses.
   - Komponen React secara default melakukan sanitasi HTML terhadap string catatan transaksi.
2. **Isolasi Sesi & Cache:**
   - Saat pengguna menekan tombol *Logout*, seluruh cache memori TanStack Query dibersihkan (`queryClient.clear()`) dan token sesi di `localStorage` dihapus seketika.
3. **Pencegahan Formula Injection pada Ekspor CSV:**
   - Setiap teks catatan transaksi yang diawali dengan karakter berbahaya (`=`, `+`, `-`, `@`) otomatis diberi tanda kutip tunggal (`'`) saat diekspor ke file CSV agar tidak dieksekusi oleh Microsoft Excel.

---

## Keamanan Database (PostgreSQL RLS & Grants)

1. **RLS Wajib di Seluruh Tabel Publik:**
   - Tidak ada tabel di skema `public` yang dapat dibaca oleh role `anon`.
   - Role `authenticated` hanya diizinkan membaca baris di mana `user_id = auth.uid()`.
2. **Penutupan Akses Raw Write pada Ledger:**
   - Izin `INSERT`, `UPDATE`, dan `DELETE` dicabut (*REVOKE*) dari tabel `transactions`, `transaction_entries`, `budget_allocations`, dan `sync_state`.
   - Mutasi hanya dapat dilakukan melalui RPC fungsi bisnis yang telah divalidasi.
3. **Konfigurasi RPC Fungsi Aman:**
   - Semua fungsi RPC dijalankan dengan `SECURITY INVOKER` atau `SECURITY DEFINER` dengan parameter eksplisit `SET search_path = public, pg_temp;` untuk mencegah serangan pembajakan search path.
