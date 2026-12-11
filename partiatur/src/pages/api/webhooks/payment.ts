import type { APIRoute } from 'astro';
import { getDb } from '../../../modules/shared/db/client';
import { scores, orders, downloadEntitlements, webhookEvents } from '../../../modules/shared/db/schema';
import { eq } from 'drizzle-orm';
import { getPaymentProvider } from '../../../modules/orders/payment.service';
import { fulfillPaidOrder } from '../../../modules/orders/fulfillment.service';
import { jsonResponse } from '../../../modules/shared/lib/runtime';
import { env } from 'cloudflare:workers';

export const prerender = false;

interface MidtransWebhookPayload {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
  transaction_status?: string;
  transaction_id?: string;
}

export const POST: APIRoute = async ({ request }) => {
  if (!env?.DB) {
    return jsonResponse({ error: 'Database binding tidak tersedia' }, 500);
  }

  try {
    const rawBody = await request.text();
    let payload: MidtransWebhookPayload;

    try {
      payload = JSON.parse(rawBody) as MidtransWebhookPayload;
    } catch {
      return jsonResponse({ error: 'Format JSON payload webhook tidak valid' }, 400);
    }

    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      transaction_id,
    } = payload;

    if (!order_id || !signature_key || !transaction_status) {
      return jsonResponse({ error: 'Parameter webhook wajib tidak lengkap' }, 400);
    }

    // 1. Verifikasi Tanda Tangan Pembayaran SHA-512 (R9)
    const paymentProvider = getPaymentProvider(env);
    const isValidSignature = await paymentProvider.verifyWebhookSignature({
      order_id,
      status_code: String(status_code || ''),
      gross_amount: String(gross_amount || ''),
      signature_key,
    });

    if (!isValidSignature) {
      console.warn(`[Webhook] Tanda tangan tidak valid untuk order: ${order_id}`);
      return jsonResponse({ error: 'Tanda tangan webhook tidak valid' }, 403);
    }

    const db = getDb(env.DB);

    // 2. Kunci Event Idempoten Komposit (US-04.3):
    // Memasukkan status transaksi agar lifecycle event berikutnya (mis. settlement -> refund)
    // tidak terblokir oleh event sebelumnya dengan transaction_id yang sama.
    const eventId = `${transaction_id || order_id}:${transaction_status}`;

    const existingEvents = await db
      .select()
      .from(webhookEvents)
      .where(eq(webhookEvents.eventId, eventId))
      .limit(1);

    if (existingEvents.length > 0 && existingEvents[0]?.isProcessed) {
      return jsonResponse({ status: 'already_processed', message: 'Event webhook telah diproses sebelumnya' }, 200);
    }

    // 3. Ambil Pesanan Terkait & Validasi Nominal Mutlak
    const orderList = await db.select().from(orders).where(eq(orders.orderCode, order_id)).limit(1);
    const order = orderList[0];

    if (!order) {
      return jsonResponse({ error: `Pesanan dengan kode ${order_id} tidak ditemukan` }, 404);
    }

    // Validasi nominal mutlak (toleransi desimal bulat)
    const expectedAmount = Math.round(Number(order.grossAmount));
    const receivedAmount = Math.round(Number(gross_amount));

    if (expectedAmount !== receivedAmount) {
      console.error(`[Webhook] Ketidakcocokan nominal: order=${expectedAmount}, webhook=${receivedAmount}`);
      return jsonResponse({ error: 'Nominal pembayaran tidak sesuai dengan pesanan' }, 400);
    }

    const nowIso = new Date().toISOString();

    // 4. Penanganan Status Transaksi
    if (transaction_status === 'settlement' || transaction_status === 'capture') {
      // Jika pesanan sudah pernah di-refund, settlement telat tidak boleh mengaktifkannya kembali
      if (order.paymentStatus === 'refunded') {
        return jsonResponse({ status: 'ignored', message: 'Pesanan sudah berstatus refund' }, 200);
      }

      const scoreList = await db.select().from(scores).where(eq(scores.id, order.scoreId)).limit(1);
      const score = scoreList[0] || null;

      // Penuhi pesanan melalui modul fulfillment terpadu
      const result = await fulfillPaidOrder({
        d1: env.DB,
        env,
        order,
        score,
        providerTransactionId: transaction_id || null,
        fallbackOrigin: new URL(request.url).origin,
      });

      // Catat webhook event untuk idempotensi
      await db.insert(webhookEvents).values({
        provider: env.PAYMENT_PROVIDER || 'midtrans',
        eventId,
        orderCode: order.orderCode,
        eventType: `payment.${transaction_status}`,
        rawPayload: rawBody,
        isProcessed: true,
      });

      return jsonResponse({
        success: true,
        status: result.alreadyPaid ? 'already_paid' : 'paid',
        message: 'Webhook settlement berhasil diproses',
      }, 200);

    } else if (transaction_status === 'expire') {
      if (order.paymentStatus === 'paid' || order.paymentStatus === 'refunded') {
        return jsonResponse({ status: 'ignored', message: 'Pesanan sudah berstatus terminal' }, 200);
      }
      // Pembayaran KEDALUWARSA
      await db.batch([
        db.update(orders).set({
          paymentStatus: 'expired',
          updatedAt: nowIso,
        }).where(eq(orders.id, order.id)),
        db.insert(webhookEvents).values({
          provider: env.PAYMENT_PROVIDER || 'midtrans',
          eventId,
          orderCode: order.orderCode,
          eventType: 'payment.expire',
          rawPayload: rawBody,
          isProcessed: true,
        }),
      ]);

    } else if (transaction_status === 'refund' || transaction_status === 'partial_refund') {
      // REFUND: Batalkan pesanan dan cabut hak unduh secara otomatis (US-04.7)
      await db.batch([
        db.update(orders).set({
          paymentStatus: 'refunded',
          refundedAt: nowIso,
          updatedAt: nowIso,
        }).where(eq(orders.id, order.id)),
        db.update(downloadEntitlements).set({
          isRevoked: true,
        }).where(eq(downloadEntitlements.orderId, order.id)),
        db.insert(webhookEvents).values({
          provider: env.PAYMENT_PROVIDER || 'midtrans',
          eventId,
          orderCode: order.orderCode,
          eventType: 'payment.refund',
          rawPayload: rawBody,
          isProcessed: true,
        }),
      ]);

    } else if (transaction_status === 'deny' || transaction_status === 'cancel') {
      if (order.paymentStatus === 'paid' || order.paymentStatus === 'refunded') {
        return jsonResponse({ status: 'ignored', message: 'Pesanan sudah berstatus terminal' }, 200);
      }
      // Pembayaran GAGAL / DITOLAK
      await db.batch([
        db.update(orders).set({
          paymentStatus: 'failed',
          updatedAt: nowIso,
        }).where(eq(orders.id, order.id)),
        db.insert(webhookEvents).values({
          provider: env.PAYMENT_PROVIDER || 'midtrans',
          eventId,
          orderCode: order.orderCode,
          eventType: 'payment.failed',
          rawPayload: rawBody,
          isProcessed: true,
        }),
      ]);
    }

    return jsonResponse({ success: true, message: 'Webhook diproses dengan sukses' }, 200);
  } catch (err: unknown) {
    console.error('Webhook processing exception:', err);
    return jsonResponse({ error: 'Gagal memproses webhook pembayaran.' }, 500);
  }
};
