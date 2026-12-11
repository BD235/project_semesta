import type { APIRoute } from 'astro';
import { verifyAdminAuth } from '../../../modules/auth/access';
import { jsonResponse } from '../../../modules/shared/lib/runtime';
import { env } from 'cloudflare:workers';

export const prerender = false;

const MAX_ADMIN_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

/**
 * Endpoint Admin Terproteksi untuk Mengunduh & Mengunggah Berkas R2 (PRIVATE_BUCKET / PUBLIC_BUCKET)
 */
export const GET: APIRoute = async ({ request }) => {
  const auth = await verifyAdminAuth(request, env || {});
  if (!auth.authenticated) {
    return jsonResponse({ error: 'Akses ditolak' }, 401);
  }

  const url = new URL(request.url);
  const key = (url.searchParams.get('key') || '').trim();
  const bucketType = url.searchParams.get('bucket') === 'public' ? 'public' : 'private';

  if (!key || key.includes('..')) {
    return jsonResponse({ error: 'Parameter key berkas tidak valid.' }, 400);
  }

  try {
    const bucket = bucketType === 'public' ? env?.PUBLIC_BUCKET : env?.PRIVATE_BUCKET;
    if (!bucket) {
      return jsonResponse({ error: `Penyimpanan R2 (${bucketType}) belum terpasang di server.` }, 500);
    }

    const obj = await bucket.get(key);
    if (obj) {
      const contentType = obj.httpMetadata?.contentType || 'application/octet-stream';
      const rawFileName = key.split('/').pop() || 'berkas-partiatur';
      const safeFileName = rawFileName.replace(/[^a-zA-Z0-9._-]/g, '_');

      // Gunakan stream obj.body langsung dari R2 (M1)
      return new Response(obj.body as unknown as BodyInit, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': `attachment; filename="${safeFileName}"`,
          'Cache-Control': 'private, no-store',
        },
      });
    }

    return jsonResponse({ error: 'Berkas tidak ditemukan di penyimpanan R2.' }, 404);
  } catch (err: unknown) {
    console.error('Admin file GET error:', err);
    return jsonResponse({ error: 'Gagal mengunduh berkas dari R2.' }, 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  const auth = await verifyAdminAuth(request, env || {});
  if (!auth.authenticated) {
    return jsonResponse({ error: 'Akses ditolak' }, 401);
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const targetBucket = String(formData.get('bucket') || 'private');
    const customPrefix = String(formData.get('prefix') || 'uploads').replace(/[^a-zA-Z0-9/_-]/g, '');

    if (!file || !(file instanceof File)) {
      return jsonResponse({ error: 'Berkas tidak ditemukan dalam formulir.' }, 400);
    }

    if (file.size > MAX_ADMIN_FILE_SIZE) {
      return jsonResponse({ error: 'Ukuran berkas melebihi batas maksimal 50 MB.' }, 400);
    }

    const bucket = targetBucket === 'public' ? env?.PUBLIC_BUCKET : env?.PRIVATE_BUCKET;
    if (!bucket) {
      return jsonResponse({ error: `Penyimpanan R2 (${targetBucket}) belum terpasang di server.` }, 500);
    }

    const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const fileKey = `${customPrefix}/${Date.now()}-${sanitizedName}`;

    // Gunakan streaming ReadableStream langsung dari file
    await bucket.put(fileKey, file.stream() as any, {
      httpMetadata: {
        contentType: file.type || 'application/octet-stream',
      },
    });

    return jsonResponse({
      success: true,
      fileKey,
      fileName: file.name,
      bucket: targetBucket,
    }, 201);
  } catch (err: unknown) {
    console.error('Admin file POST error:', err);
    return jsonResponse({ error: 'Gagal mengunggah berkas ke R2.' }, 500);
  }
};
