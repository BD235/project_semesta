import type { APIRoute } from 'astro';
import { getDb } from '../../../modules/shared/db/client';
import { transcriptionRequests, adminAuditLogs } from '../../../modules/shared/db/schema';
import { eq, desc, and, or, like } from 'drizzle-orm';
import { verifyAdminAuth } from '../../../modules/auth/access';
import { generateSecureToken, hashSha256 } from '../../../modules/auth/crypto';
import { jsonResponse } from '../../../modules/shared/lib/runtime';
import { env } from 'cloudflare:workers';

export const prerender = false;

// 1. GET: Ambil daftar permohonan jasa dengan filter SQL & limit (M6)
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
  const statusFilter = (url.searchParams.get('status') || '').trim();
  const searchQuery = (url.searchParams.get('q') || '').trim();

  try {
    const db = getDb(env.DB);
    const conditions = [];

    if (statusFilter && statusFilter !== 'all') {
      conditions.push(eq(transcriptionRequests.status, statusFilter));
    }

    if (searchQuery) {
      const q = `%${searchQuery}%`;
      conditions.push(
        or(
          like(transcriptionRequests.requestCode, q),
          like(transcriptionRequests.clientName, q),
          like(transcriptionRequests.clientWhatsapp, q)
        )!
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const rows = await db
      .select()
      .from(transcriptionRequests)
      .where(whereClause)
      .orderBy(desc(transcriptionRequests.createdAt))
      .limit(100);

    return jsonResponse({ success: true, requests: rows }, 200);
  } catch (err: unknown) {
    console.error('Admin jasa GET error:', err);
    return jsonResponse({ error: 'Gagal memuat data jasa' }, 500);
  }
};

interface AdminJasaBody {
  action?: string;
  requestCode?: string;
  quotedAmount?: number | string;
  estimatedDays?: number | string;
  adminNotes?: string;
  resultFilePath?: string;
  reason?: string;
}

// 2. POST: Aksi perubahan status, penawaran harga, dan penyerahan hasil jasa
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
    const body = (await request.json()) as AdminJasaBody;
    const { action, requestCode } = body;

    if (!action || !requestCode) {
      return jsonResponse({ error: 'Parameter action dan requestCode wajib disertakan.' }, 400);
    }

    const db = getDb(env.DB);
    const rows = await db
      .select()
      .from(transcriptionRequests)
      .where(eq(transcriptionRequests.requestCode, requestCode))
      .limit(1);

    const reqItem = rows[0];
    if (!reqItem) {
      return jsonResponse({ error: `Permohonan ${requestCode} tidak ditemukan.` }, 404);
    }

    // State guard: permohonan yang dibatalkan tidak boleh dimanipulasi tanpa reaktivasi (L7)
    if (reqItem.status === 'cancelled' && action !== 'reopen') {
      return jsonResponse({ error: 'Permohonan ini telah dibatalkan dan tidak dapat diubah statusnya.' }, 400);
    }

    const clientIp = request.headers.get('cf-connecting-ip') || '127.0.0.1';
    const nowIso = new Date().toISOString();

    // Aksi 1: Simpan Penawaran Harga & Estimasi Hari (US-06.5)
    if (action === 'update_quote') {
      const quotedAmount = Math.round(Number(body.quotedAmount || 0));
      const estimatedDays = Math.round(Number(body.estimatedDays || 1));
      const adminNotes = (body.adminNotes || '').trim() || null;

      if (!Number.isFinite(quotedAmount) || quotedAmount <= 0) {
        return jsonResponse({ error: 'Nominal penawaran harga harus berupa angka positif.' }, 400);
      }

      if (!Number.isFinite(estimatedDays) || estimatedDays < 1 || estimatedDays > 365) {
        return jsonResponse({ error: 'Estimasi hari pengerjaan harus antara 1 hingga 365 hari.' }, 400);
      }

      await db.batch([
        db.update(transcriptionRequests).set({
          quotedAmount,
          estimatedDays,
          adminNotes,
          status: 'quoted',
          updatedAt: nowIso,
        }).where(eq(transcriptionRequests.id, reqItem.id)),
        db.insert(adminAuditLogs).values({
          adminEmail: auth.email,
          action: 'service.quote',
          targetResource: `services/${reqItem.requestCode}`,
          details: JSON.stringify({ quotedAmount, estimatedDays, adminNotes }),
          ipAddress: clientIp,
        }),
      ]);

      return jsonResponse({
        success: true,
        message: `Penawaran harga Rp ${quotedAmount.toLocaleString('id-ID')} (${estimatedDays} hari) berhasil disimpan. Status berubah ke 'quoted'.`,
      }, 200);
    }

    // Aksi 2: Konfirmasi Pembayaran DP 50% -> dp_paid / in_progress (US-06.6)
    if (action === 'mark_dp') {
      const nextStatus = body.adminNotes === 'dp_only' ? 'dp_paid' : 'in_progress';
      await db.batch([
        db.update(transcriptionRequests).set({
          status: nextStatus,
          updatedAt: nowIso,
        }).where(eq(transcriptionRequests.id, reqItem.id)),
        db.insert(adminAuditLogs).values({
          adminEmail: auth.email,
          action: 'service.mark_dp',
          targetResource: `services/${reqItem.requestCode}`,
          details: JSON.stringify({ note: 'DP 50% confirmed by admin', nextStatus }),
          ipAddress: clientIp,
        }),
      ]);

      return jsonResponse({
        success: true,
        message: `Pembayaran DP 50% berhasil dikonfirmasi. Status pengerjaan berubah ke ${nextStatus}.`,
      }, 200);
    }

    // Aksi 2b: Mulai Pengerjaan dari dp_paid -> in_progress
    if (action === 'start_progress') {
      await db.batch([
        db.update(transcriptionRequests).set({
          status: 'in_progress',
          updatedAt: nowIso,
        }).where(eq(transcriptionRequests.id, reqItem.id)),
        db.insert(adminAuditLogs).values({
          adminEmail: auth.email,
          action: 'service.start_progress',
          targetResource: `services/${reqItem.requestCode}`,
          details: JSON.stringify({ note: 'Work started by admin' }),
          ipAddress: clientIp,
        }),
      ]);

      return jsonResponse({
        success: true,
        message: 'Status pengerjaan berubah ke in_progress.',
      }, 200);
    }

    // Aksi 3: Konfirmasi Pelunasan -> paid_full (US-06.6)
    if (action === 'mark_paid_full') {
      await db.batch([
        db.update(transcriptionRequests).set({
          status: 'paid_full',
          updatedAt: nowIso,
        }).where(eq(transcriptionRequests.id, reqItem.id)),
        db.insert(adminAuditLogs).values({
          adminEmail: auth.email,
          action: 'service.mark_paid_full',
          targetResource: `services/${reqItem.requestCode}`,
          details: JSON.stringify({ note: 'Full payment confirmed by admin' }),
          ipAddress: clientIp,
        }),
      ]);

      return jsonResponse({
        success: true,
        message: 'Pelunasan berhasil dikonfirmasi. Status pesanan berubah ke paid_full.',
      }, 200);
    }

    // Aksi 4: Penyerahan Hasil Jadi Bertoken -> completed (US-06.7)
    if (action === 'deliver_result') {
      const resultFilePath = (body.resultFilePath || '').trim();
      if (!resultFilePath) {
        return jsonResponse({ error: 'Kunci berkas hasil R2 wajib diisi.' }, 400);
      }

      // Buat token unduhan acak 128-bit
      const rawToken = generateSecureToken(16);
      const tokenHash = await hashSha256(rawToken);

      await db.batch([
        db.update(transcriptionRequests).set({
          resultFilePath,
          resultTokenHash: tokenHash,
          status: 'completed',
          updatedAt: nowIso,
        }).where(eq(transcriptionRequests.id, reqItem.id)),
        db.insert(adminAuditLogs).values({
          adminEmail: auth.email,
          action: 'service.deliver',
          targetResource: `services/${reqItem.requestCode}`,
          details: JSON.stringify({ resultFilePath }),
          ipAddress: clientIp,
        }),
      ]);

      const siteUrl = env.PUBLIC_SITE_URL || 'http://localhost:4321';
      const downloadUrl = `${siteUrl}/api/jasa/download/${rawToken}`;

      return jsonResponse({
        success: true,
        message: 'Hasil jadi notasi berhasil diterbitkan. Status berubah ke completed.',
        token: rawToken,
        downloadUrl,
      }, 200);
    }

    // Aksi 5: Batalkan Permohonan -> cancelled
    if (action === 'cancel') {
      await db.batch([
        db.update(transcriptionRequests).set({
          status: 'cancelled',
          updatedAt: nowIso,
        }).where(eq(transcriptionRequests.id, reqItem.id)),
        db.insert(adminAuditLogs).values({
          adminEmail: auth.email,
          action: 'service.cancel',
          targetResource: `services/${reqItem.requestCode}`,
          details: JSON.stringify({ reason: body.reason || 'Dibatalkan oleh admin' }),
          ipAddress: clientIp,
        }),
      ]);

      return jsonResponse({
        success: true,
        message: `Permohonan ${reqItem.requestCode} berhasil dibatalkan.`,
      }, 200);
    }

    return jsonResponse({ error: `Aksi ${action} tidak dikenal.` }, 400);
  } catch (err: unknown) {
    console.error('Admin jasa POST error:', err);
    return jsonResponse({ error: 'Gagal memproses aksi jasa' }, 500);
  }
};
