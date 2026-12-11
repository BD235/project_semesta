/**
 * Satu Sumber Kebenaran untuk Pemetaan Status ke Tampilan UI — Partiatur (C2.e)
 *
 * Mengatur pemetaan status order, status partitur, permohonan jasa, dan masa liturgi
 * ke token daisyUI yang konsisten (tanpa warna Tailwind hard-coded).
 */

export interface StatusMeta {
  label: string;
  badgeClass: string;
  dotClass?: string;
  description?: string;
}

// 1. Status Pesanan (Orders)
export const ORDER_STATUS_MAP: Record<string, StatusMeta> = {
  pending: {
    label: 'Menunggu Pembayaran',
    badgeClass: 'badge-warning',
    dotClass: 'bg-warning',
    description: 'Menunggu pemindaian dan konfirmasi QRIS',
  },
  paid: {
    label: 'Lunas',
    badgeClass: 'badge-success',
    dotClass: 'bg-success',
    description: 'Pembayaran telah terverifikasi, hak unduh aktif',
  },
  expired: {
    label: 'Kedaluwarsa',
    badgeClass: 'badge-neutral',
    dotClass: 'bg-neutral',
    description: 'Batas waktu 15 menit telah habis',
  },
  failed: {
    label: 'Gagal',
    badgeClass: 'badge-error',
    dotClass: 'bg-error',
    description: 'Transaksi pembayaran gagal atau ditolak',
  },
  refunded: {
    label: 'Di-refund / Dicabut',
    badgeClass: 'badge-error',
    dotClass: 'bg-error',
    description: 'Pesanan dibatalkan dan hak unduh telah dicabut',
  },
};

// 2. Status Partitur (Scores)
export const SCORE_STATUS_MAP: Record<string, StatusMeta> = {
  draft: {
    label: 'Draf',
    badgeClass: 'badge-neutral',
    dotClass: 'bg-neutral',
    description: 'Belum terbit untuk publik',
  },
  published: {
    label: 'Terbit',
    badgeClass: 'badge-success',
    dotClass: 'bg-success',
    description: 'Tampil di katalog publik',
  },
  archived: {
    label: 'Diarsipkan',
    badgeClass: 'badge-warning',
    dotClass: 'bg-warning',
    description: 'Ditarik dari katalog publik',
  },
};

// 3. Status Permintaan Jasa Notasi (Transcription Requests)
export const SERVICE_STATUS_MAP: Record<string, StatusMeta> = {
  review: {
    label: 'Dalam Peninjauan',
    badgeClass: 'badge-warning',
    dotClass: 'bg-warning',
    description: 'Menunggu peninjauan dan penawaran admin',
  },
  submitted: {
    label: 'Permintaan Masuk',
    badgeClass: 'badge-info',
    dotClass: 'bg-info',
    description: 'Menunggu peninjauan dan penawaran admin',
  },
  quoted: {
    label: 'Penawaran Diberikan',
    badgeClass: 'badge-info',
    dotClass: 'bg-info',
    description: 'Menunggu persetujuan dan DP klien',
  },
  dp_paid: {
    label: 'DP Terkonfirmasi',
    badgeClass: 'badge-primary',
    dotClass: 'bg-primary',
    description: 'DP 50% telah diterima dan siap dikerjakan',
  },
  in_progress: {
    label: 'Sedang Dikerjakan',
    badgeClass: 'badge-primary',
    dotClass: 'bg-primary',
    description: 'Notasi sedang ditulis oleh tim musisi liturgi',
  },
  paid_full: {
    label: 'Lunas',
    badgeClass: 'badge-success',
    dotClass: 'bg-success',
    description: 'Pembayaran penuh telah dikonfirmasi',
  },
  completed: {
    label: 'Selesai & Diserahkan',
    badgeClass: 'badge-success',
    dotClass: 'bg-success',
    description: 'Partitur final telah dikirim ke klien',
  },
  cancelled: {
    label: 'Dibatalkan',
    badgeClass: 'badge-neutral',
    dotClass: 'bg-neutral',
    description: 'Permintaan dibatalkan',
  },
};

