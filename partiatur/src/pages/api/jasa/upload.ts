import type { APIRoute } from 'astro';
import { validateAttachmentFile } from '../../../modules/services/jasa.service';
import { createRateLimiter, getClientIp } from '../../../modules/shared/lib/rate-limit';
import { jsonResponse } from '../../../modules/shared/lib/runtime';
import { env } from 'cloudflare:workers';

export const prerender = false;

// Rate limiter 15 unggahan per 5 menit per IP dengan batas memori (M7)
const uploadLimiter = createRateLimiter({ limit: 15, windowMs: 5 * 60_000 });

const ALLOWED_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'image/jpeg',
  'image/png',
  'application/pdf',
]);

export const POST: APIRoute = async ({ request }) => {
  const clientIp = getClientIp(request);
  if (!uploadLimiter.check(clientIp)) {
    return jsonResponse({ error: 'Terlalu banyak unggahan berkas. Silakan tunggu beberapa menit.' }, 429);
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof File)) {
      return jsonResponse({ error: 'Berkas tidak ditemukan dalam formulir.' }, 400);
    }

    // 1. Validasi tipe dan batas ukuran berkas (US-06.3)
    const validation = validateAttachmentFile(file.name, file.size);
    if (!validation.valid) {
      return jsonResponse({ error: validation.error }, 400);
    }

    if (file.type && !ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
      return jsonResponse({ error: `Tipe MIME berkas (${file.type}) tidak diizinkan.` }, 400);
    }

    // 2. Simpan ke R2 bucket privat (atau fallback lokal)
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const fileKey = `services/temp/${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${sanitizedName}`;

    if (!env?.PRIVATE_BUCKET) {
      if (env?.ENV !== 'development') {
        return jsonResponse({ error: 'Penyimpanan berkas privat tidak tersedia di server.' }, 500);
      }
    } else {
      // Gunakan streaming ReadableStream langsung dari file untuk mencegah memory spike (M1)
      await env.PRIVATE_BUCKET.put(fileKey, file.stream() as any, {
        httpMetadata: {
          contentType: file.type || 'application/octet-stream',
        },
      });
    }

    return jsonResponse({
      success: true,
      fileKey,
      fileName: file.name,
      fileSize: file.size,
      category: validation.category,
    }, 201);
  } catch (err: unknown) {
    console.error('File upload error:', err);
    return jsonResponse({ error: 'Gagal mengunggah berkas lampiran.' }, 500);
  }
};
