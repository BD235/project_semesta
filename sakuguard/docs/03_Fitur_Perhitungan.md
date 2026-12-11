# 03 — Fitur dan Perhitungan Matematis

## Konvensi Dasar

- Semua nominal uang dihitung dalam bilangan bulat Rupiah (`bigint` / `BigInt` / `Long`).
- Dilarang keras menggunakan tipe data pecahan (float/double) untuk uang.
- Nilai negatif digunakan untuk arus kas keluar (`amount < 0`), nilai positif untuk arus kas masuk (`amount > 0`).

---

## 1. Perhitungan Saldo Dompet (Wallet Balance)

Saldo suatu dompet $W$ pada saat $t$ didefinisikan secara deterministik dari riwayat ledger:

$$\text{Saldo}(W) = \sum_{e \in \text{Entries}(W, t)} e.\text{amount}$$

Di mana $\text{Entries}(W, t)$ adalah seluruh baris pada `transaction_entries` dengan `wallet_id = W` dan `deleted_at IS NULL` yang terjadi sebelum atau pada waktu $t$.

---

## 2. Pagu dan Sisa Anggaran (Budget Allocation & Balance)

Untuk kategori pengeluaran $C$ pada periode finansial $P$:
1. **Total Alokasi ($A$):**
   $$A = \sum \text{budget\_allocations.amount}$$
2. **Realisasi Belanja ($E$):**
   $$E = \sum \text{transaction\_entries.report\_amount}$$
   *(untuk kategori C dalam rentang [start_date, end_date) periode P)*
3. **Sisa Anggaran ($R$):**
   $$R = A - E$$
4. **Status Anggaran:**
   - $E / A < 0.75$: **Aman** (Hijau)
   - $0.75 \le E / A < 0.90$: **Waspada / Warning** (Kuning)
   - $0.90 \le E / A < 1.00$: **Kritis / Critical** (Oranye)
   - $E / A \ge 1.00$: **Habis / Overspent** (Merah)

---

## 3. Rumus Safe-To-Spend Harian (Intentional Daily Allowance)

Fitur ini menghitung batas belanja harian yang aman agar uang saku tidak habis sebelum akhir bulan:

### Komponen:
1. **$L$ (Likuiditas Tersedia):** Jumlah saldo seluruh dompet yang memiliki `include_in_spendable = true`.
2. **$G$ (Cadangan Target Tabungan):** Total kontribusi `goal_contributions` aktif yang terikat pada dompet yang termasuk dalam $L$.
3. **$O$ (Kewajiban Mendatang):** Tagihan berulang yang belum dibayar (`recurring_occurrences` status `planned`) ditambah cicilan pokok utang yang jatuh tempo sebelum akhir periode.
4. **$C$ (Kas Bebas Nyata):**
   $$C = L - G - O$$
   Jika $C < 0$, maka terjadi defisit kas; safe-to-spend adalah Rp0.
5. **$B$ (Sisa Plafon Anggaran Gabungan):** Jumlah sisa anggaran kategori aktif $\sum \max(0, R_c)$ setelah dikurangi kewajiban yang sudah teralokasi.
6. **$D$ (Sisa Hari Kalender):** Jumlah hari dari hari ini (inklusif) sampai tanggal akhir periode `end_date` (eksklusif):
   $$D = \text{end\_date} - \text{today}$$
   *(Jika $D \le 0$, periode dianggap selesai; safe-to-spend = Rp0)*.

### Formula Final:
- **Jika pengguna menggunakan sistem Budget:**
  $$\text{Safe-To-Spend} = \left\lfloor \frac{\max(0, \min(C, B))}{D} \right\rfloor$$
- **Jika pengguna TIDAK menggunakan sistem Budget:**
  $$\text{Safe-To-Spend} = \left\lfloor \frac{\max(0, C)}{D} \right\rfloor$$

---

## 4. Algoritma Pembagian Patungan (Split Bill Rounding)

Saat membagi nominal yang tidak habis dibagi (misal Rp100.000 dibagi 3 orang):
1. Hitung pembagian dasar ke bawah:
   $$\text{base} = \lfloor 100.000 / 3 \rfloor = 33.333$$
2. Hitung sisa rupiah (*remainder*):
   $$\text{sisa} = 100.000 - (33.333 \times 3) = 1$$
3. Bagikan sisa Rp1 kepada anggota berdasarkan urutan ID stabil (atau pembayar merchant).
4. Hasil akhir: Anggota 1 = Rp33.334, Anggota 2 = Rp33.333, Anggota 3 = Rp33.333.
5. Total kewajiban (`SUM(amount_due)`) selalu tepat sama dengan `total_amount` bon tagihan tanpa selisih 1 Rupiah pun.

---

## 5. Mode Darurat & Perhitungan Runway

Mode darurat diaktifkan saat saldo menipis atau kiriman bulanan terlambat:
1. Hitung rata-rata pengeluaran esensial harian ($E_{esensial}$) dari riwayat transaksi yang memiliki `is_essential = true`.
2. **Runway (Hari Bertahan):**
   $$\text{Runway} = \left\lfloor \frac{L}{E_{esensial}} \right\rfloor$$
3. Jika data transaksi belum cukup (< 14 hari), sistem menampilkan estimasi berbasis input manual pengguna, bukan angka spekulatif.