// 4. Masa Liturgi (Liturgical Seasons)
export interface SeasonMeta {
  code: string;
  name: string;
  borderClass: string;
  badgeClass: string;
  colorHex: string;
  description: string;
}

export const LITURGICAL_SEASON_MAP: Record<string, SeasonMeta> = {
  adven: {
    code: 'adven',
    name: 'Adven',
    borderClass: 'border-[var(--liturgical-advent)]',
    badgeClass: 'bg-[#5B3A7A]/15 text-[#5B3A7A] dark:bg-[#8E65B5]/20 dark:text-[#C5A7E2] border-[#5B3A7A]/30',
    colorHex: '#5B3A7A',
    description: 'Masa penantian kedatangan Kristus',
  },
  natal: {
    code: 'natal',
    name: 'Natal',
    borderClass: 'border-[var(--liturgical-christmas)]',
    badgeClass: 'bg-[#B8893B]/15 text-[#8F6522] dark:bg-[#D4A759]/20 dark:text-[#EED39E] border-[#B8893B]/30',
    colorHex: '#B8893B',
    description: 'Masa kelahiran Tuhan Yesus',
  },
  prapaskah: {
    code: 'prapaskah',
    name: 'Prapaskah',
    borderClass: 'border-[var(--liturgical-lent)]',
    badgeClass: 'bg-[#5B3A7A]/15 text-[#5B3A7A] dark:bg-[#8E65B5]/20 dark:text-[#C5A7E2] border-[#5B3A7A]/30',
    colorHex: '#5B3A7A',
    description: 'Masa tobat dan persiapan Paskah',
  },
  pekan_suci: {
    code: 'pekan_suci',
    name: 'Pekan Suci',
    borderClass: 'border-[var(--liturgical-holy-week)]',
    badgeClass: 'bg-[#A12B2B]/15 text-[#A12B2B] dark:bg-[#C94949]/20 dark:text-[#F39A9A] border-[#A12B2B]/30',
    colorHex: '#A12B2B',
    description: 'Masa sengsara dan wafat Tuhan',
  },
  paskah: {
    code: 'paskah',
    name: 'Paskah',
    borderClass: 'border-[var(--liturgical-easter)]',
    badgeClass: 'bg-[#B8893B]/15 text-[#8F6522] dark:bg-[#D4A759]/20 dark:text-[#EED39E] border-[#B8893B]/30',
    colorHex: '#B8893B',
    description: 'Masa kebangkitan mulia Tuhan',
  },
  biasa: {
    code: 'biasa',
    name: 'Masa Biasa',
    borderClass: 'border-[var(--liturgical-ordinary)]',
    badgeClass: 'bg-[#3E6B48]/15 text-[#2C5234] dark:bg-[#528F60]/20 dark:text-[#A7DBB2] border-[#3E6B48]/30',
    colorHex: '#3E6B48',
    description: 'Masa hidup harian dalam bimbingan Roh Kudus',
  },
};

export function getOrderStatusMeta(status: string): StatusMeta {
  return ORDER_STATUS_MAP[status.toLowerCase()] || {
    label: status,
    badgeClass: 'badge-neutral',
    dotClass: 'bg-neutral',
  };
}

export function getScoreStatusMeta(status: string): StatusMeta {
  return SCORE_STATUS_MAP[status.toLowerCase()] || {
    label: status,
    badgeClass: 'badge-neutral',
    dotClass: 'bg-neutral',
  };
}

export function getServiceStatusMeta(status: string): StatusMeta {
  return SERVICE_STATUS_MAP[status.toLowerCase()] || {
    label: status,
    badgeClass: 'badge-neutral',
    dotClass: 'bg-neutral',
  };
}

export function getLiturgicalSeasonMeta(season: string): SeasonMeta {
  return LITURGICAL_SEASON_MAP[season.toLowerCase()] || {
    code: season,
    name: season.replace('_', ' '),
    borderClass: 'border-base-300',
    badgeClass: 'badge-neutral',
    colorHex: '#888888',
    description: 'Liturgi Katolik',
  };
}
