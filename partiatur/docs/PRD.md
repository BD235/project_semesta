# Product Requirements Document (PRD) — LiturgiNotes

*Versi 1.0 — Draft untuk review · 8 Oktober 2026 · Step 1 dari 3 (Step 2: Arsitektur Basis Data & ERD · Step 3: Mockup UI) · Disusun berdasarkan PRD awal LiturgiNotes milik Anda.*

## 0. Cara Membaca Dokumen & Ringkasan Perubahan

PRD awal Anda tetap menjadi fondasi: visi, persona, arsitektur Cloudflare, alur kerja, dan KPI dipertahankan. Setelah ditelaah, ada celah teknis, produk, dan hukum yang saya tutup lewat perubahan atau tambahan. Setiap butir ditandai **\[PERUBAHAN\]** atau **\[TAMBAHAN\]** agar mudah Anda setujui atau tolak satu per satu. Daftar keputusan yang saya butuhkan ada di Bagian 8.

| ID | Topik | Dokumen awal | Rekomendasi | Alasan |
| --- | --- | --- | --- | --- |
| R1 | \[PERUBAHAN\] Keamanan pratinjau | Halaman SATB di-blur dengan CSS di browser | Halaman terkunci disajikan sebagai gambar beresolusi rendah yang sudah di-blur saat aset dibuat; berkas SATB asli tidak pernah dikirim ke browser sebelum lunas | Blur CSS bisa dilepas lewat DevTools, atau gambar aslinya diambil dari tab Network |
| R2 | \[PERUBAHAN\] Jebakan blur saat fokus hilang | Aktif untuk semua perangkat | Hanya di desktop; nonaktif di ponsel dan halaman checkout; dicatat sebagai penghalang ringan, bukan jaminan | Di ponsel, notifikasi dan pindah ke aplikasi m-banking memicu blur palsu |
| R3 | \[PERUBAHAN\] Masa berlaku unduhan | Tautan aktif 15 menit | Tiap tautan teknis tetap 15 menit, tetapi hak unduh pembeli lebih panjang (usulan 7 hari, maks 5 kali) dan tautan baru bisa diterbitkan ulang | Email bisa telat; pembeli bisa pindah perangkat atau menutup tab |
| R4 | \[PERUBAHAN\] Mekanisme pengiriman file | Presigned GET URL | Dibiarkan terbuka: opsi A Worker membaca R2 lewat binding (disarankan), opsi B presigned URL. Diputuskan di Step 2 | Opsi A tanpa kredensial S3 dan memudahkan hitung kuota unduh |
| R5 | \[PERUBAHAN\] Rendering katalog | Katalog dan blog sebagai SSG | Katalog dan detail partitur: SSR dengan cache edge; blog dan halaman statis: SSG | Data katalog ada di D1; SSG murni memaksa build ulang setiap ada partitur baru |
| R6 | \[PERUBAHAN\] Penyimpanan blog | Tabel articles di D1 | MVP: artikel Markdown di repository (Astro Content Collections); tabel articles ditunda ke Phase 2 | Tanpa editor web, D1 untuk artikel hanya menambah beban dan kuota |
| R7 | \[TAMBAHAN\] Panel admin | Tidak ada | Panel admin di balik Cloudflare Access | Tanpa admin, setiap partitur dan pesanan harus dikelola lewat SQL |
| R8 | \[TAMBAHAN\] Email dan pemulihan tautan | Tautan dikirim lewat email atau halaman | Email transaksional, halaman status pesanan, kirim ulang tautan | Pembelian tanpa akun butuh jalur pemulihan |
| R9 | \[TAMBAHAN\] Pengamanan pembayaran | Webhook mengubah status jadi paid | Verifikasi tanda tangan, cek nominal, idempotensi, polling cadangan, kedaluwarsa QRIS, rekonsiliasi harian | Webhook bisa duplikat, terlambat, atau palsu |
| R10 | \[TAMBAHAN\] Anti-penyalahgunaan | Tidak ada | Cloudflare Turnstile dan rate limiting pada checkout, unggah, dan form jasa | Endpoint publik dan unggah langsung ke R2 rawan dijadikan target spam |
| R11 | \[TAMBAHAN\] Hak cipta dan hukum | Tidak ada | Kebijakan kurasi konten, lisensi penggunaan, prosedur takedown, kepatuhan UU PDP | Banyak lagu liturgi dilindungi hak cipta; ini risiko bisnis terbesar |
| R12 | \[PERUBAHAN\] Sampel audio | Pemutar membatasi 30 detik | Berkas sampel dipotong fisik 30 detik dan berbitrate rendah saat diunggah | Pembatasan di pemutar bisa dilewati dengan membuka URL audio langsung |
| R13 | \[PERUBAHAN\] Versi framework | Astro v4+ mode hybrid | Astro versi stabil terbaru dengan adapter Cloudflare, prerender per rute; pilihan Pages vs Workers diverifikasi saat setup | Mode rendering dan arahan platform Cloudflare terus berubah |
| R14 | \[PERUBAHAN\] Target KPI | Konversi 3%, LCP < 1,5 dtk | Konversi 1–3% dengan baseline 90 hari; LCP p75 ≤ 2,5 dtk wajib dan ≤ 1,5 dtk sebagai target | Target bertingkat agar realistis dan terukur |
| R15 | \[TAMBAHAN\] Pembayaran jasa | Berhenti di status quoted | Alur penawaran, DP, pelunasan, penyerahan hasil bertoken | Layanan jasa perlu alur uang dan serah-terima yang jelas |

## 1. Ringkasan Eksekutif & Latar Belakang Proyek

### 1.1 Ringkasan Eksekutif

LiturgiNotes adalah platform web yang menyatukan tiga layanan: (1) perpustakaan partitur liturgi Katolik yang terkurasi dan bisa ditelusuri menurut masa liturgi, kategori lagu, dan format notasi; (2) blog edukasi musik liturgi; dan (3) layanan jasa tulis dan aransemen notasi. Model bisnisnya freemium: melodi pokok gratis, sedangkan aransemen lengkap (SATB atau iringan) dibeli per judul lewat QRIS tanpa membuat akun.

Platform berjalan di Cloudflare serverless (Workers/Pages, D1, R2) sehingga biaya operasional awal mendekati nol, sambil tetap cepat di jaringan seluler Indonesia.

Hipotesis yang diuji MVP: (a) pengguna menemukan lagu lewat pencarian dan SEO; (b) pratinjau bertahap mendorong pembelian; (c) alur QRIS sampai unduhan berjalan otomatis tanpa campur tangan admin; (d) permintaan jasa masuk dengan data cukup terstruktur untuk langsung dikerjakan.

### 1.2 Latar Belakang dan Masalah

- Partitur beredar lewat grup WhatsApp dan hasil foto atau pindai: kualitas tidak konsisten, pemilik hak cipta tidak jelas, dan sulit dicari menurut kalender liturgi.
- Dirigen dan organis menghabiskan waktu tiap minggu untuk mencari, mengetik ulang, atau mentransposisi lagu; referensi audio latihan per suara jarang tersedia.
- Pengaransemen dan penulis notasi lokal belum punya saluran monetisasi yang rapi dan melindungi karyanya.
- Jasa transkripsi (rekaman atau tulisan tangan menjadi notasi digital) berlangsung informal lewat chat, tanpa standar harga, tenggat, maupun pelacakan.
- QRIS dan m-banking sudah menjadi kebiasaan bayar, tetapi belum dimanfaatkan dalam alur belanja partitur yang instan.

### 1.3 Tujuan Produk dan Bisnis

Target berikut adalah usulan untuk 6 bulan pertama setelah peluncuran; silakan koreksi.

