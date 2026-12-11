import type { APIRoute } from 'astro';
import { getDb } from '../../../modules/shared/db/client';
import { scores, orders } from '../../../modules/shared/db/schema';
import { eq, and, gt, desc } from 'drizzle-orm';
import { generateOrderCode } from '../../../modules/auth/crypto';
import { verifyTurnstileToken } from '../../../modules/auth/turnstile';
import { getPaymentProvider, resolveOrderQrisImageUrl } from '../../../modules/orders/payment.service';
import { recordUserNotification } from '../../../modules/auth/supabase';
import { env } from 'cloudflare:workers';

export const prerender = false;

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export const POST: APIRoute = async ({ request }) => {
  if (!env?.DB) {
    return new Response(JSON.stringify({ error: 'Database binding tidak tersedia' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = (await request.json()) as {
      customerEmail?: string;
      customerWhatsapp?: string;
      scoreSlug?: string;
      turnstileToken?: string;
    };

    const email = (body.customerEmail || '').trim().toLowerCase();
    const whatsapp = (body.customerWhatsapp || '').trim() || null;
    const scoreSlug = (body.scoreSlug || '').trim();
    const turnstileToken = (body.turnstileToken || '').trim();
    const clientIp = request.headers.get('cf-connecting-ip') || '127.0.0.1';

    // 1. Validasi Input
    if (!email || !isValidEmail(email)) {
      return new Response(JSON.stringify({ error: 'Alamat email wajib diisi dengan format yang benar.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!scoreSlug) {
      return new Response(JSON.stringify({ error: 'Parameter partitur tidak valid.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 2. Verifikasi Bot Cloudflare Turnstile
    // Ensure TURNSTILE secret is configured; abort if missing.
const turnstileSecret = env.TURNSTILE_SECRET_KEY;
if (!turnstileSecret) {
  return new Response(JSON.stringify({ error: 'TURNSTILE secret not configured.' }), {
    status: 500,
    headers: { 'Content-Type': 'application/json' },
  });
}
const turnstileCheck = await verifyTurnstileToken(turnstileToken, turnstileSecret, clientIp);
if (!turnstileCheck.success) {
  return new Response(JSON.stringify({ error: 'Verifikasi keamanan bot gagal. Silakan coba lagi.' }), {
    status: 403,
    headers: { 'Content-Type': 'application/json' },
  });
}


    const db = getDb(env.DB);

    // 3. Ambil Partitur & Validasi Harga Server-Side
    const scoreList = await db.select().from(scores).where(eq(scores.slug, scoreSlug)).limit(1);
    const score = scoreList[0];

    if (!score || score.status !== 'published') {
      return new Response(JSON.stringify({ error: 'Partitur tidak ditemukan atau belum dipublikasikan.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (score.isFree || score.price <= 0) {
      return new Response(JSON.stringify({ error: 'Partitur ini berstatus gratis, silakan gunakan tombol Unduh Gratis.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const now = new Date().toISOString();

    // 4. Pencegahan Duplikasi Pesanan Pending Identik (5 Menit) [US-04.1]
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const existingPending = await db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.customerEmail, email),
          eq(orders.scoreId, score.id),
          eq(orders.paymentStatus, 'pending'),
          gt(orders.expiresAt, now),
          gt(orders.createdAt, fiveMinutesAgo)
        )
      )
      .orderBy(desc(orders.createdAt))
      .limit(1);

    const paymentProvider = getPaymentProvider(env);

    if (existingPending.length > 0 && existingPending[0]) {
      const order = existingPending[0];
      const qrisString = order.qrisPayload || '';
      return new Response(
        JSON.stringify({
          success: true,
          isReused: true,
          orderCode: order.orderCode,
          grossAmount: order.grossAmount,
          expiresAt: order.expiresAt,
          qrisString,
          qrisImageUrl: resolveOrderQrisImageUrl(order),
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // 5. Buat Pesanan Baru
    const orderCode = generateOrderCode();
    const qrisTx = await paymentProvider.createQrisTransaction({
      orderCode,
      grossAmount: score.price,
      customerEmail: email,
      customerWhatsapp: whatsapp,
      scoreTitle: score.title,
    });

    const persistedQrisPayload =
      qrisTx.qrisImageUrl && qrisTx.qrisImageUrl.startsWith('https://')
        ? qrisTx.qrisImageUrl
        : qrisTx.qrisString;

    await db.insert(orders).values({
      orderCode,
      scoreId: score.id,
      customerEmail: email,
      customerWhatsapp: whatsapp,
      grossAmount: score.price,
      paymentStatus: 'pending',
      paymentMethod: 'qris',
      paymentProvider: env.PAYMENT_PROVIDER || 'mock',
      providerTransactionId: qrisTx.transactionId,
      qrisPayload: persistedQrisPayload,
      expiresAt: qrisTx.expiresAt,
    });

    try {
      await recordUserNotification(env, {
        userEmail: email,
        title: `Pesanan ${orderCode} Dibuat`,
        message: `Tagihan QRIS untuk partitur "${score.title}" telah diterbitkan. Selesaikan pembayaran untuk mengunduh PDF.`,
        linkUrl: `/pesanan/pulihkan?code=${encodeURIComponent(orderCode)}`,
      });
    } catch (notifErr) {
      console.warn('Failed recording user notification on checkout (non-critical):', notifErr);
    }

    return new Response(
      JSON.stringify({
        success: true,
        orderCode,
        grossAmount: score.price,
        expiresAt: qrisTx.expiresAt,
        qrisString: qrisTx.qrisString,
        qrisImageUrl: qrisTx.qrisImageUrl,
      }),
      {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err: unknown) {
    console.error('Checkout error:', err);
    return new Response(
      JSON.stringify({ error: 'Gagal memproses pesanan checkout. Silakan coba beberapa saat lagi.' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};
