import { describe, expect, it } from 'vitest';
import {
  createEmptyOrderValues,
  getFirstInvalidField,
  validateField,
  validateOrder,
  type OrderFormValues,
} from '../src/lib/validation';

function validValues(): OrderFormValues {
  return {
    name: 'Budi Santoso',
    whatsapp: '081234567890',
    productId: 'gayo-aceh',
    quantity: '4',
    notes: 'Digiling kasar',
  };
}

describe('validasi form pesanan', () => {
  it('membuat nilai awal yang baru setiap dipanggil', () => {
    const first = createEmptyOrderValues();
    const second = createEmptyOrderValues();

    expect(first).toEqual(second);
    expect(first).not.toBe(second);
    expect(first.productId).toBe('');
  });

  it('menolak nama kosong atau terlalu pendek', () => {
    expect(validateField('name', { ...validValues(), name: ' ' })).toBe(
      'Nama minimal 2 karakter.',
    );
    expect(validateField('name', { ...validValues(), name: 'A' })).toBe(
      'Nama minimal 2 karakter.',
    );
  });

  it('menerima nama yang valid dan menolak nama terlalu panjang', () => {
    expect(validateField('name', validValues())).toBeNull();
    expect(validateField('name', { ...validValues(), name: 'A'.repeat(81) })).toBe(
      'Nama maksimal 80 karakter.',
    );
  });

  it('memvalidasi nomor WhatsApp', () => {
    expect(validateField('whatsapp', { ...validValues(), whatsapp: '' })).toBe(
      'Nomor WhatsApp wajib diisi.',
    );
    expect(validateField('whatsapp', { ...validValues(), whatsapp: '0812' })).toBe(
      'Masukkan nomor WhatsApp Indonesia yang valid.',
    );
    expect(validateField('whatsapp', validValues())).toBeNull();
  });

  it('mewajibkan produk yang ada di katalog', () => {
    expect(validateField('productId', { ...validValues(), productId: '' })).toBe(
      'Pilih produk atau paket terlebih dahulu.',
    );
    expect(
      validateField('productId', { ...validValues(), productId: 'tidak-ada' }),
    ).toBe('Produk yang dipilih tidak tersedia.');
    expect(validateField('productId', validValues())).toBeNull();
  });

  it('memvalidasi jumlah termasuk angka nol dan negatif', () => {
    expect(validateField('quantity', { ...validValues(), quantity: ' ' })).toBe(
      'Jumlah atau kebutuhan wajib diisi.',
    );
    expect(validateField('quantity', { ...validValues(), quantity: '0' })).toBe(
      'Jumlah harus lebih dari 0.',
    );
    expect(validateField('quantity', { ...validValues(), quantity: '-2' })).toBe(
      'Jumlah harus lebih dari 0.',
    );
    expect(validateField('quantity', { ...validValues(), quantity: '5 kg' })).toBeNull();
  });

  it('membatasi catatan maksimal 500 karakter', () => {
    expect(validateField('notes', { ...validValues(), notes: 'a'.repeat(500) })).toBeNull();
    expect(validateField('notes', { ...validValues(), notes: 'a'.repeat(501) })).toBe(
      'Catatan maksimal 500 karakter.',
    );
  });

  it('merangkum semua error dan menandai form tidak valid', () => {
    const result = validateOrder({
      name: '',
      whatsapp: '',
      productId: '',
      quantity: '',
      notes: 'a'.repeat(501),
    });

    expect(result.isValid).toBe(false);
    expect(Object.keys(result.errors).sort()).toEqual([
      'name',
      'notes',
      'productId',
      'quantity',
      'whatsapp',
    ]);
    expect(getFirstInvalidField(result.errors)).toBe('name');
  });

  it('mengembalikan hasil valid untuk data yang lengkap', () => {
    const values = validValues();
    const result = validateOrder(values);

    expect(result.isValid).toBe(true);
    expect(result.errors).toEqual({});
    expect(values).toEqual(validValues());
  });
});
