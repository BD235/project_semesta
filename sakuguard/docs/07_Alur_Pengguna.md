# 07 — Alur Pengguna dan Navigasi

## Arsitektur Navigasi Utama

Aplikasi membagi fungsi ke dalam 4 bilah navigasi utama (*Bottom Bar* di Android / *Sidebar* di Web):

1. **Dashboard (Beranda):**
   - Kartu Safe-to-Spend harian (Angka besar, status aman/waspada, sisa hari siklus).
   - Kartu total saldo likuiditas (bisa disembunyikan dengan ikon mata).
   - Akses cepat tombol "Catat Transaksi" (+ floating action button).
   - Daftar 5 transaksi terkini.
2. **Transaksi & Dompet:**
   - Tab Transaksi: Riwayat transaksi lengkap dengan filter tanggal, kategori, dan dompet.
   - Tab Dompet: Kartu-kartu dompet (Tunai, Rekening Bank, E-Wallet) dan tombol Transfer Antar-Dompet.
3. **Anggaran (Budget) & Tagihan:**
   - Ringkasan pagu bulanan dan bar kemajuan konsumsi per kategori.
   - Daftar tagihan berulang yang akan jatuh tempo dalam waktu dekat.
4. **Sosial & Rencana (Lainnya):**
   - Catatan Utang / Piutang per teman.
   - Grup Patungan (Split Bill).
   - Target Tabungan (Goals).
   - Pengaturan & Keamanan (Kunci PIN, Ekspor CSV, Logout).

---

## Alur Transaksi Cepat (< 10 Detik)

```
[Tap Tombol +] ──► [Input Nominal Numpad] ──► [Pilih Kategori] ──► [Pilih Dompet] ──► [Tap Simpan]
```
- Nominal default terfokus langsung ke keypad angka.
- Kategori yang paling sering digunakan muncul di baris teratas (*smart suggestion*).
- Tanggal otomatis terisi hari ini; catatan bersifat opsional.
- Setelah menekan tombol simpan, modal langsung tertutup dan angka safe-to-spend seketika beranimasi memperbarui nilai baru.

---

## Alur Transfer Antar Dompet

1. Buka tab Dompet -> Pilih "Transfer".
2. Pilih Dompet Asal (misal: Bank Mandiri) dan Dompet Tujuan (misal: GoPay).
3. Masukkan nominal transfer (misal: Rp50.000).
4. Masukkan biaya admin opsional (misal: Rp1.000).
5. Konfirmasi -> Mutasi tersimpan secara atomik (saldo Mandiri berkurang Rp51.000, saldo GoPay bertambah Rp50.000, pengeluaran beban laporan hanya Rp1.000).

---

## Alur Patungan (Split Bill) Pribadi

1. Buat/buka grup patungan (misal: "Makan Bareng").
2. Masukkan total bon tagihan (misal: Rp120.000).
3. Pilih metode pembagian: Rata (3 orang @ Rp40.000) atau Kustom per porsi.
4. Tentukan siapa yang membayar ke kasir (misal: Pengguna / Self).
5. Simpan tagihan -> Dompet pengguna berkurang Rp120.000, laporan beban pribadi bertambah Rp40.000, dan tercatat piutang kepada 2 orang teman masing-masing Rp40.000.
6. Saat teman mentransfer balik via transfer bank -> Pengguna mencatat pelunasan (*settlement*); saldo dompet bertambah Rp40.000 dan piutang teman bersangkutan menjadi lunas.

---

## Penanganan State Antarmuka (UI States)

Setiap layar wajib mengimplementasikan 5 kondisi status antarmuka:
1. **Loading State:** Menggunakan skeleton placeholder abu-abu halus (bukan spinner layar penuh).
2. **Empty State:** Ilustrasi ramah dengan teks ajakan bertindak (contoh: "Belum ada transaksi. Catat kopi pertamamu hari ini!").
3. **Error State:** Pesan kegagalan manusiawi dengan tombol "Coba Lagi" (Retry).
4. **Offline / Pending Sync Badge:** Indikator awan kecil berwarna abu-abu pada transaksi yang belum terkirim ke cloud.
5. **Conflict Resolution Banner:** Jika terjadi perbedaan nominal antara lokal dan server, tampilkan dialog perbandingan yang meminta persetujuan pengguna.
