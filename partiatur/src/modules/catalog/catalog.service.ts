import { and, eq, inArray, like, or, sql } from 'drizzle-orm';
import { getDb } from '../shared/db/client';
import { scores, type Score } from '../shared/db/schema';
import { normalizeSearchText } from '../auth/crypto';

export interface CatalogFilterParams {
  season?: string | null;
  category?: string | null;
  format?: string | null;
  priceStatus?: 'all' | 'free' | 'paid' | null;
  keySignature?: string | null;
  search?: string | null;
  page?: number;
  pageSize?: number;
}

export interface CatalogResult {
  items: Score[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export const LITURGICAL_SEASONS = [
  { id: 'adven', label: 'Adven' },
  { id: 'natal', label: 'Natal' },
  { id: 'prapaskah', label: 'Prapaskah' },
  { id: 'pekan_suci', label: 'Pekan Suci' },
  { id: 'paskah', label: 'Paskah' },
  { id: 'biasa', label: 'Masa Biasa' },
] as const;

export const SONG_CATEGORIES = [
  { id: 'pembuka', label: 'Lagu Pembuka' },
  { id: 'mazmur', label: 'Mazmur Tanggapan' },
  { id: 'bait_pengantar', label: 'Bait Pengantar Injil' },
  { id: 'persembahan', label: 'Lagu Persembahan' },
  { id: 'kudus', label: 'Kudus (Sanctus)' },
  { id: 'bapa_kami', label: 'Bapa Kami' },
  { id: 'anak_domba', label: 'Anak Domba Allah' },
  { id: 'komuni', label: 'Lagu Komuni' },
  { id: 'penutup', label: 'Lagu Penutup' },
  { id: 'madah', label: 'Madah & Himne' },
] as const;

export const NOTATION_FORMATS = [
  { id: 'satb', label: 'Paduan Suara SATB' },
  { id: 'not_angka', label: 'Not Angka' },
  { id: 'not_balok', label: 'Not Balok' },
  { id: 'unisono', label: 'Melodi Pokok / Unisono' },
] as const;

/**
 * Mengambil partitur publik terkurasi dengan filter multi-faset dan pencarian teks terindeks (EP-01)
 */
export async function getCatalogScores(
  d1: D1Database,
  params: CatalogFilterParams
): Promise<CatalogResult> {
  const db = getDb(d1);
  const page = Math.max(1, params.page || 1);
  const pageSize = Math.max(1, Math.min(48, params.pageSize || 24)); // Default 24 sesuai PRD US-01.1
  const offset = (page - 1) * pageSize;

  const conditions = [eq(scores.status, 'published')];

  if (params.season && params.season !== 'semua') {
    conditions.push(eq(scores.liturgicalSeason, params.season.toLowerCase()));
  }

  if (params.category && params.category !== 'semua') {
    const cat = params.category.toLowerCase();
    if (cat === 'ordinarium') {
      conditions.push(inArray(scores.songCategory, ['kudus', 'bapa_kami', 'anak_domba']));
    } else {
      conditions.push(eq(scores.songCategory, cat));
    }
  }

  if (params.format && params.format !== 'semua') {
    conditions.push(eq(scores.notationFormat, params.format.toLowerCase()));
  }

  if (params.priceStatus === 'free') {
    conditions.push(eq(scores.isFree, true));
  } else if (params.priceStatus === 'paid') {
    conditions.push(eq(scores.isFree, false));
  }

  if (params.keySignature && params.keySignature !== 'semua') {
    conditions.push(eq(scores.keySignature, params.keySignature));
  }

  if (params.search && params.search.trim().length >= 2) {
    const term = `%${normalizeSearchText(params.search)}%`;
    conditions.push(
      or(
        like(scores.titleNormalized, term),
        like(scores.composerNormalized, term)
      )!
    );
  }

  const whereClause = and(...conditions);

  // Kueri jumlah total
  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(scores)
    .where(whereClause);
  const total = Number(countResult[0]?.count || 0);

  // Kueri data halaman ini
  const items = await db
    .select()
    .from(scores)
    .where(whereClause)
    .orderBy(scores.title)
    .limit(pageSize)
    .offset(offset);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize) || 1,
  };
}

export async function getScoreBySlug(
  d1: D1Database,
  slug: string
): Promise<Score | null> {
  const db = getDb(d1);
  const result = await db
    .select()
    .from(scores)
    .where(and(eq(scores.slug, slug), eq(scores.status, 'published')))
    .limit(1);

  return result[0] || null;
}

/**
 * Mengambil partitur terkait berdasarkan masa liturgi (EP-02 / Rekomendasi)
 */
export async function getRelatedScores(
  d1: D1Database,
  currentSlug: string,
  liturgicalSeason: string,
  limitCount = 3
): Promise<Score[]> {
  const db = getDb(d1);
  return db
    .select()
    .from(scores)
    .where(
      and(
        eq(scores.status, 'published'),
        eq(scores.liturgicalSeason, liturgicalSeason),
        sql`${scores.slug} != ${currentSlug}`
      )
    )
    .limit(limitCount);
}
