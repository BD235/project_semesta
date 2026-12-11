import type { APIRoute } from 'astro';
import { getDb } from '../../../modules/shared/db/client';
import { scores, orders } from '../../../modules/shared/db/schema';
import { eq } from 'drizzle-orm';
import { getPaymentProvider, MockPaymentProvider } from '../../../modules/orders/payment.service';
import { fulfillPaidOrder } from '../../../modules/orders/fulfillment.service';
import { isLocalDevRequest, jsonResponse } from '../../../modules/shared/lib/runtime';
import { env } from 'cloudflare:workers';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  if (!env?.DB) {
    return jsonResponse({ error: 'Database binding tidak tersedia' }, 500);
  }

  const url = new URL(request.url);
  const orderCode = (url.searchParams.get('code') || '').trim();
  const action = url.searchParams.get('action'); // 'check' jika tombol 'Saya Sudah Bayar' ditekan

  if (!orderCode) {
    return jsonResponse({ error: 'Parameter code pesanan wajib disertakan.' }, 400);
  }

  try {
    const db = getDb(env.DB);
    const orderList = await db.select().from(orders).where(eq(orders.orderCode, orderCode)).limit(1);
    const order = orderList[0];

    if (!order) {
      return jsonResponse({ error: 'Pesanan tidak ditemukan.' }, 404);
    }

    const now = new Date();

    // 1. Jika pesanan sudah LUNAS (paid)
    if (order.paymentStatus === 'paid') {
      return jsonResponse({
        status: 'paid',
        orderCode: order.orderCode,
        grossAmount: order.grossAmount,
        paidAt: order.paidAt,
        message: 'Pembayaran telah dikonfirmasi.',
      }, 200);
    }

    // 2. Jika pending, periksa kedaluwarsa waktu
    const expiresDate = new Date(order.expiresAt);
    if (now > expiresDate && order.paymentStatus === 'pending') {
      await db.update(orders).set({ paymentStatus: 'expired', updatedAt: now.toISOString() }).where(eq(orders.id, order.id));
      return jsonResponse({
        status: 'expired',
        orderCode: order.orderCode,
        message: 'Waktu pembayaran QRIS (15 menit) telah kedaluwarsa. Silakan buat pesanan baru.',
      }, 200);
    }

    // 3. Jika aksi 'check' dipicu (Cek Manual / Tombol "Saya Sudah Bayar") [US-04.4]
    if (action === 'check') {
      const paymentProvider = getPaymentProvider(env);

      // Simulasi sukses HANYA boleh berjalan di lingkungan lokal development
      if (paymentProvider instanceof MockPaymentProvider && isLocalDevRequest(env, request)) {
        paymentProvider.simulatePaymentSuccess(orderCode);
      }

      const providerStatus = await paymentProvider.getTransactionStatus(orderCode);

      if (providerStatus.status === 'paid') {
        const scoreList = await db.select().from(scores).where(eq(scores.id, order.scoreId)).limit(1);
        const score = scoreList[0] || null;

        const fulfillResult = await fulfillPaidOrder({
          d1: env.DB,
          env,
          order,
          score,
          providerTransactionId: providerStatus.transactionId || null,
          fallbackOrigin: url.origin,
        });

        return jsonResponse({
          status: 'paid',
          orderCode: order.orderCode,
          grossAmount: order.grossAmount,
          ...(env.ENV === 'development' ? { downloadToken: fulfillResult.rawToken } : {}),
          message: 'Pembayaran berhasil dikonfirmasi! Tautan unduh telah dikirim ke email Anda.',
        }, 200);

      } else if (providerStatus.status === 'expired') {
        await db.update(orders).set({ paymentStatus: 'expired', updatedAt: now.toISOString() }).where(eq(orders.id, order.id));
        return jsonResponse({
          status: 'expired',
          orderCode: order.orderCode,
          message: 'Transaksi dinyatakan kedaluwarsa oleh sistem pembayaran.',
        }, 200);
      }
    }

    // 4. Status default jika masih pending
    return jsonResponse({
      status: order.paymentStatus,
      orderCode: order.orderCode,
      grossAmount: order.grossAmount,
      expiresAt: order.expiresAt,
    }, 200);

  } catch (err: unknown) {
    console.error('Order status error:', err);
    return jsonResponse({ error: 'Gagal memeriksa status pesanan.' }, 500);
  }
};
