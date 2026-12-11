import { describe, expect, it } from 'vitest';
import { formatPrice, formatPriceWithUnit } from '../src/lib/format';

describe('format harga', () => {
  it('memformat rupiah tanpa desimal', () => {
    expect(formatPrice(98000)).toBe('Rp 98.000');
    expect(formatPrice(1650000)).toBe('Rp 1.650.000');
    expect(formatPrice(0)).toBe('Rp 0');
  });

  it('menambahkan satuan setelah harga', () => {
    expect(formatPriceWithUnit(98000, '250 g')).toBe('Rp 98.000 / 250 g');
    expect(formatPriceWithUnit(6200000, '20 kg')).toBe('Rp 6.200.000 / 20 kg');
  });
});
