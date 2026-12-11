import { describe, it, expect } from 'vitest';
import {
  normalizeIndonesianWhatsapp,
  validateAttachmentFile,
  MAX_AUDIO_SIZE,
  MAX_DOCUMENT_SIZE,
  SERVICE_LABELS,
  SERVICE_PRICING,
  SERVICE_STATUS_LABELS,
} from '../src/modules/services/jasa.service';
import { generateRequestCode } from '../src/modules/auth/crypto';

describe('LiturgiNotes Jasa Notasi Musik Tests (EP-06, US-06.2, US-06.3)', () => {
  describe('Validasi Format Nomor WhatsApp Indonesia (US-06.2)', () => {
    it('normalizes 08xx phone numbers to 628xx format', () => {
      const res = normalizeIndonesianWhatsapp('081234567890');
      expect(res.valid).toBe(true);
      expect(res.normalized).toBe('6281234567890');
    });

    it('normalizes +628xx phone numbers with dashes and spaces', () => {
      const res = normalizeIndonesianWhatsapp('+62 812-3456-7890');
      expect(res.valid).toBe(true);
      expect(res.normalized).toBe('6281234567890');
    });

    it('accepts already normalized 628xx numbers', () => {
      const res = normalizeIndonesianWhatsapp('6285712345678');
      expect(res.valid).toBe(true);
      expect(res.normalized).toBe('6285712345678');
    });

    it('rejects non-Indonesian or landline numbers', () => {
      // Nomor telepon rumah Jakarta (021)
      const res1 = normalizeIndonesianWhatsapp('0217654321');
      expect(res1.valid).toBe(false);

      // Nomor luar negeri AS (+1)
      const res2 = normalizeIndonesianWhatsapp('+15551234567');
      expect(res2.valid).toBe(false);

      // String kosong
      const res3 = normalizeIndonesianWhatsapp('');
      expect(res3.valid).toBe(false);

      // Terlalu pendek
      const res4 = normalizeIndonesianWhatsapp('08123');
      expect(res4.valid).toBe(false);
    });
  });

  describe('Validasi Berkas Lampiran Referensi (US-06.3)', () => {
    it('accepts valid audio files within 50 MB limit', () => {
      const resMp3 = validateAttachmentFile('rekaman_koor.mp3', 25 * 1024 * 1024);
      expect(resMp3.valid).toBe(true);
      expect(resMp3.category).toBe('audio');

      const resWav = validateAttachmentFile('suara_organ.wav', 48 * 1024 * 1024);
      expect(resWav.valid).toBe(true);
      expect(resWav.category).toBe('audio');
    });

    it('rejects audio files exceeding 50 MB limit', () => {
      const res = validateAttachmentFile('rekaman_besar.mp3', MAX_AUDIO_SIZE + 1024);
      expect(res.valid).toBe(false);
      expect(res.error).toContain('melebihi batas maksimal 50 MB');
    });

    it('accepts valid document & image files within 15 MB limit', () => {
      const resPdf = validateAttachmentFile('partitur_lama.pdf', 5 * 1024 * 1024);
      expect(resPdf.valid).toBe(true);
      expect(resPdf.category).toBe('document');

      const resJpg = validateAttachmentFile('foto_manuskrip.jpg', 8 * 1024 * 1024);
      expect(resJpg.valid).toBe(true);
      expect(resJpg.category).toBe('document');
    });

    it('rejects document files exceeding 15 MB limit', () => {
      const res = validateAttachmentFile('buku_padat.pdf', MAX_DOCUMENT_SIZE + 1024);
      expect(res.valid).toBe(false);
      expect(res.error).toContain('melebihi batas maksimal 15 MB');
    });

    it('rejects unsupported extensions', () => {
      const resExe = validateAttachmentFile('virus.exe', 1024);
      expect(resExe.valid).toBe(false);

      const resZip = validateAttachmentFile('arsip.zip', 1024);
      expect(resZip.valid).toBe(false);
    });
  });

  describe('Metadata Jasa & Kode Permohonan Unik', () => {
    it('generates request code conforming to SRV-YYMMDD-XXXX format', () => {
      const code1 = generateRequestCode();
      const code2 = generateRequestCode();
      expect(code1).toMatch(/^SRV-\d{6}-[0-9A-F]{4}$/);
      expect(code2).toMatch(/^SRV-\d{6}-[0-9A-F]{4}$/);
      expect(code1).not.toBe(code2);
    });

    it('has complete service definitions, pricing, and status labels', () => {
      expect(SERVICE_LABELS.transkripsi).toBeDefined();
      expect(SERVICE_LABELS.aransemen_satb).toBeDefined();
      expect(SERVICE_LABELS.iringan_organ).toBeDefined();

      expect(SERVICE_PRICING.transkripsi.priceRange).toContain('Rp 25.000');
      expect(SERVICE_PRICING.aransemen_satb.priceRange).toContain('Rp 150.000');
      expect(SERVICE_PRICING.iringan_organ.priceRange).toContain('Rp 100.000');

      expect(SERVICE_STATUS_LABELS.review.label).toBe('Dalam Peninjauan');
      expect(SERVICE_STATUS_LABELS.quoted.label).toBe('Penawaran Diberikan');
      expect(SERVICE_STATUS_LABELS.in_progress.label).toBe('Sedang Dikerjakan');
      expect(SERVICE_STATUS_LABELS.completed.label).toBe('Selesai & Diserahkan');
    });
  });
});
