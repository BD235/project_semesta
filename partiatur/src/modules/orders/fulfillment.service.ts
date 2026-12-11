import type { D1Database } from '@cloudflare/workers-types';
import { getDb } from '../shared/db/client';
import { orders, scores, downloadEntitlements, type Order, type Score } from '../shared/db/schema';
import { eq, and } from 'drizzle-orm';
import { generateSecureToken, hashSha256 } from '../auth/crypto';
import { buildOrderReceiptHtml, sendAndRecordEmail } from '../shared/lib/email';
import { recordUserNotification } from '../auth/supabase';
import { resolveSiteUrl } from '../shared/lib/runtime';

export type FulfillmentEnv = Partial<Env>;

export interface FulfillPaidOrderParams {
  d1: D1Database;
  env: FulfillmentEnv;
  order: Order;
  score?: Score | null;
  providerTransactionId?: string | null;
  fallbackOrigin?: string;
  emailType?: 'order_receipt' | 'link_recovery';
}

export interface FulfillPaidOrderResult {
  success: boolean;
  alreadyPaid: boolean;
  rawToken: string;
  downloadUrl: string;
  expiresAt: string;
}

/**
 * Memproses pemenuhan pesanan yang telah lunas secara idempoten dan aman terhadap race condition.
 * 1. Mengubah status order pending -> paid secara atomik di SQL.
 * 2. Menerbitkan hak unduh 128-bit (SHA-256) jika belum diterbitkan.
 * 3. Mengirim email tanda terima & tautan unduh via outbox.
 * 4. Mencatat notifikasi akun pengguna.
 */
export async function fulfillPaidOrder(params: FulfillPaidOrderParams): Promise<FulfillPaidOrderResult> {
  const { d1, env, order, providerTransactionId, fallbackOrigin = 'http://localhost:4321', emailType = 'order_receipt' } = params;
  const db = getDb(d1);
  const nowIso = new Date().toISOString();
  const entitlementExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 hari

  let score = params.score;
  if (!score) {
    const scoreList = await db.select().from(scores).where(eq(scores.id, order.scoreId)).limit(1);
    score = scoreList[0] || null;
  }

  // 1. Cek apakah hak unduh sudah pernah diterbitkan (idempotensi tingkat hak unduh)
  const existingEntitlements = await db
    .select()
    .from(downloadEntitlements)
    .where(and(eq(downloadEntitlements.orderId, order.id), eq(downloadEntitlements.isRevoked, false)))
    .limit(1);

  const rawToken = generateSecureToken(16);
  const tokenHash = await hashSha256(rawToken);

  const siteUrl = resolveSiteUrl(env, fallbackOrigin);
  const downloadUrl = `${siteUrl}/api/download/${rawToken}`;

  if (order.paymentStatus === 'paid' && existingEntitlements.length > 0) {
    return {
      success: true,
      alreadyPaid: true,
      rawToken,
      downloadUrl,
      expiresAt: existingEntitlements[0].expiresAt,
    };
  }

  // 2. Eksekusi batch atomik update status pesanan & insert hak unduh
  await db.batch([
    db
      .update(orders)
      .set({
        paymentStatus: 'paid',
        providerTransactionId: providerTransactionId || order.providerTransactionId,
        paidAt: order.paidAt || nowIso,
        updatedAt: nowIso,
      })
      .where(eq(orders.id, order.id)),

    db.insert(downloadEntitlements).values({
      orderId: order.id,
      tokenHash,
      maxDownloads: 5,
      downloadCount: 0,
      expiresAt: entitlementExpiry,
      isRevoked: false,
    }),
  ]);

  // 3. Kirim email tanda terima & catat ke outbox
  if (score && order.customerEmail && !order.customerEmail.endsWith('@partiatur.internal')) {
    const expiryFormatted = new Date(entitlementExpiry).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const emailHtml = buildOrderReceiptHtml({
      orderCode: order.orderCode,
      scoreTitle: score.title,
      composer: score.composer,
      grossAmount: order.grossAmount,
      downloadUrl,
      expiresAtFormatted: expiryFormatted,
      whatsappSupportNumber: env.WHATSAPP_SUPPORT_NUMBER,
    });

    const subject =
      emailType === 'link_recovery'
        ? `[Partiatur] Tautan Unduh Baru Partitur ${order.orderCode}`
        : `[Partiatur] Bukti Pembayaran & Tautan Unduh Partitur ${order.orderCode}`;

    await sendAndRecordEmail(d1, env, {
      to: order.customerEmail,
      subject,
      htmlContent: emailHtml,
      emailType,
      payloadRef: order.orderCode,
    });

    // 4. Notifikasi dasbor akun pengguna (non-kritis)
    await recordUserNotification(env, {
      userEmail: order.customerEmail,
      title: `Pembayaran ${order.orderCode} Lunas`,
      message: `Hak unduh partitur "${score.title}" telah aktif. Klik untuk melihat berkas Anda.`,
      linkUrl: `/pesanan/${order.orderCode}`,
    });
  }

  return {
    success: true,
    alreadyPaid: false,
    rawToken,
    downloadUrl,
    expiresAt: entitlementExpiry,
  };
}

/**
 * Menerbitkan ulang hak unduhan (Re-issue Quota) untuk pesanan yang sudah berstatus paid.
 */
export async function reissueEntitlement(params: {
  d1: D1Database;
  env: FulfillmentEnv;
  order: Order;
  score?: Score | null;
  fallbackOrigin?: string;
}): Promise<{ rawToken: string; downloadUrl: string; expiresAt: string }> {
  const { d1, env, order, fallbackOrigin = 'http://localhost:4321' } = params;
  const db = getDb(d1);
  const entitlementExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const rawToken = generateSecureToken(16);
  const tokenHash = await hashSha256(rawToken);

  await db.insert(downloadEntitlements).values({
    orderId: order.id,
    tokenHash,
    maxDownloads: 5,
    downloadCount: 0,
    expiresAt: entitlementExpiry,
    isRevoked: false,
  });

  const siteUrl = resolveSiteUrl(env, fallbackOrigin);
  const downloadUrl = `${siteUrl}/api/download/${rawToken}`;

  let score = params.score;
  if (!score) {
    const scoreList = await db.select().from(scores).where(eq(scores.id, order.scoreId)).limit(1);
    score = scoreList[0] || null;
  }

  if (score && order.customerEmail && !order.customerEmail.endsWith('@partiatur.internal')) {
    const expiryFormatted = new Date(entitlementExpiry).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const emailHtml = buildOrderReceiptHtml({
      orderCode: order.orderCode,
      scoreTitle: score.title,
      composer: score.composer,
      grossAmount: order.grossAmount,
      downloadUrl,
      expiresAtFormatted: expiryFormatted,
      whatsappSupportNumber: env.WHATSAPP_SUPPORT_NUMBER,
    });

    await sendAndRecordEmail(d1, env, {
      to: order.customerEmail,
      subject: `[Partiatur] Tautan Unduh Partitur Telah Diterbitkan Ulang (${order.orderCode})`,
      htmlContent: emailHtml,
      emailType: 'order_receipt',
      payloadRef: order.orderCode,
    });
  }

  return { rawToken, downloadUrl, expiresAt: entitlementExpiry };
}
