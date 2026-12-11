import type { APIRoute } from 'astro';
import { getDb } from '../../../modules/shared/db/client';
import { scores, orders, downloadEntitlements, downloadLogs } from '../../../modules/shared/db/schema';
import { eq, sql, and, lt } from 'drizzle-orm';
import { hashSha256 } from '../../../modules/auth/crypto';
import { env } from 'cloudflare:workers';

export const prerender = false;

export const GET: APIRoute = async ({ params, request }) => {
  if (!env?.DB) {
    return new Response('Database binding tidak tersedia', {
      status: 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const { token } = params;
  if (!token || typeof token !== 'string') {
    return new Response('Token unduhan tidak valid atau kosong.', {
      status: 400,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  try {
    const db = getDb(env.DB);
    const tokenHash = await hashSha256(token);

    // 1. Ambil hak unduh, pesanan, dan partitur dalam 1 kueri JOIN (L5)
    const joinRows = await db
      .select({
        entitlementId: downloadEntitlements.id,
        isRevoked: downloadEntitlements.isRevoked,
        expiresAt: downloadEntitlements.expiresAt,
        downloadCount: downloadEntitlements.downloadCount,
        maxDownloads: downloadEntitlements.maxDownloads,
        orderId: orders.id,
        scoreTitle: scores.title,
        scoreSlug: scores.slug,
        masterPdfPath: scores.masterPdfPath,
      })
      .from(downloadEntitlements)
      .innerJoin(orders, eq(downloadEntitlements.orderId, orders.id))
      .innerJoin(scores, eq(orders.scoreId, scores.id))
      .where(eq(downloadEntitlements.tokenHash, tokenHash))
      .limit(1);

    const item = joinRows[0];
    if (!item) {
      return new Response('Tautan unduhan tidak ditemukan atau token tidak valid.', {
        status: 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    // 2. Cek apakah hak unduh telah dicabut (Refund)
    if (item.isRevoked) {
      return new Response('Hak unduhan ini telah dinonaktifkan karena pesanan telah dibatalkan/di-refund.', {
        status: 403,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    const now = new Date();

    // 3. Cek masa kedaluwarsa 7 hari (R4)
    if (now > new Date(item.expiresAt)) {
      return new Response(
        'Masa berlaku tautan unduhan ini (7 hari) telah kedaluwarsa. Silakan ajukan kirim ulang tautan di halaman /pesanan/pulihkan.',
        {
          status: 410,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        }
      );
    }

    // 4. Cek batas kuota unduh (maks 5 kali) (R4)
    if (item.downloadCount >= item.maxDownloads) {
      return new Response(
        `Batas kuota pengunduhan (${item.maxDownloads} kali) telah habis. Jika Anda membutuhkan berkas kembali, silakan hubungi admin kami melalui WhatsApp.`,
        {
          status: 410,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        }
      );
    }

    // 5. Cek ketersediaan berkas di R2 Privat sebelum mutasi kuota
    let responseBody: BodyInit | null = null;

    if (env.PRIVATE_BUCKET) {
      const obj = await env.PRIVATE_BUCKET.get(item.masterPdfPath);
      if (obj) {
        // Gunakan streaming ReadableStream langsung dari R2 tanpa buffer penuh ke memori Worker (M1)
        responseBody = obj.body as unknown as BodyInit;
      }
    }

    // Fallback pengembangan lokal hanya diizinkan saat ENV === 'development'
    if (!responseBody && env.ENV === 'development') {
      const dummyPdfContent = `%PDF-1.4\n% Partiatur Master Score: ${item.scoreTitle}\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/MediaBox[0 0 595 842]/Parent 2 0 R/Resources<<>>>>endobj\nxref\n0 4\n0000000000 65535 f \n0000000015 00000 n \n0000000060 00000 n \n0000000111 00000 n \ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n190\n%%EOF\n`;
      responseBody = new TextEncoder().encode(dummyPdfContent);
    }

    if (!responseBody) {
      return new Response(
        'Berkas master PDF belum tersedia di penyimpanan privat. Kuota unduhan Anda tidak dikurangi.',
        {
          status: 404,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        }
      );
    }

    // 6. Mutasi kuota unduh secara atomik di SQL & verifikasi hasil (H9)
    const clientIp = request.headers.get('cf-connecting-ip') || '127.0.0.1';
    const userAgent = request.headers.get('user-agent') || 'Unknown';

    const claimResult = await db
      .update(downloadEntitlements)
      .set({
        downloadCount: sql`${downloadEntitlements.downloadCount} + 1`,
      })
      .where(
        and(
          eq(downloadEntitlements.id, item.entitlementId),
          lt(downloadEntitlements.downloadCount, downloadEntitlements.maxDownloads)
        )
      )
      .returning({ updatedId: downloadEntitlements.id });

    // Jika 0 row ter-update, kuota habis tersalip oleh permintaan paralel yang lain (H9)
    if (claimResult.length === 0) {
      return new Response(
        `Batas kuota pengunduhan (${item.maxDownloads} kali) telah habis.`,
        {
          status: 410,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        }
      );
    }

    // Catat log unduhan
    try {
      await db.insert(downloadLogs).values({
        entitlementId: item.entitlementId,
        ipAddress: clientIp,
        userAgent,
      });
    } catch (logErr) {
      console.warn('Failed inserting download log:', logErr);
    }

    const safeSlug = item.scoreSlug.replace(/[^a-zA-Z0-9_-]/g, '_');

    // 7. Stream berkas PDF dengan header keamanan ketat
    return new Response(responseBody, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeSlug}-partiatur.pdf"`,
        'Cache-Control': 'private, no-store, no-cache, must-revalidate',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  } catch (err: unknown) {
    console.error('Download stream error:', err);
    return new Response('Terjadi kesalahan saat memproses unduhan berkas.', {
      status: 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
};
