# Catatan Batas Kuota Cloudflare (Free Tier)

*Dokumen ini dibuat pada tanggal 09 Oktober 2026. Angka di bawah merujuk pada paket Cloudflare Workers & Pages Free Tier terkini.*

## 1. Cloudflare Workers & Pages
- **Requests per hari**: 100.000 request per akun.
- **CPU Time**: Maksimal 10ms per eksekusi.
- **Sumber**: [Cloudflare Workers Limits](https://developers.cloudflare.com/workers/platform/limits/)

## 2. Cloudflare D1 (Database SQLite Edge)
- **Ukuran Maksimal**: 5 GB.
- **Reads per hari**: 5 Juta baris (rows) dibaca per hari.
- **Writes per hari**: 100.000 baris (rows) ditulis per hari.
- **Sumber**: [Cloudflare D1 Limits](https://developers.cloudflare.com/d1/platform/limits/)

## 3. Cloudflare R2 (Object Storage)
- **Kapasitas Penyimpanan**: 10 GB per bulan.
- **Class A Operations (Tulis/Ubah/Hapus)**: 1 Juta operasi per bulan.
- **Class B Operations (Baca)**: 10 Juta operasi per bulan.
- **Bandwidth Keluar (Egress)**: Gratis (Tidak ditagihkan, tapi *fair use*).
- **Sumber**: [Cloudflare R2 Pricing & Limits](https://developers.cloudflare.com/r2/pricing/)

## Tindakan Jika Kuota Menipis
Sesuai prosedur operasional di `RUNBOOK.md`, jika sistem mengirimkan peringatan penggunaan (di atas 80% kuota harian), admin harus mempertimbangkan *upgrade* ke paket *Workers Paid* (langganan minimum $5/bulan) yang memberikan lonjakan alokasi signifikan secara instan tanpa perlu memindahkan data.