| ID | Tujuan | Indikator | Target usulan |
| --- | --- | --- | --- |
| G1 | Katalog bernilai | Jumlah judul terbit | ≥ 150 judul, ≥ 40% di antaranya gratis atau melodi pokok |
| G2 | Monetisasi partitur | Konversi detail partitur ke pembayaran | 1–3%; target jumlah pesanan ditetapkan setelah baseline |
| G3 | Otomasi penuh | Pesanan lunas yang menerima tautan tanpa intervensi admin | ≥ 98% |
| G4 | Jasa notasi | Permintaan masuk per bulan dan rasio menjadi proyek | ≥ 10 permintaan, ≥ 30% menjadi proyek |
| G5 | Audiens organik | Kunjungan dari pencarian organik dan artikel terbit | ≥ 4 artikel per bulan, tren naik tiap bulan |

### 1.4 Proposisi Nilai

- **Dirigen:** partitur siap cetak yang isinya jelas sebelum dibeli dan terkirim beberapa detik setelah bayar.
- **Organis:** iringan lengkap dengan akor dalam notasi yang rapi dan konsisten.
- **Seksi liturgi:** teks dan melodi pokok gratis dengan hak penggunaan yang jelas.
- **Pemesan jasa:** harga, tenggat, dan progres pekerjaan transparan dari awal.
- **Pemilik platform:** pendapatan dari partitur dan jasa dengan operasi seotomatis mungkin.

### 1.5 Prinsip Produk

1. **Mobile-first:** mayoritas pengguna mengakses lewat ponsel Android dengan jaringan seluler.
2. **Tanpa friksi:** tanpa akun; cukup email atau nomor WhatsApp.
3. **Aman sejak desain:** konten berbayar tidak pernah terkirim ke browser sebelum pembayaran lunas.
4. **Hormat pada pemilik karya:** atribusi komposer dan pengaransemen, serta kepatuhan hak cipta.
5. **Hemat sumber daya:** setiap fitur dinilai dampaknya terhadap kuota Free Tier.
6. **Taksonomi liturgis yang benar:** struktur katalog mengikuti kalender liturgi Gereja Katolik.

### 1.6 Asumsi, Batasan, dan Dependensi

**Asumsi**

- Tim pengelola kecil (1–3 admin); konten awal milik sendiri atau berizin tertulis dari pemilik hak.
- Volume awal ratusan pesanan per bulan; mayoritas pembeli adalah individu.

**Batasan**

- Cloudflare Free Tier memiliki batas request Workers, waktu CPU per request, baca/tulis D1 per hari, ukuran basis data, dan operasi R2. Angka resmi harus diverifikasi di dokumentasi Cloudflare saat implementasi dan dipantau terus.
- Workers tidak cocok untuk pemrosesan PDF atau audio yang berat, sehingga pemrosesan aset dilakukan di sisi admin (offline).

**Dependensi**

- Penyedia pembayaran (Midtrans, Mayar, atau alternatif): syarat onboarding perorangan atau badan usaha, biaya per transaksi, dan dukungan QRIS dinamis harus dikonfirmasi langsung ke vendor sebelum keputusan final.
- Penyedia email transaksional, domain, Cloudflare Access, dan Cloudflare Turnstile.

### 1.7 Di Luar Cakupan (Non-Goals) MVP

- Marketplace multi-pengaransemen dengan bagi hasil otomatis (Phase 3).
- Akun pengguna dan pustaka pribadi (Phase 2).
- Aplikasi native dan pemutar partitur interaktif berbasis MusicXML (Phase 3).
- DRM penuh; keamanan konten bertumpu pada arsitektur dan lisensi, bukan pada pencegahan mutlak.
- Langganan bulanan, kupon, dan paket bundel (Phase 2–3).
- Transkripsi otomatis berbasis AI; jasa tetap dikerjakan manusia.

## 2. Persona Pengguna & Perjalanan Pengguna

### 2.1 Persona

Nama dan angka di bawah adalah ilustrasi untuk menggambarkan segmen.

**P1 — Dirigen & Pelatih Koor** *(persona utama pembeli)*

- Profil: Yohanes, 45 tahun, dirigen koor paroki, bekerja di bidang non-musik, memimpin 20–40 penyanyi.
- Konteks: menyiapkan tugas koor mingguan, mencetak partitur, dan mengirim audio latihan ke grup WhatsApp.
- Tujuan: partitur SATB bersih dan siap cetak, audio latihan per suara, lagu sesuai masa liturgi.
- Hambatan: partitur berupa foto buram, harus mengetik ulang, ragu versi mana yang benar, waktu persiapan sempit.
- Perilaku: Android, berpusat pada WhatsApp, terbiasa bayar lewat QRIS atau m-banking; sensitif harga tetapi mau membayar kecil jika instan.
- Pemicu beli: isi paket jelas sebelum dibeli, kualitas cetak, harga wajar, kunci nada sesuai jangkauan suara koor.

**P2 — Organis / Pianis Gereja**

- Profil: Maria, 29 tahun, organis tetap di paroki, kadang bermain di acara lingkungan.
- Tujuan: partitur not balok dengan akor dan iringan lengkap yang nyaman dibaca saat bermain.
- Hambatan: iringan tidak tersedia atau tidak konsisten, harus mentransposisi sendiri, tata letak halaman menyulitkan membalik.
- Perilaku: memakai tablet atau cetak; membandingkan beberapa versi sebelum membeli.
- Pemicu beli: kualitas notasi, kunci dasar yang tepat, tata letak halaman yang rapi.

**P3 — Seksi Liturgi Lingkungan / Paroki**

- Profil: Stefanus, 52 tahun, ketua seksi liturgi lingkungan yang menyusun buku panduan ibadat.
- Tujuan: teks dan melodi pokok yang cepat didapat dan boleh dicetak untuk umat.
- Hambatan: harus mengetik ulang teks; tidak jelas apakah boleh mencetak massal.
- Perilaku: campuran desktop dan ponsel; hampir tidak mau membayar untuk lagu umum.
- Pemicu: unduhan gratis yang cepat dan pernyataan lisensi yang jelas.

**P4 — Pemesan Jasa Notasi**

- Profil: Agnes, 34 tahun, anggota koor yang memegang naskah tulisan tangan lama atau rekaman lagu.
- Tujuan: lembaran notasi digital standar (not angka atau balok) yang siap dibagikan ke koor.
- Hambatan: tidak tahu harga dan lama pengerjaan, takut hasil kurang akurat, berkas besar dan tersebar.
- Perilaku: berkomunikasi lewat WhatsApp; ingin kepastian sebelum membayar.
- Pemicu: contoh hasil, harga dan tenggat di awal, kebijakan revisi yang jelas.

**P5 — Admin / Kurator (pemilik platform)**

- Profil: 1–3 orang yang menyeleksi, mengunggah, menawar, dan mengerjakan jasa di sela pekerjaan utama.
- Tujuan: operasi ringan; pekerjaan berulang berjalan otomatis; mudah mengunggah partitur baru.
- Hambatan: waktu terbatas, risiko salah unggah, pesanan dan permintaan jasa tersebar di chat.
- Kebutuhan: panel admin sederhana, notifikasi pesanan dan permintaan baru, riwayat yang bisa ditelusuri.

### 2.2 Perjalanan Pengguna (User Journeys)

#### J1 — Dirigen menemukan dan membeli aransemen SATB

