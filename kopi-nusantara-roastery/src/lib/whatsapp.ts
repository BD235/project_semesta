import { site } from './site';

const ALLOWED_CHARACTERS = /^[+\d\s().-]+$/;
const DESTINATION_PATTERN = /^628\d{7,12}$/;

export interface OrderMessageInput {
  readonly name: string;
  readonly whatsapp: string;
  readonly productName: string;
  readonly productUnit: string;
  readonly quantity: string;
  readonly notes: string;
}

export function normalizeWhatsAppNumber(value: string): string {
  const trimmed = value.trim();

  if (trimmed.length === 0 || !ALLOWED_CHARACTERS.test(trimmed)) {
    return '';
  }

  const digits = trimmed.replace(/\D/g, '');

  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }

  if (digits.startsWith('62')) {
    return digits;
  }

  if (digits.startsWith('8')) {
    return `62${digits}`;
  }

  return digits;
}

export function isValidWhatsAppNumber(value: string): boolean {
  return DESTINATION_PATTERN.test(normalizeWhatsAppNumber(value));
}

export function buildOrderMessage(input: OrderMessageInput): string {
  const normalized = normalizeWhatsAppNumber(input.whatsapp);
  const lines = [
    `Halo ${site.name}, saya ingin memesan:`,
    '',
    `• Produk: ${input.productName} (${input.productUnit})`,
    `• Jumlah: ${input.quantity.trim()}`,
    `• Nama: ${input.name.trim()}`,
    `• WhatsApp: ${normalized}`,
  ];

  if (input.notes.trim().length > 0) {
    lines.push(`• Catatan: ${input.notes.trim()}`);
  }

  lines.push('', 'Mohon konfirmasi ketersediaan dan total pembayaran. Terima kasih.');
  return lines.join('\n');
}

export function buildWhatsAppUrl(number: string, message: string): string {
  const normalized = normalizeWhatsAppNumber(number);

  if (!DESTINATION_PATTERN.test(normalized)) {
    throw new Error('Nomor WhatsApp tujuan tidak valid.');
  }

  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function buildInquiryUrl(): string {
  const message = `Halo ${site.name}, saya ingin konsultasi tentang biji kopi untuk kebutuhan saya.`;
  return buildWhatsAppUrl(site.whatsapp, message);
}
