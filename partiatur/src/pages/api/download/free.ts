import type { APIRoute } from 'astro';
import { getDb } from '../../../modules/shared/db/client';
import { scores, orders, downloadEntitlements } from '../../../modules/shared/db/schema';
import { eq } from 'drizzle-orm';
import { verifyTurnstileToken } from '../../../modules/auth/turnstile';
import { generateOrderCode, generateSecureToken, hashSha256 } from '../../../modules/auth/crypto';
import { createRateLimiter, getClientIp } from '../../../modules/shared/lib/rate-limit';
import { jsonResponse } from '../../../modules/shared/lib/runtime';
import { env } from 'cloudflare:workers';

export const prerender = false;

// Rate limiter 10 request/menit per IP dengan batas memori (M7)
const freeDownloadLimiter = createRateLimiter({ limit: 10, windowMs: 60_000 });

export const POST: APIRoute = async ({ request }) => {
  if (!env?.DB) {
    return jsonResponse({ error: 'Database binding tidak tersedia' }, 500);
  }

  const clientIp = getClientIp(request);
  if (!freeDownloadLimiter.check(clientIp)) {
    return jsonResponse({ error: 'Terlalu banyak permintaan unduhan gratis. Tunggu 1 menit.' }, 429);
  }

  try {
    const body = (await request.json()) as { scoreSlug?: string; turnstileToken?: string; emailConsent?: boolean };
    const { scoreSlug, turnstileToken } = body;

    if (!scoreSlug) {
      return new Response(JSON.stringify({ error: 'Parameter scoreSlug wajib diisi' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!turnstileToken) {
      return new Response(JSON.stringify({ error: 'Token Turnstile wajib diisi' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Turnstile check
    // Ensure TURNSTILE secret is configured; abort if missing.
    const secretKey = env.TURNSTILE_SECRET_KEY;
    if (!secretKey) {
      return new Response(JSON.stringify({ error: 'TURNSTILE secret not configured.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    const turnstileCheck = await verifyTurnstileToken(turnstileToken, secretKey, clientIp);
    if (!turnstileCheck.success) {
      return new Response(JSON.stringify({ error: 'Verifikasi bot Turnstile gagal. Silakan coba lagi.' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }


    const db = getDb(env.DB);
    const scoreList = await db
      .select()
      .from(scores)
      .where(eq(scores.slug, scoreSlug))
      .limit(1);

    const score = scoreList[0];
    if (!score || !score.isFree || score.status !== 'published') {
      return new Response(JSON.stringify({ error: 'Partitur gratis tidak ditemukan atau bukan berstatus publik' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Terbitkan tautan bertoken instan melalui downloadEntitlements (US-02.4 & R3)
    const nowIso = new Date().toISOString();
    const entitlementExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const orderCode = generateOrderCode();
    const rawToken = generateSecureToken(16);
    const tokenHash = await hashSha256(rawToken);

    const insertedOrders = await db
      .insert(orders)
      .values({
        orderCode,
        scoreId: score.id,
        customerEmail: 'free-download@partiatur.internal',
        grossAmount: 0,
        paymentMethod: 'free',
        paymentStatus: 'paid',
        paidAt: nowIso,
        expiresAt: entitlementExpiry,
      })
      .returning({ id: orders.id });

    const orderId = insertedOrders[0]?.id;
    if (!orderId) {
      return new Response(JSON.stringify({ error: 'Gagal menerbitkan hak unduhan gratis' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    await db.insert(downloadEntitlements).values({
      orderId,
      tokenHash,
      maxDownloads: 5,
      downloadCount: 0,
      expiresAt: entitlementExpiry,
      isRevoked: false,
    });

    const downloadUrl = `/api/download/${rawToken}`;

    return new Response(
      JSON.stringify({
        success: true,
        downloadUrl,
        filename: `${score.slug}-partiatur.pdf`,
        message: 'Tautan unduhan gratis berhasil diterbitkan.',
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    console.error('Free download error:', err);
    return new Response(JSON.stringify({ error: 'Terjadi kesalahan internal server' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
