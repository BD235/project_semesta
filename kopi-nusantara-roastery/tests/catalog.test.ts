import { describe, expect, it } from 'vitest';
import {
  catalogFilters,
  filterProducts,
  getProductById,
  isProductId,
  productIds,
  products,
  type CatalogFilter,
} from '../src/lib/catalog';

const filterExpectations: ReadonlyArray<readonly [CatalogFilter, readonly string[]]> = [
  ['best-seller', ['gayo-aceh', 'bisnis-20kg']],
  ['single-origin', ['gayo-aceh', 'toraja-sapan', 'kintamani-honey', 'flores-bajawa']],
  ['paket-bisnis', ['cafe-starter', 'bisnis-20kg']],
];

describe('catalog', () => {
  it('menyediakan empat filter dengan id unik', () => {
    const ids = catalogFilters.map((filter) => filter.id);

    expect(ids).toEqual(['semua', 'best-seller', 'single-origin', 'paket-bisnis']);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('memakai semua productIds pada data produk', () => {
    const ids = products.map((product) => product.id);

    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual([...productIds].sort());
  });

  it('mengembalikan salinan baru untuk filter semua', () => {
    const result = filterProducts(products, 'semua');

    expect(result).toEqual(products);
    expect(result).not.toBe(products);
  });

  it('memfilter produk sesuai kategori', () => {
    for (const [filter, expectedIds] of filterExpectations) {
      const result = filterProducts(products, filter);
      expect(result.map((product) => product.id)).toEqual(expectedIds);
    }
  });

  it('tidak memutasi daftar asli saat memfilter', () => {
    const before = products.map((product) => product.id);

    filterProducts(products, 'paket-bisnis');

    expect(products.map((product) => product.id)).toEqual(before);
  });

  it('mengembalikan produk berdasarkan id dan undefined untuk id asing', () => {
    expect(getProductById('gayo-aceh')?.name).toBe('Gayo Aceh Wine Process');
    expect(getProductById('tidak-ada')).toBeUndefined();
    expect(getProductById('')).toBeUndefined();
  });

  it('memvalidasi product id dengan benar', () => {
    expect(isProductId('gayo-aceh')).toBe(true);
    expect(isProductId('tidak-ada')).toBe(false);
  });

  it('menjaga semua harga tetap positif dan unik', () => {
    const prices = products.map((product) => product.price);

    expect(prices.every((price) => price > 0)).toBe(true);
    expect(new Set(prices).size).toBe(prices.length);
  });
});
