/**
 * Modul Formatter Terpusat Berbasis Intl (id-ID) — Partiatur (C2.h)
 *
 * Mengoptimalkan alokasi memori dengan membuat instance formatter sekali saja (singleton).
 */

// Singleton NumberFormat untuk Rupiah
const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Format angka nominal ke format Rupiah standar Indonesia: "Rp 15.000"
 * Sesuai DESIGN.md Bagian 10.
 */
export function formatRupiah(amount: number, freeText: string = 'Gratis'): string {
  if (amount <= 0 && freeText) {
    return freeText;
  }
  // Standard id-ID format: "Rp 15.000"
  return rupiahFormatter.format(amount).replace(/\u00A0/g, ' ');
}

// Singleton DateTimeFormat untuk Tanggal Standar (e.g., "12 Oktober 2026")
const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

// Singleton DateTimeFormat untuk Tanggal Pendek (e.g., "12 Okt 2026")
const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

// Singleton DateTimeFormat untuk Tanggal + Waktu (e.g., "12 Okt 2026, 14.30 WIB")
const dateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * Format tanggal ke teks ramah pembaca Indonesia
 */
export function formatDate(dateInput: string | number | Date, shortMonth: boolean = false): string {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return '-';
  return shortMonth ? shortDateFormatter.format(d) : dateFormatter.format(d);
}

/**
 * Format tanggal dan waktu
 */
export function formatDateTime(dateInput: string | number | Date): string {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return '-';
  return dateTimeFormatter.format(d);
}

/**
 * Sanitasi karakter khusus HTML untuk mencegah injeksi HTML/XSS pada template email & UI
 */
export function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Daftar berkas pratinjau dummy bawaan (seed) yang tidak memiliki gambar asli
 * sehingga harus dirender sebagai ikon musik ringan.
 */
const DUMMY_PREVIEW_BASENAMES = new Set([
  'attende-domine-cover',
  'attende-domine-locked',
  'ecce-lignum-cover',
  'ecce-lignum-locked',
  'misa-lauda-sion-kyrie-cover',
  'misa-lauda-sion-kyrie-locked',
  'o-come-messiah-cover',
  'o-come-messiah-locked',
  'o-holy-night-cover',
  'o-holy-night-locked',
  'regina-caeli-cover',
  'regina-caeli-locked',
  'rorate-caeli-cover',
  'rorate-caeli-locked',
  'sanctus-cover',
  'sanctus-locked',
  'stabat-mater-cover',
  'stabat-mater-locked',
  'surrexit-christus-cover',
  'surrexit-christus-locked',
]);

/**
 * Menormalkan path gambar sampul/pratinjau partitur.
 * Mengembalikan `null` jika partitur tidak memiliki gambar asli (kosong, default, atau dummy seed),
 * sehingga komponen langsung menampilkan Ikon Musik (`<Music />`) yang ringan dan simpel.
 */
export function resolveScoreImageUrl(rawPath?: string | null): string | null {
  if (!rawPath || typeof rawPath !== 'string') return null;
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed.includes('default-cover') || trimmed.includes('default-locked')) {
    return null;
  }

  const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const match = normalized.match(/^\/preview\/([a-z0-9-]+)\.(webp|svg)$/i);
  if (match && DUMMY_PREVIEW_BASENAMES.has(match[1].toLowerCase())) {
    return null;
  }

  return normalized;
}
