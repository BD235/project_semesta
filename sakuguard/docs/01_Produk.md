# 01 — Persyaratan Produk

## Masalah dan Tujuan

Mahasiswa dan profesional muda sering menghadapi ketidakpastian arus kas: uang kiriman atau gaji bulanan habis sebelum akhir bulan, kesulitan melacak utang-piutang kecil dengan teman, dan salah mencatat talangan makan bareng sebagai pengeluaran pribadi. SakuGuard hadir sebagai asisten finansial pribadi yang membantu pengambilan keputusan belanja secara sadar (*intentional spending*), bukan memindahkan dana nyata perbankan.

## Persona Pengguna

1. **Rian (Mahasiswa Kos Kiriman Bulanan):** Menerima uang saku bulanan dari orang tua. Butuh kepastian batas belanja harian (*Safe-to-spend*) agar uang makan dan sewa kos tidak terpakai untuk nongkrong.
2. **Siti (Mahasiswa Freelance):** Pendapatan tidak menentu dengan tanggal pembayaran acak. Membutuhkan proyeksi dana bertahan (*runway*) dan pencatatan kas masuk yang ketat.
3. **Budi (Koordinator Nongkrong / Talangan):** Sering membayar total tagihan restoran untuk teman-temannya. Butuh memisahkan bagian makanan pribadinya (beban) dari talangan teman (piutang) tanpa perhitungan manual yang rumit.

## Cakupan Fitur (Scope)

| Kategori | Fitur MVP (Tahap 1–2) | Fitur Lanjutan (Tahap 3+) | Di Luar Scope |
|---|---|---|---|
| **Inti** | Onboarding Email/Google, profil, dompet multi-akun, kategori 2-tingkat, transaksi income/expense/transfer, saldo awal, refund. | Budget rollover otomatis, multi-currency. | Transfer dana nyata perbankan. |
| **Pengendalian** | Perhitungan Safe-to-Spend harian, batas budget per kategori, periode fleksibel, mode darurat/runway. | Notifikasi push otomatis via server cron, analisis pola belanja mingguan. | Integrasi open banking / screen scraping rekening. |
| **Sosial Pribadi** | Catatan utang/piutang per teman, pembayaran cicilan, grup patungan pribadi, pembagian rata/persentase, pencatatan settlement. | Pembayaran QRIS antar-teman terintegrasi, multi-user sync satu grup. | Penagihan otomatis pihak ketiga / SMS blast. |
| **Tujuan** | Target tabungan (Goals), alokasi cadangan dana terikat dompet, pencatatan progres. | Rekomendasi investasi reksadana. | Pengelolaan portofolio saham/kripto. |
| **Kenyamanan** | Backup & ekspor data (CSV/JSON), App lock lokal (PIN/Biometrik), Offline-first Android. | OCR struk belanja, input suara (Voice logging), AI Financial Coach. | Leaderboard publik nominal saldo. |

## Kebutuhan Nonfungsional

1. **Offline Availability (Android):** Pengguna dapat mencatat transaksi saat tidak ada koneksi internet. Data tersimpan di Room SQLite dan disinkronkan otomatis saat online.
2. **Type-Safe Web (TanStack SPA):** Halaman web dimuat cepat, navigasi instan tanpa refresh, dan validasi form ketat sebelum data dikirim ke server.
3. **Integritas Finansial Absolut:** Tidak ada saldo yang hilang akibat race condition atau kegagalan jaringan. Seluruh mutasi bersifat idempoten.
4. **Kecepatan Pencatatan:** Alur pencatatan pengeluaran harian dirancang dapat diselesaikan dalam waktu di bawah 10 detik.
5. **Privasi & Keamanan:** Pengguna hanya dapat membaca dan memanipulasi data milik sendiri melalui penegakan Row Level Security (RLS) PostgreSQL.

## Alur Onboarding Pengguna

1. Registrasi via Email & Password atau Google Sign-In.
2. Konfirmasi zona waktu (default `Asia/Jakarta`) dan mata uang (`IDR`).
3. Pembuatan dompet pertama (misal: "Tunai", "BCA", "GoPay") dan pengisian saldo awal.
4. Pemilihan siklus keuangan (bulanan tanggal 1 atau tanggal kiriman uang saku).
5. Pemilihan paket kategori bawaan (Makanan, Transportasi, Pendidikan, Hiburan, Kos).
6. Pengaturan alokasi budget awal (opsional).

## Kriteria Penerimaan Inti (Acceptance Criteria)

- **Skenario Saldo Awal & Beban:** Saldo awal Rp500.000, lalu belanja makan Rp25.000 -> Saldo dompet menjadi Rp475.000 dan laporan pengeluaran bertambah Rp25.000.
- **Skenario Transfer Antar Dompet:** Transfer Rp100.000 dari BCA ke Dompet Tunai dengan biaya admin Rp2.500 -> Saldo BCA berkurang Rp102.500, saldo Tunai bertambah Rp100.000, total pengeluaran laporan hanya bertambah Rp2.500 (biaya transfer), bukan Rp102.500.
- **Skenario Idempotensi Jaringan:** Tombol simpan ditekan 3 kali berturut-turut saat koneksi buruk -> Hanya tercipta tepat 1 transaksi di database server.
- **Skenario Isolasi Multi-Tenant:** Pengguna A tidak dapat melihat dompet atau transaksi Pengguna B meskipun memanggil endpoint RPC dengan ID acak.
