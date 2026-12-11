import type { APIRoute } from 'astro';
import { getDb } from '../../../modules/shared/db/client';
import { scores, adminAuditLogs } from '../../../modules/shared/db/schema';
import { eq } from 'drizzle-orm';
import { verifyAdminAuth } from '../../../modules/auth/access';
import { normalizeSearchText } from '../../../modules/auth/crypto';
import { env } from 'cloudflare:workers';

export const prerender = false;

const VALID_STATUSES = ['draft', 'published', 'archived'] as const;

interface ScorePayload {
  id?: number;
  slug: string;
  title: string;
  composer: string;
  arranger?: string;
  liturgicalSeason: string;
  songCategory: string;
  notationFormat: string;
  keySignature: string;
  pageCount: number;
  description?: string;
  price: number;
  isFree: boolean;
  status: 'draft' | 'published' | 'archived';
  coverImagePath?: string;
  previewLockedImagePath?: string;
  masterPdfPath: string;
  copyrightNotice?: string;
  licenseTerms?: string;
}

function validatePrePublish(data: ScorePayload): { valid: boolean; error?: string } {
  if (!data.title?.trim()) return { valid: false, error: 'Judul partitur wajib diisi.' };
  if (!data.slug?.trim()) return { valid: false, error: 'Slug URL wajib diisi.' };

  // Validasi format slug URL yang aman untuk URL dan nama berkas attachment (M9)
  const cleanSlug = data.slug.trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) {
    return { valid: false, error: 'Slug URL hanya boleh memuat huruf kecil, angka, dan tanda hubung (-) tanpa spasi.' };
  }

  if (data.status && !VALID_STATUSES.includes(data.status)) {
    return { valid: false, error: 'Status partitur tidak valid (pilihan: draft, published, archived).' };
  }

  if (!data.composer?.trim()) return { valid: false, error: 'Nama komposer wajib diisi.' };
  if (!data.liturgicalSeason?.trim()) return { valid: false, error: 'Masa liturgi wajib dipilih.' };
  if (!data.songCategory?.trim()) return { valid: false, error: 'Kategori lagu wajib dipilih.' };
  if (!data.notationFormat?.trim()) return { valid: false, error: 'Format notasi wajib dipilih.' };
  if (!data.keySignature?.trim()) return { valid: false, error: 'Kunci nada wajib diisi.' };
  if (!data.pageCount || data.pageCount < 1) return { valid: false, error: 'Jumlah halaman minimal 1.' };

  if (data.status === 'published') {
    if (!data.masterPdfPath?.trim()) {
      return { valid: false, error: 'Sebelum diterbitkan, berkas Master PDF wajib terunggah.' };
    }
    if (!data.coverImagePath?.trim()) {
      return { valid: false, error: 'Sebelum diterbitkan, gambar sampul/halaman 1 jernih wajib tersedia.' };
    }
    if (data.isFree && data.price > 0) {
      return { valid: false, error: 'Partitur gratis harus memiliki harga Rp 0.' };
    }
    if (!data.isFree && data.price <= 0) {
      return { valid: false, error: 'Partitur berbayar harus memiliki harga lebih dari Rp 0.' };
    }
  }

  return { valid: true };
}