| Tahap | Aksi dan titik sentuh | Pikiran / emosi | Risiko dan peluang desain |
| --- | --- | --- | --- |
| 1. Pemicu | Kamis malam, butuh lagu komuni untuk Minggu Paskah; mencari lewat Google atau tautan di grup WhatsApp | Cemas, waktu terbatas | Halaman per masa liturgi yang ramah SEO; judul dan format jelas di hasil pencarian |
| 2. Penemuan | Masuk katalog, menyaring Masa Liturgi dan Kategori Lagu | Ingin cepat | Filter responsif, kartu hasil memuat format, kunci nada, dan harga |
| 3. Evaluasi | Membuka detail, memutar audio 30 detik, membaca melodi pokok, menggulir ke SATB yang terkunci | Tertarik tetapi ragu | Pratinjau jernih; blur memancing rasa ingin tahu; rincian isi paket (jumlah halaman, suara, kunci nada) |
| 4. Keputusan | Klik Beli, mengisi email atau WhatsApp | Khawatir soal keamanan dan kerumitan | Harga transparan, tanpa akun, info lisensi singkat, logo QRIS |
| 5. Pembayaran | Modal QRIS, membayar dari m-banking | Tegang menunggu | Batas waktu terlihat, status otomatis, tombol cadangan Saya sudah bayar |
| 6. Pengiriman | Halaman sukses dan email berisi tombol unduh | Lega | Tautan siap dalam hitungan detik; bisa diterbitkan ulang |
| 7. Pascabeli | Mencetak, latihan, kembali pekan depan, membaca artikel | Puas | Partitur terkait, artikel terkait, ajakan berlangganan kabar (opsional) |

#### J2 — Organis mencari iringan

1. Menemukan lagu lewat pencarian judul di katalog (pintasan pencarian ada di setiap halaman).
2. Menyaring Format Notasi: Not Balok dan melihat badge iringan di kartu hasil.
3. Di halaman detail, memeriksa kunci nada dan jumlah halaman iringan.
4. Membeli lewat alur yang sama dengan J1; setelah itu mengunduh PDF dan mencetaknya.
5. *Kasus tepi:* kunci nada tidak cocok. Sistem menampilkan varian kunci lain bila tersedia; jika tidak, pembeli diarahkan ke layanan jasa (Phase 2: transposisi sebagai produk).

#### J3 — Seksi liturgi mengambil melodi pokok gratis

1. Masuk dari pencarian atau halaman masa liturgi, menyaring Gratis.
2. Membuka detail, melihat melodi pokok dan teks, lalu menekan Unduh Gratis.
3. Unduhan langsung tersedia (email opsional); pernyataan lisensi cetak untuk umat terlihat jelas.
4. Ajakan halus ke aransemen berbayar untuk koor dan ke artikel terkait.

#### J4 — Klien memesan jasa tulis notasi

| Tahap | Aksi dan titik sentuh | Pikiran / emosi | Risiko dan peluang desain |
| --- | --- | --- | --- |
| 1. Penemuan | Halaman /jasa-tulis: jenis layanan, contoh hasil, rentang harga, estimasi waktu | Mencari kepastian | Contoh hasil nyata; FAQ revisi dan hak cipta |
| 2. Pengisian | Memilih jenis jasa, mengisi nama dan WhatsApp, menulis catatan | Ingin sederhana | Form singkat; hanya data yang benar-benar perlu |
| 3. Unggah | Memilih berkas audio atau foto; unggah langsung ke R2 dengan progres | Khawatir berkas besar | Progres, percobaan ulang, validasi tipe dan ukuran |
| 4. Konfirmasi | Menerima kode permintaan dan tombol WhatsApp ke admin | Menunggu | Janji waktu respons yang jelas |
| 5. Penawaran | Admin menetapkan harga dan estimasi; klien menyetujui lewat WhatsApp | Menimbang | Rincian harga; DP dibayar lewat tautan atau QRIS |
| 6. Pengerjaan | Admin mengerjakan; status berubah | Menunggu | Pembaruan status sederhana |
| 7. Penyerahan | Admin mengunggah hasil; klien menerima tautan unduh bertoken | Lega | Satu putaran revisi ringan sesuai kebijakan |

#### J5 — Admin menerbitkan partitur baru

1. Masuk ke panel admin (diverifikasi Cloudflare Access).
2. Mengisi metadata: judul, komposer, pengaransemen, masa liturgi, kategori, kunci nada, harga atau gratis.
3. Menjalankan skrip aset: master PDF diubah menjadi gambar pratinjau halaman 1 (jernih), gambar halaman terkunci (sudah di-blur), dan klip audio 30 detik.
4. Mengunggah master PDF ke bucket privat dan aset pratinjau ke bucket publik, lalu memeriksa tampilan pratinjau.
5. Menekan Terbitkan; halaman muncul di katalog dan sitemap, cache edge diperbarui.

#### J6 — Kasus tepi pembelian

- **QRIS kedaluwarsa:** pembeli melihat pesan jelas dan tombol Buat QRIS baru; tidak ada tagihan ganda.
- **Webhook terlambat:** halaman tetap mengecek status secara berkala dan memperbarui otomatis.
- **Email tidak sampai:** pembeli membuka halaman pesanan atau meminta kirim ulang dengan kode pesanan dan email.
- **Tautan 15 menit habis:** pembeli menekan Unduh lagi selama hak unduh masih berlaku.
- **Salah bayar atau nominal tidak sesuai:** pesanan ditandai untuk ditinjau admin; tidak ada unduhan otomatis.

## 3. Kebutuhan Fungsional (Epic, User Story, Acceptance Criteria)

Prioritas memakai MoSCoW (Must, Should, Could) dan fase rilis (MVP, P2, P3). Acceptance Criteria (AC) ditulis ringkas; format Given-When-Then dipakai di bagian yang perilakunya paling rawan salah tafsir. Ukuran epic (S, M, L) bersifat relatif dan dipakai untuk perencanaan di Bagian 5.

| Epic | Nama | Fase | Ukuran |
| --- | --- | --- | --- |
| EP-01 | Katalog dan Penemuan | MVP | M |
| EP-02 | Detail Partitur dan Pratinjau Freemium | MVP | L |
| EP-03 | Proteksi Tampilan Konten | MVP | S |
| EP-04 | Checkout QRIS Tanpa Akun | MVP | L |
| EP-05 | Pengiriman Unduhan dan Manajemen Pesanan | MVP | M |
| EP-06 | Jasa Tulis Notasi | MVP (pembayaran jasa otomatis di P2) | L |
| EP-07 | Blog Edukasi | MVP | S |
| EP-08 | Panel Admin **\[TAMBAHAN\]** | MVP | L |
| EP-09 | SEO, Analitik, dan Halaman Legal | MVP | M |

### EP-01 — Katalog dan Penemuan

*Tujuan: pengunjung menemukan partitur yang tepat untuk satu perayaan dalam hitungan detik.*

**US-01.1 Menjelajah per masa liturgi** · Must · MVP

Sebagai pengunjung, saya ingin menelusuri partitur menurut masa liturgi (Adven, Natal, Prapaskah, Pekan Suci, Paskah, Masa Biasa) agar lagu sesuai dengan perayaan.

- Given saya di beranda, When halaman dimuat, Then keenam masa liturgi tampil sebagai navigasi utama.
- Given saya membuka satu masa, Then URL berbentuk /katalog/{masa} dan hanya memuat partitur masa itu.
- Kartu partitur memuat judul, komposer atau pengaransemen, kategori, format notasi, kunci nada, dan badge Gratis atau harga.
- Hasil dibatasi 24 kartu per halaman dengan paginasi atau tombol Muat lebih banyak.

**US-01.2 Filter multi-faset** · Must · MVP

Sebagai pengunjung, saya ingin menyaring menurut kategori lagu (Pembuka, Mazmur Tanggapan, Bait Pengantar Injil, Persembahan, Komuni, Penutup), format notasi (Not Angka, Not Balok, SATB, Unisono), status gratis atau berbayar, dan kunci nada.

- Kombinasi filter tercermin di parameter URL sehingga bisa dibagikan.
- Hasil tampil dalam ≤ 1 detik pada kondisi normal berkat cache edge.
- Jika hasil kosong, tampil saran melonggarkan filter dan tautan ke katalog penuh.

**US-01.3 Pencarian** · Must · MVP

Sebagai pengunjung, saya ingin mencari berdasarkan judul atau nama komposer dan pengaransemen.

- Pencarian tidak peka huruf besar-kecil dan mengabaikan tanda baca; mulai dari 2 huruf.
- Hasil diurutkan menurut relevansi (judul yang persis cocok lebih dulu).
- Metode (FTS5 atau LIKE) diputuskan di Step 2 dengan menimbang biaya baca D1.

