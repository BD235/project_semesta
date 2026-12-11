import { describe, expect, it } from 'vitest';
import {
  buildInquiryUrl,
  buildOrderMessage,
  buildWhatsAppUrl,
  isValidWhatsAppNumber,
  normalizeWhatsAppNumber,
} from '../src/lib/whatsapp';

describe('nomor WhatsApp', () => {
  it('menormalisasi berbagai format Indonesia', () => {
    expect(normalizeWhatsAppNumber('0812-3456-7890')).toBe('6281234567890');
    expect(normalizeWhatsAppNumber('+62 812 3456 7890')).toBe('6281234567890');
    expect(normalizeWhatsAppNumber('62 (812) 3456-7890')).toBe('6281234567890');
    expect(normalizeWhatsAppNumber('81234567890')).toBe('6281234567890');
  });

  it('menolak input kosong atau mengandung huruf', () => {
    expect(normalizeWhatsAppNumber('')).toBe('');
    expect(normalizeWhatsAppNumber('halo 0812')).toBe('');
    expect(isValidWhatsAppNumber('bukan nomor')).toBe(false);
  });

  it('memvalidasi panjang dan awalan nomor', () => {
    expect(isValidWhatsAppNumber('081234567890')).toBe(true);
    expect(isValidWhatsAppNumber('021-555-1234')).toBe(false);
    expect(isValidWhatsAppNumber('081234')).toBe(false);
  });
});

describe('pesan pesanan', () => {
  it('menyusun pesan lengkap dengan data pelanggan dan catatan', () => {
    const message = buildOrderMessage({
      name: ' Budi Santoso ',
      whatsapp: '0812-3456-7890',
      productName: 'Gayo Aceh Wine Process',
      productUnit: '250 g',
      quantity: ' 4 ',
      notes: ' Digiling kasar untuk V60 ',
    });

    expect(message).toContain('Halo Kopi Nusantara Roastery');
    expect(message).toContain('• Produk: Gayo Aceh Wine Process (250 g)');
    expect(message).toContain('• Jumlah: 4');
    expect(message).toContain('• Nama: Budi Santoso');
    expect(message).toContain('• WhatsApp: 6281234567890');
    expect(message).toContain('• Catatan: Digiling kasar untuk V60');
    expect(message).toContain('Mohon konfirmasi ketersediaan');
  });

  it('tidak menambahkan baris catatan jika catatan kosong', () => {
    const message = buildOrderMessage({
      name: 'Budi',
      whatsapp: '081234567890',
      productName: 'Toraja Sapan Natural',
      productUnit: '250 g',
      quantity: '1',
      notes: '   ',
    });

    expect(message).not.toContain('• Catatan:');
  });
});

describe('URL WhatsApp', () => {
  it('membuat URL wa.me yang ter-encode dan mempertahankan baris baru', () => {
    const message = 'Halo dunia\nBaris dua';
    const url = buildWhatsAppUrl('+62 812-3456-7890', message);
    const encoded = url.split('?text=')[1];

    expect(url.startsWith('https://wa.me/6281234567890?text=')).toBe(true);
    expect(url).toContain('%0A');
    expect(encoded).toBeDefined();
    expect(decodeURIComponent(encoded ?? '')).toBe(message);
  });

  it('menolak nomor tujuan yang tidak valid', () => {
    expect(() => buildWhatsAppUrl('12345', 'Halo')).toThrow(
      'Nomor WhatsApp tujuan tidak valid.',
    );
  });

  it('membuat tautan konsultasi dengan brand yang benar', () => {
    const url = buildInquiryUrl();

    expect(url).toContain('https://wa.me/6281234567890?text=');
    expect(decodeURIComponent(url)).toContain('Kopi Nusantara Roastery');
    expect(decodeURIComponent(url)).toContain('konsultasi');
  });
});
