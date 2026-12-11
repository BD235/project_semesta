import type { APIRoute } from 'astro';
import { getDb } from '../../../../modules/shared/db/client';
import { transcriptionRequests } from '../../../../modules/shared/db/schema';
import { eq, and } from 'drizzle-orm';
import { hashSha256 } from '../../../../modules/auth/crypto';
import { env } from 'cloudflare:workers';

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  if (!env?.DB) {
    return new Response('Database binding tidak tersedia', {
      status: 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const { token } = params;
  if (!token) {
    return new Response('Token unduhan hasil jasa tidak valid atau kosong.', {
      status: 400,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  try {
    const db = getDb(env.DB);
    const tokenHash = await hashSha256(token);

    const rows = await db
      .select()
      .from(transcriptionRequests)
      .where(
        and(
          eq(transcriptionRequests.resultTokenHash, tokenHash),
          eq(transcriptionRequests.status, 'completed')
        )
      )
      .limit(1);

    const reqItem = rows[0];
    if (!reqItem || !reqItem.resultFilePath) {
      return new Response('Tautan unduhan hasil jasa tidak ditemukan atau belum tersedia.', {
        status: 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    let responseBody: BodyInit | null = null;
    if (env.PRIVATE_BUCKET) {
      const obj = await env.PRIVATE_BUCKET.get(reqItem.resultFilePath);
      if (obj) {
        responseBody = obj.body as unknown as BodyInit;
      }
    }

    // Fallback pengembangan lokal hanya diizinkan saat ENV === 'development'
    if (!responseBody && env.ENV === 'development') {
      const dummyPdfContent = `%PDF-1.4\n% Partiatur Service Result: ${reqItem.requestCode}\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/MediaBox[0 0 595 842]/Parent 2 0 R/Resources<<>>>>endobj\nxref\n0 4\n0000000000 65535 f \n0000000015 00000 n \n0000000060 00000 n \n0000000111 00000 n \ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n190\n%%EOF\n`;
      responseBody = new TextEncoder().encode(dummyPdfContent);
    }

    if (!responseBody) {
      return new Response('Berkas hasil jasa belum tersedia di penyimpanan privat.', {
        status: 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    const safeRequestCode = reqItem.requestCode.replace(/[^a-zA-Z0-9_-]/g, '_');

    return new Response(responseBody, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeRequestCode}-partiatur.pdf"`,
        'Cache-Control': 'private, no-store, no-cache, must-revalidate',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  } catch (err: unknown) {
    console.error('Service result download error:', err);
    return new Response('Terjadi kesalahan saat memproses unduhan berkas hasil jasa.', {
      status: 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
};