**US-01.4 Halaman taksonomi ramah SEO** · Should · MVP

- Kombinasi masa dan kategori yang punya ≥ 3 judul memiliki halaman sendiri dengan judul, deskripsi meta, dan teks pengantar unik.
- Halaman tanpa hasil diberi noindex.

**US-01.5 Rekomendasi terkait** · Could · P2

- Di halaman detail tampil 4 partitur terkait (masa sama atau komposer sama).

### EP-02 — Detail Partitur dan Pratinjau Freemium

*Tujuan: membuat pengunjung yakin akan isi paket tanpa membocorkan konten berbayar.*

**US-02.1 Halaman detail /partitur/{slug}** · Must · MVP

- Menampilkan judul, komposer, pengaransemen, masa, kategori, kunci nada, format, jumlah halaman, deskripsi, serta harga atau badge Gratis.
- Tombol utama Beli atau Unduh Gratis terlihat tanpa menggulir pada layar 360px.
- Data terstruktur schema.org yang sesuai disertakan; slug unik dan stabil (mengubah judul tidak mengubah URL).

**US-02.2 Pratinjau bertahap (Curiosity Gap)** · Must · MVP · **\[PERUBAHAN R1\]**

Sebagai pengunjung, saya ingin melihat melodi pokok dengan jernih dan sekilas aransemen lengkap agar bisa menilai sebelum membeli.

- Halaman 1 atau melodi pokok tampil terbuka, bersih, dan beresolusi tinggi (gambar dari bucket publik).
- Halaman lanjutan tampil dari gambar pratinjau terkunci yang resolusinya rendah dan sudah di-blur saat aset dibuat; kartu penawaran mengambang di atasnya.
- Given saya melepas efek CSS lewat DevTools atau membuka URL gambar langsung, Then yang terlihat tetap versi terkunci, bukan konten asli.
- Kartu penawaran memuat isi paket (jumlah halaman, suara, kunci nada), harga, tombol Beli, dan ringkasan lisensi.
- Gambar memakai lazy loading dan dimensi tetap agar layout tidak bergeser (CLS).

**US-02.3 Sampel audio 30 detik** · Must · MVP · **\[PERUBAHAN R12\]**

- Pemutar memutar berkas yang durasinya ≤ 30 detik (dipotong fisik, bitrate rendah) dari bucket publik.
- Tidak autoplay; hanya satu pemutar aktif pada satu waktu; berkas tidak dimuat sebelum tombol Play ditekan agar hemat data seluler.
- Bila audio tidak tersedia, komponen disembunyikan tanpa meninggalkan ruang kosong.

**US-02.4 Unduhan gratis** · Must · MVP

Sebagai pengunjung, saya ingin mengunduh partitur gratis tanpa checkout.

- Tombol Unduh Gratis menerbitkan tautan bertoken tanpa pembayaran; email opsional dengan persetujuan eksplisit untuk menerima kabar.
- Dibatasi rate limit per IP dan Turnstile untuk mencegah penyalinan massal.
- Pernyataan lisensi tampil di dekat tombol.

**US-02.5 Informasi lisensi** · Must · MVP

- Setiap halaman detail menampilkan ringkasan lisensi (boleh dipakai untuk koor dan ibadat; dilarang menjual ulang atau mengunggah ulang) dan tautan ke Syarat dan Ketentuan lengkap.

### EP-03 — Proteksi Tampilan Konten (Defense in Depth)

*Catatan penting: lapisan ini hanya penghalang ringan. Keamanan nyata berada pada US-02.2, EP-05, dan lisensi.*

**US-03.1 Pembatasan interaksi** · Must · MVP

- Menu klik kanan (contextmenu) dan seret gambar (dragstart) dibatalkan pada kanvas pratinjau; user-select none diterapkan pada kanvas.
- Pembatasan tidak diterapkan ke teks halaman lain agar aksesibilitas terjaga.

**US-03.2 Watermark** · Must · MVP

- Lapisan semi-transparan berisi identitas platform di atas pratinjau; cukup tipis sehingga melodi pokok tetap terbaca; tidak menangkap klik.

**US-03.3 Blur saat jendela kehilangan fokus** · Should · MVP · **\[PERUBAHAN R2\]**

- Di desktop (pointer halus), saat jendela kehilangan fokus kanvas pratinjau di-blur kuat (≥ 30px) seketika; saat fokus kembali blur dilepas.
- Tidak aktif di ponsel dan di halaman checkout (agar tidak bentrok dengan pindah ke aplikasi m-banking atau jendela pembayaran).

**US-03.4 Proteksi cetak** · Should · MVP

- Saat dicetak dari browser, kanvas pratinjau disembunyikan dan diganti pesan bahwa cetak tersedia setelah pembelian; PDF unduhan tidak terpengaruh.

**US-03.5 Telemetri percobaan** · Could · P2

- Mencatat jumlah kejadian blur dan cetak secara agregat tanpa data pribadi untuk menilai seberapa sering proteksi menimbulkan gesekan.

### EP-04 — Checkout QRIS Tanpa Akun

*Tujuan: dari klik Beli sampai pembayaran terkonfirmasi tanpa membuat akun dan tanpa campur tangan admin.*

**US-04.1 Memulai pembelian** · Must · MVP

- Email wajib (validasi format), WhatsApp opsional; Turnstile harus lolos sebelum pesanan dibuat.
- Server membuat pesanan berstatus pending dengan kode unik (misalnya LN-AAMMDD-XXXX); nominal diambil dari server, bukan dari klien.
- Dua pesanan pending identik (email dan partitur sama) dalam 5 menit tidak digandakan; pesanan yang ada ditampilkan kembali.

**US-04.2 Modal QRIS** · Must · MVP

- Menampilkan kode QR, nominal, hitung mundur kedaluwarsa (usulan 15 menit), dan langkah singkat cara bayar.
- Tersedia tombol simpan gambar QR untuk pembeli yang membayar dari ponsel yang sama; modal bisa dibuka lagi dari halaman pesanan.

**US-04.3 Konfirmasi otomatis lewat webhook** · Must · MVP · **\[TAMBAHAN R9\]**

- Tanda tangan notifikasi vendor diverifikasi sebelum diproses; yang gagal ditolak dan dicatat.
- Kode pesanan dan nominal dicocokkan; ketidaksesuaian menandai pesanan untuk ditinjau admin.
- Pemrosesan idempoten: notifikasi yang sama berulang tidak menghasilkan token atau email ganda.
- Perubahan status ke paid dan penerbitan hak unduh terjadi dalam satu transaksi D1.

**US-04.4 Cadangan status (polling)** · Must · MVP

- Halaman memeriksa status pesanan setiap 3–5 detik selama QRIS aktif.
- Jika pembeli menekan Saya sudah bayar dan webhook belum masuk dalam 60 detik, server menanyakan status langsung ke vendor lalu memperbarui pesanan.

**US-04.5 Pembayaran gagal atau kedaluwarsa** · Must · MVP

- Status expired atau failed tampil dengan pesan jelas; tombol Buat QRIS baru membuat percobaan pembayaran baru.
- Pesanan yang belum lunas tidak pernah memiliki hak unduh.

**US-04.6 Rekonsiliasi harian** · Should · MVP

- Tugas terjadwal (Cron Trigger) mencocokkan pesanan pending yang lebih dari 1 jam dan pesanan paid tanpa hak unduh dengan data vendor; ringkasan dikirim ke admin.

**US-04.7 Refund dan sengketa** · Should · MVP

- Refund diproses manual lewat vendor; pesanan ditandai refunded dan hak unduh dicabut. Penambahan status dibahas di Step 2.

### EP-05 — Pengiriman Unduhan dan Manajemen Pesanan

*Tujuan: pembeli menerima berkas dalam hitungan detik dan bisa memulihkannya sendiri jika ada kendala.*

