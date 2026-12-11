import type { APIRoute } from 'astro';
import { getDb } from '../../../modules/shared/db/client';
import { orders, scores, downloadEntitlements, adminAuditLogs } from '../../../modules/shared/db/schema';
import { eq, desc, and, or, like } from 'drizzle-orm';
import { verifyAdminAuth } from '../../../modules/auth/access';
import { reissueEntitlement } from '../../../modules/orders/fulfillment.service';
import { jsonResponse } from '../../../modules/shared/lib/runtime';
import { env } from 'cloudflare:workers';

export const prerender = false;

// 1. GET: Ambil daftar pesanan atau ekspor CSV (US-08.4)
export const GET: APIRoute = async ({ request }) => {
  const auth = await verifyAdminAuth(request, env || {});
  if (!auth.authenticated) {
    console.warn(`Admin access denied: ${auth.error}`);
    return jsonResponse({ error: 'Akses ditolak' }, 401);
  }

  if (!env?.DB) {
    return jsonResponse({ error: 'Database binding tidak tersedia' }, 500);
  }

  const url = new URL(request.url);
  const isExportCsv = url.searchParams.get('export') === 'csv';
  const statusFilter = (url.searchParams.get('status') || '').trim();
  const searchQuery = (url.searchParams.get('q') || '').trim();

  try {
    const db = getDb(env.DB);

    const conditions = [];

    if (statusFilter && statusFilter !== 'all') {
      conditions.push(eq(orders.paymentStatus, statusFilter));
    }

    if (searchQuery) {
      const q = `%${searchQuery}%`;
      conditions.push(
        or(
          like(orders.orderCode, q),
          like(orders.customerEmail, q),
          like(orders.customerWhatsapp, q),
          like(scores.title, q)
        )!
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Ambil data pesanan beserta info judul partitur dengan filter SQL & limit (M6)
    let query = db
      .select({
        id: orders.id,
        orderCode: orders.orderCode,
        scoreId: orders.scoreId,
        scoreTitle: scores.title,
        customerEmail: orders.customerEmail,
        customerWhatsapp: orders.customerWhatsapp,
        grossAmount: orders.grossAmount,
        paymentStatus: orders.paymentStatus,
        paymentMethod: orders.paymentMethod,
        paymentProvider: orders.paymentProvider,
        providerTransactionId: orders.providerTransactionId,
        expiresAt: orders.expiresAt,
        paidAt: orders.paidAt,
        refundedAt: orders.refundedAt,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .leftJoin(scores, eq(orders.scoreId, scores.id))
      .where(whereClause)
      .orderBy(desc(orders.createdAt));

    const orderRows = isExportCsv ? await query : await query.limit(100);

    // Jika ekspor CSV (US-08.4)
    if (isExportCsv) {
      const clientIp = request.headers.get('cf-connecting-ip') || '127.0.0.1';
      await db.insert(adminAuditLogs).values({
        adminEmail: auth.email,
        action: 'order.export_csv',
        targetResource: 'orders',
        details: JSON.stringify({ count: orderRows.length, statusFilter, searchQuery }),
        ipAddress: clientIp,
      });

      const csvHeader = [
        'Kode Pesanan',
        'Judul Partitur',
        'Email Pembeli',
        'WhatsApp Pembeli',
        'Nominal (IDR)',
        'Status',
        'Metode',
        'ID Transaksi Provider',
        'Tanggal Dibuat',
        'Tanggal Bayar',
        'Tanggal Refund',
      ].join(',');

      const csvRows = orderRows.map((o) => {
        const escapeCsv = (str: string | number | null | undefined) => {
          if (str === null || str === undefined) return '""';
          const val = String(str).replace(/"/g, '""');
          return `"${val}"`;
        };
        return [
          escapeCsv(o.orderCode),
          escapeCsv(o.scoreTitle),
          escapeCsv(o.customerEmail),
          escapeCsv(o.customerWhatsapp),
          o.grossAmount,
          escapeCsv(o.paymentStatus),
          escapeCsv(o.paymentMethod),
          escapeCsv(o.providerTransactionId),
          escapeCsv(o.createdAt),
          escapeCsv(o.paidAt),
          escapeCsv(o.refundedAt),
        ].join(',');
      });

      const csvContent = '\uFEFF' + [csvHeader, ...csvRows].join('\r\n');
      const filename = `partiatur-pesanan-${new Date().toISOString().slice(0, 10)}.csv`;

      return new Response(csvContent, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Cache-Control': 'no-cache',
        },
      });
    }

    return jsonResponse({ success: true, orders: orderRows }, 200);
  } catch (err: unknown) {
    console.error('Admin orders GET error:', err);
    return jsonResponse({ error: 'Gagal memuat pesanan' }, 500);
  }
};

interface AdminOrdersActionBody {
  action?: string;
  orderCode?: string;
  reason?: string;
}

// 2. POST: Reissue kuota unduhan atau Tandai Refund (US-08.4)
export const POST: APIRoute = async ({ request }) => {
  const auth = await verifyAdminAuth(request, env || {});
  if (!auth.authenticated) {
    console.warn(`Admin access denied: ${auth.error}`);
    return jsonResponse({ error: 'Akses ditolak' }, 401);
  }

  if (!env?.DB) {
    return jsonResponse({ error: 'Database binding tidak tersedia' }, 500);
  }

  try {
    const body = (await request.json()) as AdminOrdersActionBody;
    const { action, orderCode, reason } = body;

    if (!orderCode || !action) {
      return jsonResponse({ error: 'Parameter action dan orderCode wajib diisi' }, 400);
    }

    const db = getDb(env.DB);
    const orderRows = await db.select().from(orders).where(eq(orders.orderCode, orderCode)).limit(1);
    const order = orderRows[0];

    if (!order) {
      return jsonResponse({ error: `Pesanan ${orderCode} tidak ditemukan` }, 404);
    }

    const clientIp = request.headers.get('cf-connecting-ip') || '127.0.0.1';
    const nowIso = new Date().toISOString();

    // Aksi 1: Terbitkan Ulang Kuota Unduh (Re-issue Quota) [US-08.4]
    if (action === 'reissue_quota') {
      if (order.paymentStatus !== 'paid') {
        return jsonResponse({ error: 'Hanya pesanan berstatus Lunas (paid) yang dapat diterbitkan ulang kuotanya' }, 400);
      }

      const scoreRows = await db.select().from(scores).where(eq(scores.id, order.scoreId)).limit(1);
      const score = scoreRows[0] || null;

      const result = await reissueEntitlement({
        d1: env.DB,
        env,
        order,
        score,
        fallbackOrigin: new URL(request.url).origin,
      });

      await db.insert(adminAuditLogs).values({
        adminEmail: auth.email,
        action: 'order.reissue_quota',
        targetResource: `orders/${order.orderCode}`,
        details: JSON.stringify({ reason: reason || 'Permintaan admin / kendala pelanggan' }),
        ipAddress: clientIp,
      });

      return jsonResponse({
        success: true,
        message: `Kuota unduhan berhasil diterbitkan ulang (5 unduhan, aktif 7 hari) dan email telah dikirimkan ke ${order.customerEmail}.`,
        token: result.rawToken,
      }, 200);
    }

    // Aksi 2: Tandai Refund & Cabut Hak Unduh [US-08.4, US-04.7]
    if (action === 'refund') {
      if (order.paymentStatus === 'refunded') {
        return jsonResponse({ error: 'Pesanan ini sudah berstatus refund' }, 400);
      }

      await db.batch([
        db.update(orders).set({
          paymentStatus: 'refunded',
          refundedAt: nowIso,
          updatedAt: nowIso,
        }).where(eq(orders.id, order.id)),
        db.update(downloadEntitlements).set({
          isRevoked: true,
        }).where(eq(downloadEntitlements.orderId, order.id)),
        db.insert(adminAuditLogs).values({
          adminEmail: auth.email,
          action: 'order.refund',
          targetResource: `orders/${order.orderCode}`,
          details: JSON.stringify({ reason: reason || 'Admin marked as refunded' }),
          ipAddress: clientIp,
        }),
      ]);

      return jsonResponse({
        success: true,
        message: `Pesanan ${order.orderCode} berhasil ditandai sebagai refund. Hak unduhan seluruh token terkait telah dinonaktifkan.`,
      }, 200);
    }

    return jsonResponse({ error: `Aksi ${action} tidak dikenal` }, 400);
  } catch (err: unknown) {
    console.error('Admin orders POST error:', err);
    return jsonResponse({ error: 'Gagal memproses aksi pesanan' }, 500);
  }
};