// POST: Create or Update Score
export const POST: APIRoute = async ({ request }) => {
  if (!env?.DB) {
    return new Response(JSON.stringify({ error: 'Database binding tidak tersedia' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const auth = await verifyAdminAuth(request, env);
  if (!auth.authenticated) {
    console.warn(`Admin access denied: ${auth.error}`);
    return new Response(JSON.stringify({ error: 'Akses ditolak' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const payload = (await request.json()) as ScorePayload;
    const validation = validatePrePublish(payload);
    if (!validation.valid) {
      return new Response(JSON.stringify({ error: validation.error }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = getDb(env.DB);
    const clientIp = request.headers.get('cf-connecting-ip') || '127.0.0.1';

    const normalizedTitle = normalizeSearchText(payload.title);
    const normalizedComposer = normalizeSearchText(payload.composer);
    const nowIso = new Date().toISOString();

    const scoreData = {
      slug: payload.slug.trim().toLowerCase(),
      title: payload.title.trim(),
      titleNormalized: normalizedTitle,
      composer: payload.composer.trim(),
      composerNormalized: normalizedComposer,
      arranger: payload.arranger?.trim() || null,
      liturgicalSeason: payload.liturgicalSeason.trim().toLowerCase(),
      songCategory: payload.songCategory.trim().toLowerCase(),
      notationFormat: payload.notationFormat.trim().toLowerCase(),
      keySignature: payload.keySignature.trim(),
      pageCount: Number(payload.pageCount) || 1,
      description: payload.description?.trim() || null,
      price: payload.isFree ? 0 : Number(payload.price) || 0,
      isFree: Boolean(payload.isFree),
      status: payload.status || 'draft',
      coverImagePath: payload.coverImagePath?.trim() || null,
      previewLockedImagePath: payload.previewLockedImagePath?.trim() || null,
      masterPdfPath: payload.masterPdfPath.trim(),
      copyrightNotice: payload.copyrightNotice?.trim() || '© Partiatur & Hak Cipta Komposer',
      licenseTerms: payload.licenseTerms?.trim() || 'Lisensi Penggunaan Ibadat & Paduan Suara Paroki',
      updatedAt: nowIso,
    };

    if (payload.id) {
      // Update existing score
      await db.update(scores).set(scoreData).where(eq(scores.id, payload.id));

      await db.insert(adminAuditLogs).values({
        adminEmail: auth.email,
        action: 'UPDATE_SCORE',
        targetResource: `score:${payload.id}:${payload.slug}`,
        details: JSON.stringify({ status: scoreData.status, title: scoreData.title }),
        ipAddress: clientIp,
      });

      return new Response(JSON.stringify({ success: true, message: 'Partitur berhasil diperbarui.', id: payload.id }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } else {
      // Create new score
      const insertResult = await db.insert(scores).values({
        ...scoreData,
        createdAt: nowIso,
      }).returning({ id: scores.id });

      const newId = insertResult[0]?.id;

      await db.insert(adminAuditLogs).values({
        adminEmail: auth.email,
        action: 'CREATE_SCORE',
        targetResource: `score:${newId}:${scoreData.slug}`,
        details: JSON.stringify({ status: scoreData.status, title: scoreData.title }),
        ipAddress: clientIp,
      });

      return new Response(JSON.stringify({ success: true, message: 'Partitur berhasil ditambahkan.', id: newId }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  } catch (err: unknown) {
    console.error('Admin score error:', err);
    const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat memproses data partitur';
    const isConflict = msg.includes('UNIQUE constraint failed');
    return new Response(JSON.stringify({ error: isConflict ? 'Slug partitur sudah digunakan. Pilih slug lain.' : msg }), {
      status: isConflict ? 409 : 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

// PATCH: Quick status toggle (draft <-> published <-> archived)
export const PATCH: APIRoute = async ({ request }) => {
  if (!env?.DB) {
    return new Response(JSON.stringify({ error: 'Database binding tidak tersedia' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const auth = await verifyAdminAuth(request, env);
  if (!auth.authenticated) {
    console.warn(`Admin access denied: ${auth.error}`);
    return new Response(JSON.stringify({ error: 'Akses ditolak' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const { id, status } = (await request.json()) as { id?: number; status?: 'draft' | 'published' | 'archived' };
    if (!id || !status || !VALID_STATUSES.includes(status)) {
      return new Response(JSON.stringify({ error: 'ID atau status tidak valid (pilihan: draft, published, archived).' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = getDb(env.DB);
    const existingList = await db.select().from(scores).where(eq(scores.id, id)).limit(1);
    const existing = existingList[0];
    if (!existing) {
      return new Response(JSON.stringify({ error: 'Partitur tidak ditemukan.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Pre-publish validation if transitioning to published
    if (status === 'published') {
      const validation = validatePrePublish({
        ...existing,
        status: 'published',
        coverImagePath: existing.coverImagePath || undefined,
        previewLockedImagePath: existing.previewLockedImagePath || undefined,
        description: existing.description || undefined,
        arranger: existing.arranger || undefined,
      });
      if (!validation.valid) {
        return new Response(JSON.stringify({ error: validation.error }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    await db.update(scores).set({ status, updatedAt: new Date().toISOString() }).where(eq(scores.id, id));

    const clientIp = request.headers.get('cf-connecting-ip') || '127.0.0.1';
    await db.insert(adminAuditLogs).values({
      adminEmail: auth.email,
      action: 'CHANGE_SCORE_STATUS',
      targetResource: `score:${id}:${existing.slug}`,
      details: JSON.stringify({ from: existing.status, to: status }),
      ipAddress: clientIp,
    });

    return new Response(JSON.stringify({ success: true, message: `Status berhasil diubah menjadi ${status}.` }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal mengubah status partitur.';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

// DELETE: Soft delete score (set status to archived)
export const DELETE: APIRoute = async ({ request }) => {
  if (!env?.DB) {
    return new Response(JSON.stringify({ error: 'Database binding tidak tersedia' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const auth = await verifyAdminAuth(request, env);
  if (!auth.authenticated) {
    console.warn(`Admin access denied: ${auth.error}`);
    return new Response(JSON.stringify({ error: 'Akses ditolak' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const url = new URL(request.url);
    const id = Number(url.searchParams.get('id'));
    if (!id) {
      return new Response(JSON.stringify({ error: 'Query parameter id wajib disertakan.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = getDb(env.DB);
    const existing = (await db.select().from(scores).where(eq(scores.id, id)).limit(1))[0];
    if (!existing) {
      return new Response(JSON.stringify({ error: 'Partitur tidak ditemukan.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Soft delete: status -> archived
    await db.update(scores).set({ status: 'archived', updatedAt: new Date().toISOString() }).where(eq(scores.id, id));

    const clientIp = request.headers.get('cf-connecting-ip') || '127.0.0.1';
    await db.insert(adminAuditLogs).values({
      adminEmail: auth.email,
      action: 'SOFT_DELETE_SCORE',
      targetResource: `score:${id}:${existing.slug}`,
      details: JSON.stringify({ archivedAt: new Date().toISOString() }),
      ipAddress: clientIp,
    });

    return new Response(JSON.stringify({ success: true, message: 'Partitur berhasil diarsipkan (soft-delete).' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menghapus partitur.';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