**US-05.1 Penerbitan hak unduh** · Must · MVP · **\[PERUBAHAN R3, R4\]**

- Setelah paid, sistem membuat token acak yang kuat (disimpan dalam bentuk hash).
- Hak unduh berlaku 7 hari dan maksimal 5 unduhan (usulan; dapat dikonfigurasi).
- Setiap klik Unduh menghasilkan akses berumur 15 menit ke master PDF; master tidak pernah berada di bucket publik atau di URL tetap.

**US-05.2 Halaman status pesanan /pesanan/{kode}** · Must · MVP

- Dapat diakses dengan token di URL, atau dengan kode pesanan ditambah email.
- Menampilkan status, rincian, sisa hak unduh, dan tombol Unduh; halaman diberi noindex.

**US-05.3 Email transaksional** · Must · MVP

- Email berisi bukti pembayaran, kode pesanan, tombol unduh, dan kontak dukungan; terkirim ≤ 1 menit setelah lunas.
- Kegagalan kirim dicoba ulang dan dicatat; halaman sukses tetap menyediakan unduhan walau email gagal.

**US-05.4 Kirim ulang tautan** · Must · MVP

- Input kode pesanan dan email; respons selalu generik sehingga tidak membocorkan ada atau tidaknya pesanan.
- Dibatasi 3 permintaan per jam per pesanan.

**US-05.5 Dukungan pembeli** · Should · MVP

- Tombol WhatsApp ke admin dengan kode pesanan sudah terisi di pesan.

**US-05.6 Notifikasi WhatsApp otomatis** · Could · P2

### EP-06 — Jasa Tulis Notasi

*Tujuan: permintaan jasa masuk lengkap dan terstruktur, dengan alur uang dan serah-terima yang jelas.*

**US-06.1 Halaman layanan** · Must · MVP

- Menjelaskan tiga layanan (transkripsi not balok ke not angka atau sebaliknya; aransemen koor SATB; iringan instrumen organ atau piano), contoh hasil, rentang harga, estimasi waktu, kebijakan revisi, FAQ, dan pernyataan hak cipta.

**US-06.2 Formulir pemesanan** · Must · MVP

- Isian: jenis jasa, nama, WhatsApp (validasi format nomor Indonesia), catatan, lampiran; Turnstile wajib.
- Data tersimpan sebagai permintaan berstatus review dengan kode permintaan unik.

**US-06.3 Unggah referensi langsung ke R2** · Must · MVP · **\[TAMBAHAN R10\]**

- Klien meminta URL unggah; server memeriksa tipe dan ukuran yang dideklarasikan lalu menerbitkan presigned PUT URL yang terikat pada satu kunci objek di prefix /temp dan berumur pendek.
- Batas usulan: audio (mp3, m4a, wav) ≤ 50 MB; gambar atau PDF (jpg, png, pdf) ≤ 15 MB; maksimal 5 berkas per permintaan.
- Browser mengunggah langsung ke R2 dengan indikator progres dan percobaan ulang; CORS bucket dibatasi ke domain situs.
- Berkas yatim di /temp dihapus otomatis lewat lifecycle rule setelah 7 hari; berkas yang dipakai dipindahkan ke lokasi permanen saat formulir dikirim.

**US-06.4 Konfirmasi dan notifikasi admin** · Must · MVP

- Halaman konfirmasi menampilkan kode permintaan dan tombol WhatsApp ke admin; admin menerima notifikasi email untuk setiap permintaan baru.

**US-06.5 Penawaran harga** · Must · MVP

- Admin menetapkan harga dan estimasi, status berubah ke quoted; klien dihubungi lewat WhatsApp (manual pada MVP).

**US-06.6 Pembayaran jasa** · Should · MVP manual, P2 otomatis · **\[TAMBAHAN R15\]**

- MVP: admin mengirim tautan pembayaran atau QRIS; DP 50% (usulan) mengubah status menjadi in\_progress; pelunasan sebelum penyerahan hasil.
- P2: invoice dan pembayaran di dalam aplikasi.

**US-06.7 Penyerahan hasil** · Must · MVP

- Admin mengunggah hasil ke bucket privat dan mengirim tautan bertoken (mekanisme sama dengan EP-05); status menjadi completed.
- Berkas sumber klien dihapus setelah 90 hari (usulan) kecuali klien meminta lain.

### EP-07 — Blog Edukasi

*Tujuan: membangun otoritas dan lalu lintas organik yang mengalir ke katalog.*

**US-07.1 Daftar dan detail artikel** · Must · MVP · **\[PERUBAHAN R6\]**

- Daftar artikel terbaru dengan paginasi; halaman detail menampilkan judul, tanggal, penulis, dan perkiraan waktu baca.
- Artikel ditulis sebagai Markdown di repository dan dibangun statis (SSG); umpan RSS tersedia (Should).

**US-07.2 Tautan kontekstual ke partitur** · Should · MVP

- Metadata artikel dapat menautkan 1–3 partitur terkait; kartu partitur tampil di akhir artikel.

**US-07.3 Konten awal** · Must · MVP

- Minimal 6 artikel awal sebelum peluncuran, mencakup panduan interpretasi lagu, sejarah liturgi, dan tip vokal paduan suara.

**US-07.4 Editor web dan tabel articles** · Could · P2

### EP-08 — Panel Admin **\[TAMBAHAN R7\]**

*Tujuan: seluruh operasi harian dapat dilakukan lewat browser tanpa menyentuh basis data.*

**US-08.1 Autentikasi admin** · Must · MVP

- Seluruh rute /admin dan /api/admin dilindungi Cloudflare Access (OTP email atau penyedia identitas); aplikasi tetap memverifikasi token Access di server dan menolak permintaan tanpa token.
- MFA dianjurkan; setiap aksi admin tercatat (siapa, apa, kapan).

**US-08.2 Kelola partitur** · Must · MVP

- Tambah, ubah, dan hapus (soft delete); status draft atau terbit.
- Validasi kelengkapan sebelum terbit: master PDF, gambar pratinjau, harga atau tanda gratis, masa liturgi, dan kategori; slug dibuat otomatis dan unik.

**US-08.3 Pipeline aset pratinjau** · Must · MVP

- Skrip CLI offline mengubah master PDF menjadi gambar halaman 1 yang jernih, gambar halaman terkunci beresolusi rendah dan ter-blur, serta klip audio 30 detik.
- Keluaran memakai penamaan konsisten dan siap diunggah ke bucket publik; proses ini tidak berjalan di Workers.

**US-08.4 Kelola pesanan** · Must · MVP

- Daftar dengan filter status, tanggal, kode, dan email; detail pesanan; terbitkan ulang hak unduh; tandai refund; ekspor CSV.

**US-08.5 Kelola permintaan jasa** · Must · MVP

- Daftar per status, ubah status, catatan internal, harga dan estimasi, unduh berkas referensi, unggah hasil.

**US-08.6 Dasbor ringkas** · Should · MVP

- Pendapatan, jumlah pesanan, konversi, partitur terlaris, dan permintaan jasa baru untuk periode 7, 30, dan 90 hari.

### EP-09 — SEO, Analitik, dan Halaman Legal

**US-09.1 SEO teknis** · Must · MVP

- Sitemap, robots, canonical, tag Open Graph, dan data terstruktur; halaman pesanan dan admin ber-noindex; URL berbahasa Indonesia dan stabil.

**US-09.2 Analitik** · Must · MVP

- Cloudflare Web Analytics (atau setara tanpa cookie) ditambah event kunci: lihat detail, putar sampel, klik beli, QRIS tampil, lunas, unduh.
- Event tidak memuat data pribadi; penulisan ke D1 diagregasi atau dibatch agar kuota tulis terjaga.

**US-09.3 Halaman legal** · Must · MVP · **\[TAMBAHAN R11\]**

- Syarat dan Ketentuan (lisensi penggunaan, larangan redistribusi, kebijakan refund), Kebijakan Privasi (selaras dengan UU PDP), Kebijakan Hak Cipta dan Takedown, serta Kontak.

