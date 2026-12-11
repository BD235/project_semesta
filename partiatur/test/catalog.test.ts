import { describe, it, expect } from 'vitest';
import {
  LITURGICAL_SEASONS,
  SONG_CATEGORIES,
  NOTATION_FORMATS,
} from '../src/modules/catalog/catalog.service';
import { normalizeSearchText } from '../src/modules/auth/crypto';

describe('Catalog Metadata & Search Normalization (EP-01, US-01.1..US-01.3)', () => {
  it('defines the 6 official Catholic liturgical seasons', () => {
    const seasonIds = LITURGICAL_SEASONS.map((s) => s.id);
    expect(seasonIds).toEqual(['adven', 'natal', 'prapaskah', 'pekan_suci', 'paskah', 'biasa']);
    expect(LITURGICAL_SEASONS).toHaveLength(6);
  });

  it('defines core liturgical song categories according to Roman Rite', () => {
    const categoryIds = SONG_CATEGORIES.map((c) => c.id);
    expect(categoryIds).toContain('pembuka');
    expect(categoryIds).toContain('mazmur');
    expect(categoryIds).toContain('persembahan');
    expect(categoryIds).toContain('komuni');
    expect(categoryIds).toContain('penutup');
  });

  it('defines valid notation formats (SATB, Not Angka, Not Balok, Unisono)', () => {
    const formatIds = NOTATION_FORMATS.map((f) => f.id);
    expect(formatIds).toContain('satb');
    expect(formatIds).toContain('not_angka');
    expect(formatIds).toContain('not_balok');
    expect(formatIds).toContain('unisono');
  });

  it('normalizes search queries with diacritics, symbols, and uppercase', () => {
    const testCases = [
      { input: 'Sanctus, Sanctus! (Misa Lauda Sion)', expected: 'sanctus sanctus misa lauda sion' },
      { input: 'Découvrez Noël / O Holy Night', expected: 'decouvrez noel o holy night' },
      { input: '   J.G. Pitoni - 1680   ', expected: 'j g pitoni 1680' },
      { input: 'Ecce Lignum Crúcis', expected: 'ecce lignum crucis' },
    ];

    for (const { input, expected } of testCases) {
      expect(normalizeSearchText(input)).toBe(expected);
    }
  });
});
