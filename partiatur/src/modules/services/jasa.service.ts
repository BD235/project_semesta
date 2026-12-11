/**
 * Utilitas dan Validasi Domain Jasa Tulis Notasi Musik Liturgi (EP-06)
 */

export type ServiceType = 'transkripsi' | 'aransemen_satb' | 'iringan_organ';

export const SERVICE_LABELS: Record<ServiceType, string> = {
  transkripsi: 'Transkripsi Notasi (Balok ↔ Angka)',
  aransemen_satb: 'Aransemen Paduan Suara (SATB)',
  iringan_organ: 'Iringan Organ / Piano Liturgis',
};

export const SERVICE_PRICING: Record<ServiceType, { priceRange: string; estimateDays: string }> = {
  transkripsi: {
    priceRange: 'Rp 25.000 – Rp 50.000 / halaman',
    estimateDays: '1 – 3 hari kerja',
  },
  aransemen_satb: {
    priceRange: 'Rp 150.000 – Rp 350.000 / lagu',
    estimateDays: '3 – 7 hari kerja',
  },
  iringan_organ: {
    priceRange: 'Rp 100.000 – Rp 250.000 / lagu',
    estimateDays: '2 – 5 hari kerja',
  },
};

export type ServiceStatus =
  | 'review'
  | 'quoted'
  | 'dp_paid'
  | 'in_progress'
  | 'paid_full'
  | 'completed'
  | 'cancelled';

export const SERVICE_STATUS_LABELS: Record<ServiceStatus, { label: string; badgeClass: string }> = {
  review: {
    label: 'Dalam Peninjauan',
    badgeClass: 'badge-warning',
  },
  quoted: {
    label: 'Penawaran Diberikan',
    badgeClass: 'badge-info',
  },
  dp_paid: {
    label: 'DP Terkonfirmasi',
    badgeClass: 'badge-primary',
  },
  in_progress: {
    label: 'Sedang Dikerjakan',
    badgeClass: 'badge-primary',
  },
  paid_full: {
    label: 'Lunas',
    badgeClass: 'badge-success',
  },
  completed: {
    label: 'Selesai & Diserahkan',
    badgeClass: 'badge-success',
  },
  cancelled: {
    label: 'Dibatalkan',
    badgeClass: 'badge-neutral',
  },
};

// Batasan lampiran berkas referensi (US-06.3)
export const MAX_ATTACHMENTS = 5;
export const MAX_AUDIO_SIZE = 50 * 1024 * 1024; // 50 MB
export const MAX_DOCUMENT_SIZE = 15 * 1024 * 1024; // 15 MB

export const ALLOWED_AUDIO_EXTENSIONS = ['.mp3', '.m4a', '.wav'];
export const ALLOWED_DOC_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.pdf'];

/**
 * Validasi dan normalisasi format nomor WhatsApp Indonesia (US-06.2)
 * Contoh masukan valid: 08123456789, +62812-3456-7890, 628123456789
 * Keluaran ternormalisasi: 628123456789
 */
export function normalizeIndonesianWhatsapp(raw: string): {
  valid: boolean;
  normalized?: string;
  error?: string;
} {
  if (!raw || !raw.trim()) {
    return { valid: false, error: 'Nomor WhatsApp wajib diisi.' };
  }

  // Bersihkan spasi, tanda strip, kurung, dan titik
  let cleaned = raw.trim().replace(/[\s\-\(\)\.]/g, '');

  // Hilangkan awalan + jika ada
  if (cleaned.startsWith('+')) {
    cleaned = cleaned.slice(1);
  }

  // Ubah awalan 08 menjadi 628
  if (cleaned.startsWith('08')) {
    cleaned = '62' + cleaned.slice(1);
  }

  // Harus diawali dengan 628
  if (!cleaned.startsWith('628')) {
    return {
      valid: false,
      error: 'Nomor WhatsApp harus berawalan 08 atau +628 (format seluler Indonesia).',
    };
  }

  // Validasi panjang nomor: biasanya 628 + 8 s.d. 12 digit (total 11 s.d. 15 digit angka)
  if (!/^\d{10,15}$/.test(cleaned)) {
    return {
      valid: false,
      error: 'Panjang nomor WhatsApp tidak valid (antara 10 hingga 15 digit).',
    };
  }

  return {
    valid: true,
    normalized: cleaned,
  };
}

/**
 * Validasi berkas lampiran referensi (US-06.3)
 */
export function validateAttachmentFile(fileName: string, fileSize: number): {
  valid: boolean;
  error?: string;
  category?: 'audio' | 'document';
} {
  const ext = ('.' + (fileName.split('.').pop() || '')).toLowerCase();

  const isAudio = ALLOWED_AUDIO_EXTENSIONS.includes(ext);
  const isDoc = ALLOWED_DOC_EXTENSIONS.includes(ext);

  if (!isAudio && !isDoc) {
    return {
      valid: false,
      error: `Format berkas ${ext} tidak didukung. Harap unggah audio (${ALLOWED_AUDIO_EXTENSIONS.join(', ')}) atau dokumen/gambar (${ALLOWED_DOC_EXTENSIONS.join(', ')}).`,
    };
  }

  if (isAudio && fileSize > MAX_AUDIO_SIZE) {
    return {
      valid: false,
      error: `Ukuran berkas audio ${fileName} melebihi batas maksimal 50 MB.`,
    };
  }

  if (isDoc && fileSize > MAX_DOCUMENT_SIZE) {
    return {
      valid: false,
      error: `Ukuran berkas dokumen/gambar ${fileName} melebihi batas maksimal 15 MB.`,
    };
  }

  return {
    valid: true,
    category: isAudio ? 'audio' : 'document',
  };
}