**US-09.4 Prosedur takedown** · Must · MVP

- Tersedia formulir atau email khusus; admin dapat menarik partitur (kembali ke draft) dan mencabut tautan unduh aktif dalam hitungan menit, dengan pencatatan.

## 4. Kebutuhan Non-Fungsional

### 4.1 Keamanan

| Area | Persyaratan |
| --- | --- |
| Konten berbayar | Master PDF hanya berada di bucket privat tanpa listing publik; akses hanya lewat hak unduh yang divalidasi server; bucket publik hanya berisi pratinjau terkunci, sampul, dan sampel audio |
| Token | Acak kriptografis ≥ 128 bit, disimpan sebagai hash, punya masa berlaku dan batas penggunaan |
| Webhook pembayaran | Verifikasi tanda tangan, cek nominal dan kode pesanan, idempoten, simpan payload mentah untuk audit |
| Validasi input | Semua input divalidasi di server; kueri berparameter melalui Drizzle; keluaran di-escape |
| Unggahan | Presigned PUT terikat satu kunci objek dan berumur pendek; whitelist tipe dan ukuran; CORS dibatasi ke domain situs; prefix /temp dengan lifecycle; berkas klien tidak pernah disajikan publik |
| Admin | Cloudflare Access ditambah verifikasi token di server; MFA; log audit; hak akses minimum |
| Anti-bot | Turnstile dan rate limiting pada checkout, kirim ulang tautan, unduhan gratis, formulir jasa, dan permintaan URL unggah |
| Transport dan header | HTTPS wajib, HSTS, CSP ketat, X-Content-Type-Options, Referrer-Policy, pembatasan framing |
| Rahasia | Kunci API dan kredensial disimpan sebagai secret Cloudflare; tidak pernah di repository atau sisi klien |
| Data pribadi | Kumpulkan seminimal mungkin (email, WhatsApp); retensi terdefinisi; permintaan hapus data diproses ≤ 14 hari kerja (usulan) |
| Cadangan | Ekspor D1 terjadwal ke bucket privat, ditambah fitur pemulihan bawaan D1 (ketersediaan diverifikasi saat implementasi); uji pemulihan sebelum peluncuran |

### 4.2 Skalabilitas dan Kapasitas

- **Beban rujukan (asumsi):** ribuan kunjungan per hari dan ratusan pesanan per bulan; lonjakan musiman (Adven, Natal, Prapaskah dan Pekan Suci, Paskah) bisa 3–5 kali rata-rata. Sistem harus tetap stabil pada lonjakan tersebut.
- **Cache dan CDN:** halaman katalog dan detail memakai cache edge dengan stale-while-revalidate; aset statis dan berat disajikan lewat CDN dan R2.
- **Hemat D1:** indeks pada kolom filter dan slug, satu kueri utama per halaman, tanpa pola N+1, tulis hanya untuk kejadian penting (pesanan, permintaan jasa, pembaruan admin).
- **Pemantauan kuota:** peringatan pada 70% dan 90% dari batas harian atau bulanan; rencana naik ke paket berbayar Workers bila ambang 70% terlampaui berulang.
- **Degradasi terkendali:** bila kuota menipis, fitur non-esensial (event analitik, rekomendasi) dimatikan lebih dulu; checkout dan unduhan selalu diprioritaskan.
- **Beban berat di luar Workers:** pemrosesan PDF dan audio dilakukan offline oleh admin.

### 4.3 Performa

| Metrik | Batas wajib | Target |
| --- | --- | --- |
| LCP (p75, seluler) | ≤ 2,5 dtk | ≤ 1,5 dtk |
| INP (p75) | ≤ 200 ms | ≤ 200 ms |
| CLS | ≤ 0,1 | ≤ 0,05 |
| TTFB halaman katalog (cache hit) | ≤ 600 ms | ≤ 300 ms |
| Respons API pembuatan pesanan (p95) | ≤ 1 dtk | ≤ 800 ms |
| Webhook diterima sampai hak unduh terbit (p95) | ≤ 5 dtk | ≤ 3 dtk |
| Bank mengonfirmasi sampai tautan siap (p95) | ≤ 10 dtk | ≤ 8 dtk |
| Bobot halaman detail tanpa audio | ≤ 500 KB | JavaScript ≤ 100 KB |

Catatan: waktu konfirmasi di sisi bank berada di luar kendali sistem, sehingga SLO utama diukur sejak webhook diterima; ukuran sejak bank konfirmasi dipantau sebagai indikator tambahan. Teknik wajib: gambar WebP atau AVIF responsif, font subset, Astro islands seminimal mungkin, audio tidak dimuat sebelum diputar.

### 4.4 Ketersediaan dan Keandalan

- Target ketersediaan 99,5% per bulan; paket gratis tidak memberikan jaminan SLA kontraktual, jadi target ini bersifat tujuan operasional.
- Idempotensi di seluruh jalur pembayaran; notifikasi dan email dicoba ulang dengan backoff; email gagal ditampung di tabel antrean sederhana (outbox) di D1.
- RPO ≤ 24 jam dan RTO ≤ 4 jam (usulan); runbook tertulis untuk webhook mati, D1 tidak tersedia, vendor email atau pembayaran bermasalah.
- Halaman pemeliharaan dan jalur cadangan lewat WhatsApp admin bila pembayaran atau unduhan terganggu.

### 4.5 Standar UX/UI

- **Mobile-first:** desain dasar 360px, area sentuh ≥ 44px, nyaman di jaringan lambat dan mode hemat data.
- **Sistem desain:** Tailwind CSS dan DaisyUI dengan tema kustom, ikon Lucide, komponen konsisten (kartu partitur, badge, modal, toast, skeleton).
- **Warna liturgi sebagai aksen** (usulan untuk Step 3): ungu untuk Adven dan Prapaskah, putih atau emas untuk Natal dan Paskah, hijau untuk Masa Biasa, merah untuk Pekan Suci; selalu disertai label teks agar tidak bergantung pada warna.
- **Aksesibilitas WCAG 2.1 AA:** kontras memadai, fokus terlihat, label formulir, teks alternatif, dukungan reduced motion; pembatasan seleksi teks hanya pada kanvas pratinjau dengan deskripsi isi paket dalam teks biasa sebagai alternatif.
- **Pratinjau terbaca di 360px:** disediakan zoom terkontrol di dalam komponen pratinjau agar not tetap terbaca.
- **Bahasa dan nada:** Bahasa Indonesia sebagai bahasa utama, nada hangat dan sopan, istilah liturgis dipakai dengan benar.
- **Keadaan lengkap:** setiap halaman utama punya tampilan loading (skeleton), kosong, galat, dan sukses.
- **Kejelasan harga:** harga final dalam Rupiah tanpa biaya tersembunyi.

### 4.6 Observabilitas dan Operasi

- Log terstruktur dengan ID pesanan atau ID permintaan, tanpa data pribadi; pelacakan galat.
- Peringatan ke admin untuk: webhook gagal berturut-turut, pesanan paid tanpa hak unduh, kuota ≥ 70%, kegagalan email, dan lonjakan galat 4xx atau 5xx.
- Dasbor operasional: pesanan per status, latensi webhook, kegagalan, dan pemakaian kuota.

### 4.7 Kepatuhan dan Hukum

Bagian ini bukan nasihat hukum; konsultasikan penerapannya dengan penasihat hukum.

- **Hak cipta:** hanya menerbitkan karya milik sendiri, domain publik, atau yang berizin tertulis; izin dicatat per judul; atribusi komposer dan pengaransemen selalu tampil; prosedur takedown tersedia (US-09.4).
- **Pelindungan data pribadi:** selaras dengan UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi: dasar persetujuan, kebijakan privasi, retensi, dan hak hapus data.
- **Usaha dan pajak:** bentuk usaha, kewajiban perpajakan, dan syarat onboarding vendor pembayaran perlu dikonfirmasi dengan profesional dan vendor.
- **Jasa notasi:** pemesan menyatakan memiliki hak atau izin atas karya yang diserahkan untuk ditranskripsi.

### 4.8 Kompatibilitas

- Dua versi stabil terakhir Chrome, Safari, Firefox, dan Edge; Android 8 ke atas (Chrome) dan iOS Safari 15 ke atas.
- Halaman katalog dan blog tetap terbaca tanpa JavaScript (progressive enhancement); nyaman di jaringan 3G atau 4G.

### 4.9 Kemudahan Pemeliharaan

- TypeScript, migrasi Drizzle, lint dan tes otomatis (CI), lingkungan staging dengan preview deployment, konfigurasi infrastruktur di repository.
- Tes otomatis untuk webhook dan alur checkout memakai sandbox vendor; runbook operasional terdokumentasi.

## 5. Ruang Lingkup MVP vs Roadmap Phase 2 dan 3

### 5.1 Ruang Lingkup MVP (Phase 1)

MVP mencakup seluruh user story berlabel MVP pada Bagian 3 (EP-01 sampai EP-09). Fokusnya membuktikan loop inti: temukan, pratinjau, bayar, unduh, ditambah pemesanan jasa yang terstruktur.

| Termasuk MVP | Ditunda (P2 atau P3) |
| --- | --- |
| Katalog, filter, pencarian dasar | Rekomendasi terkait, pencarian FTS5 lanjutan |
| Detail partitur dengan pratinjau terkunci aman | A/B test teaser dan personalisasi |
| Sampel audio 30 detik | Audio latihan per suara sebagai produk |
| Checkout QRIS tanpa akun, webhook, polling, rekonsiliasi | Akun, Pustaka Saya, kupon, paket bundel |
| Hak unduh bertoken, halaman pesanan, email | Watermark unik per pembeli, notifikasi WhatsApp otomatis |
| Formulir jasa dengan unggah langsung, penawaran, penyerahan hasil | Invoice dan pembayaran jasa dalam aplikasi |
| Blog Markdown | Editor web artikel dan tabel articles |
| Panel admin dan skrip pipeline aset | Dasbor analitik lanjutan |
| SEO, analitik dasar, halaman legal, takedown | Internasionalisasi |

**Kriteria peluncuran MVP (go-live checklist)**

- Minimal 30 judul terbit (≥ 10 di antaranya berbayar) dengan catatan izin hak cipta lengkap, serta 6 artikel blog.
- Uji pembayaran di sandbox lulus dan 3 transaksi nyata nominal kecil berhasil sampai unduhan.
- Uji keamanan: master PDF tidak dapat diakses tanpa token; webhook palsu atau ganda ditolak; token kedaluwarsa tidak berfungsi.
- Uji di minimal 3 perangkat Android dan 1 iOS pada jaringan seluler.
- Pemulihan cadangan D1 sudah diuji; peringatan dan pemantauan aktif; admin sudah dilatih memakai panel.
- Halaman legal terbit dan kanal takedown berfungsi.

### 5.2 Roadmap

| Fase | Tema | Isi utama | Syarat masuk fase berikutnya |
| --- | --- | --- | --- |
| Phase 1 (MVP) | Membuktikan loop inti | Seluruh cakupan MVP di atas | Baseline 90 hari tersedia; konversi ≥ 1%; ≥ 98% pesanan lunas menerima tautan otomatis; tanpa insiden kebocoran konten; ≥ 5 proyek jasa selesai |
| Phase 2 | Pertumbuhan dan retensi | Akun opsional (magic link) dan Pustaka Saya; kalender liturgi dengan halaman Lagu untuk Minggu ini; paket bundel per masa liturgi dan kupon; watermark unik per pembeli (asinkron); varian kunci nada dan transposisi sebagai produk; audio latihan per suara; editor web artikel; pencarian FTS5; invoice dan pembayaran jasa dalam aplikasi; notifikasi WhatsApp otomatis; rekomendasi terkait dan buletin | Pendapatan menutup biaya operasional dan waktu admin; basis pembeli berulang terukur; kesiapan hukum untuk kontributor |
| Phase 3 | Skala dan ekosistem | Marketplace kontributor dengan bagi hasil dan verifikasi hak cipta; langganan atau keanggotaan paroki dan lisensi institusi; PWA dengan akses offline untuk partitur yang dibeli; pemutar partitur interaktif (MusicXML) dan transposisi otomatis; metode pembayaran tambahan; kemitraan resmi dengan penerbit atau lembaga liturgi untuk katalog berlisensi | Ditetapkan setelah evaluasi Phase 2 |

### 5.3 Urutan Pengerjaan yang Disarankan

Urutan ini mendahulukan risiko dan nilai terbesar, yaitu keamanan unduhan dan alur pembayaran.

1. **Fondasi:** repository, CI, skema D1, dua bucket R2, Cloudflare Access, lingkungan staging. *(ukuran M)*
2. **Konten dan pratinjau:** panel admin dasar, pipeline aset, katalog, detail, pratinjau terkunci, proteksi tampilan (EP-01, EP-02, EP-03, US-08.2, US-08.3). *(ukuran L)*
3. **Pembayaran dan unduhan:** checkout QRIS, webhook, polling, hak unduh, email, halaman pesanan, rekonsiliasi (EP-04, EP-05). *(ukuran L)*
4. **Jasa notasi:** halaman layanan, formulir, unggah langsung, alur penawaran dan penyerahan (EP-06, US-08.5). *(ukuran M)*
5. **Blog, SEO, legal, analitik:** EP-07 dan EP-09, ditambah dasbor ringkas (US-08.6). *(ukuran M)*
6. **Pengerasan dan pra-peluncuran:** uji keamanan, uji lonjakan beban, uji perangkat, latihan pemulihan cadangan, go-live checklist. *(ukuran S)*

## 6. Key Performance Indicators (KPI) dan Metrik Keberhasilan

### 6.1 North Star Metric

**Jumlah pesanan lunas yang berhasil diunduh per minggu.** Metrik ini hanya naik jika pengunjung menemukan lagu, yakin dengan pratinjau, berhasil membayar, dan benar-benar menerima berkas, sehingga mencerminkan seluruh loop inti.

### 6.2 Tabel KPI

Target bertanda *usulan* perlu dikalibrasi setelah baseline 90 hari.

| Tahap | KPI | Definisi | Target | Sumber |
| --- | --- | --- | --- | --- |
| Akuisisi | Kunjungan organik | Sesi dari mesin pencari per bulan | Tren naik ≥ 10% per bulan selama 6 bulan pertama (usulan) | Cloudflare Web Analytics, Search Console |
| Akuisisi | Produksi konten | Artikel blog terbit per bulan | ≥ 4 | Repository |
| Aktivasi | Keterlibatan pratinjau | Persentase sesi halaman detail yang memutar sampel atau menggulir ke pratinjau terkunci | ≥ 35% (usulan) | Event analitik |
| Konversi | **Konversi partitur berbayar** | Pesanan lunas dibagi sesi unik yang melihat halaman detail partitur berbayar | **1–3%** (3% sebagai target tantangan) | Event analitik, D1 |
| Konversi | Penyelesaian checkout | Pesanan lunas dibagi QRIS yang ditampilkan | ≥ 60% (usulan) | D1 |
| Konversi | Unduhan gratis | Unduhan gratis per sesi halaman detail partitur gratis | Baseline dulu | Event analitik |
| Pendapatan | Pendapatan bulanan dan nilai pesanan rata-rata | Total pesanan lunas dan rata-rata per pesanan | Ditetapkan setelah baseline | D1 |
| Retensi | Pembeli berulang | Email yang membeli lagi dalam 90 hari | ≥ 20% (usulan) | D1 |
| Jasa | Permintaan dan konversi jasa | Permintaan baru per bulan; persentase quoted menjadi dibayar | ≥ 10 permintaan; ≥ 30% | D1 |
| Jasa | Kecepatan respons | Waktu dari permintaan masuk sampai penawaran | ≤ 24 jam | D1 |
| Jasa | Kepuasan | Skor kepuasan klien setelah penyerahan | ≥ 4 dari 5 | Survei singkat |

### 6.3 Metrik Keandalan dan Pembatas (Guardrail)

| KPI | Definisi | Target |
| --- | --- | --- |
| Kecepatan penerbitan unduhan | Waktu dari webhook diterima sampai tautan siap (p95) | ≤ 5 dtk; indikator tambahan sejak bank konfirmasi ≤ 10 dtk |
| Tingkat otomatisasi | Pesanan lunas yang menerima tautan tanpa intervensi admin | ≥ 98% |
| Galat webhook | Notifikasi yang gagal diproses | < 0,5% |
| Keluhan dan refund | Pesanan lunas yang berujung keluhan atau refund | < 2% |
| Kecepatan halaman | LCP p75 seluler | ≤ 2,5 dtk wajib, ≤ 1,5 dtk target |
| Pemakaian kuota | Pemakaian puncak terhadap batas harian dan bulanan | < 70% |
| Insiden kebocoran konten | Master PDF terakses tanpa hak unduh sah | 0 |
| Respons takedown | Waktu dari laporan sampai konten ditarik | ≤ 24 jam |

### 6.4 Instrumentasi dan Rutinitas Peninjauan

- **Funnel yang dicatat:** lihat detail, putar sampel, gulir ke pratinjau terkunci, klik Beli, QRIS tampil, lunas, unduh. Event tidak memuat data pribadi.
- **Rutinitas:** tinjau dasbor mingguan (north star, konversi, kegagalan); evaluasi bulanan terhadap target dan syarat masuk fase pada Bagian 5.2.

## 7. Risiko dan Mitigasi

| ID | Risiko | Dampak | Peluang | Mitigasi |
| --- | --- | --- | --- | --- |
| RK1 | Pelanggaran hak cipta pada partitur yang diterbitkan | Tinggi | Sedang | Kebijakan kurasi, catatan izin per judul, atribusi, prosedur takedown, hanya karya sendiri atau berizin |
| RK2 | Konten berbayar bocor (tangkapan layar, PDF dibagikan) | Sedang | Tinggi | Pratinjau aman sejak sumber, lisensi jelas, watermark unik di Phase 2; harga terjangkau mengurangi insentif; kebocoran parsial diterima sebagai risiko residual |
| RK3 | Vendor pembayaran menolak onboarding atau biaya tidak sesuai | Tinggi | Sedang | Konfirmasi lebih awal; lapisan pembayaran dibuat modular agar vendor bisa diganti |
| RK4 | Kuota Free Tier terlampaui saat lonjakan musiman | Sedang | Sedang | Cache edge, pemantauan 70% dan 90%, degradasi terkendali, rencana naik paket |
| RK5 | Webhook gagal atau terlambat | Tinggi | Rendah | Polling cadangan, rekonsiliasi harian, peringatan otomatis |
| RK6 | Penyalahgunaan unggah dan spam formulir | Sedang | Sedang | Turnstile, rate limit, batas ukuran dan tipe, lifecycle /temp |
| RK7 | Konversi rendah karena nilai atau harga kurang jelas | Sedang | Sedang | Perbaiki kartu penawaran, uji rentang harga, analisis funnel |
| RK8 | Ketergantungan pada satu admin dan antrean jasa menumpuk | Sedang | Sedang | Otomasi pekerjaan berulang, batas kapasitas jasa, SLA realistis |
| RK9 | Proteksi tampilan mengganggu pengalaman atau aksesibilitas | Rendah | Sedang | Hanya desktop, terbatas pada kanvas pratinjau, telemetri, siap dimatikan |
| RK10 | Perubahan versi Astro atau platform Cloudflare | Rendah | Sedang | Kunci versi, uji di staging, tinjau catatan rilis sebelum upgrade |
| RK11 | Email transaksional masuk spam | Sedang | Sedang | SPF, DKIM, DMARC; halaman sukses dan halaman pesanan sebagai cadangan |
| RK12 | Sengketa refund atau pembayaran ganda | Rendah | Rendah | Kebijakan tertulis, kode pesanan unik, log lengkap |

## 8. Asumsi Terbuka dan Keputusan yang Diperlukan

Poin berikut menentukan isi Step 2 dan Step 3. Anda cukup menjawab dengan nomor dan pilihan.

1. **Perubahan R1–R15:** disetujui seluruhnya, atau ada yang dikembalikan ke rancangan awal? Yang paling berdampak: R1 dan R2 (proteksi pratinjau), R3 (hak unduh 7 hari dan 5 kali), R5 dan R6 (katalog SSR dengan cache, blog Markdown).
2. **Vendor pembayaran:** Midtrans, Mayar, atau alternatif lain. Keputusan bergantung pada status usaha Anda (perorangan atau badan usaha), biaya, dan dukungan QRIS dinamis.
3. **Sumber konten:** apakah seluruh katalog awal adalah karya sendiri atau berizin tertulis? Siapa pengaransemen utamanya?
4. **Harga:** rentang harga partitur berbayar dan jasa, serta apakah ada harga minimum.
5. **Melodi pokok gratis:** boleh diunduh sebagai PDF (usulan) atau hanya dilihat di layar?
6. **Notifikasi admin:** email saja, atau juga WhatsApp?
7. **Kebijakan refund:** usulan tidak ada refund untuk produk digital yang sudah diunduh kecuali berkas rusak atau salah.
8. **Jasa notasi:** apakah DP 50% dan satu putaran revisi ringan dapat diterima?
9. **Merek dan bahasa:** domain dan nama merek sudah ada? Konten hanya Bahasa Indonesia?

## 9. Langkah Berikutnya dan Riwayat Revisi

**Setelah PRD ini disetujui:**

- **Step 2 — Arsitektur Basis Data dan Diagram ERD Mermaid:** revisi skema (status draft atau terbit pada scores; hash token; tabel hak unduh dan log unduhan; webhook\_events untuk idempotensi; outbox email; status refunded; log audit admin; tabel referensi masa dan kategori; indeks), keputusan arsitektur mekanisme unduhan (R4), serta strategi cache dan kueri.
- **Step 3 — Mockup UI Interaktif:** beranda dan katalog, detail partitur dengan teaser, modal QRIS, halaman pesanan, formulir jasa, dan panel admin ringkas, memakai tema DaisyUI dengan aksen warna liturgi.

| Versi | Tanggal | Perubahan |
| --- | --- | --- |
| 1.0 | 8 Oktober 2026 | Draft awal berbasis PRD LiturgiNotes, ditambah 15 rekomendasi perubahan dan tambahan |

## Lampiran A — Glosarium

| Istilah | Arti |
| --- | --- |
| SATB | Susunan empat suara paduan suara: Sopran, Alto, Tenor, Bas |
| Melodi pokok | Garis melodi utama lagu, biasanya satu suara tanpa aransemen |
| Not angka dan not balok | Dua sistem penulisan notasi: berbasis angka dan berbasis paranada |
| Masa liturgi | Pembagian tahun liturgi Gereja Katolik: Adven, Natal, Prapaskah, Pekan Suci, Paskah, Masa Biasa |
| Freemium | Model bisnis dengan sebagian konten gratis dan sebagian berbayar |
| QRIS | Standar kode QR pembayaran nasional di Indonesia |
| Webhook | Pemberitahuan otomatis dari penyedia pembayaran ke server saat status pembayaran berubah |
| Idempoten | Sifat proses yang menghasilkan hasil sama meski dijalankan berulang kali |
| Presigned URL | Tautan bertanda tangan dan berbatas waktu untuk mengunggah atau mengunduh objek di penyimpanan |
| SSR dan SSG | Rendering di server saat diminta, dan halaman statis yang dibangun sebelumnya |
