import type { APIRoute } from 'astro';
import { getDb } from '../../../modules/shared/db/client';
import { transcriptionRequests } from '../../../modules/shared/db/schema';
import { generateRequestCode } from '../../../modules/auth/crypto';
import { normalizeIndonesianWhatsapp } from '../../../modules/services/jasa.service';
import { verifyTurnstileToken } from '../../../modules/auth/turnstile';
import { getEmailProvider, queueEmailOutbox } from '../../../modules/shared/lib/email';
import { escapeHtml } from '../../../modules/shared/lib/format';
import { env } from 'cloudflare:workers';

export const prerender = false;

interface JasaRequestBody {
  serviceType?: string;
  clientName?: string;
  clientWhatsapp?: string;
  notes?: string;
  attachmentPaths?: unknown;
  turnstileToken?: string;
}

export const POST: APIRoute = async ({ request }) => {
  if (!env?.DB) {
    return new Response(JSON.stringify({ error: 'Database binding tidak tersedia' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = (await request.json()) as JasaRequestBody;
    const {
      serviceType = '',
      clientName = '',
      clientWhatsapp = '',
      notes = '',
      attachmentPaths,
      turnstileToken = '',
    } = body;

    // 1. Validasi Turnstile
    const clientIp = request.headers.get('cf-connecting-ip') || '127.0.0.1';
    // Ensure Turnstile secret is configured; reject request if missing.
    const secretKey = env.TURNSTILE_SECRET_KEY;
    if (!secretKey) {
      return new Response(JSON.stringify({ error: 'TURNSTILE secret not configured.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    const turnstileResult = await verifyTurnstileToken(turnstileToken || '', secretKey, clientIp);

    if (!turnstileResult.success) {
      return new Response(JSON.stringify({ error: 'Verifikasi keamanan Turnstile gagal. Silakan coba lagi.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 2. Validasi Jenis Jasa
    const validServices = ['transkripsi', 'aransemen_satb', 'iringan_organ'];
    if (!validServices.includes(serviceType)) {
      return new Response(JSON.stringify({ error: 'Jenis layanan tidak valid.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 3. Validasi Nama
    const cleanName = (clientName || '').trim();
    if (!cleanName || cleanName.length < 2) {
      return new Response(JSON.stringify({ error: 'Nama lengkap wajib diisi (minimal 2 karakter).' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 4. Validasi Format WhatsApp Indonesia (US-06.2)
    const waValidation = normalizeIndonesianWhatsapp(clientWhatsapp || '');
    if (!waValidation.valid || !waValidation.normalized) {
      return new Response(JSON.stringify({ error: waValidation.error || 'Nomor WhatsApp tidak valid.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 5. Validasi Lampiran (maks 5 berkas, wajib berasal dari prefix services/temp/)
    let validatedAttachments: string[] = [];
    if (Array.isArray(attachmentPaths)) {
      if (attachmentPaths.length > 5) {
        return new Response(JSON.stringify({ error: 'Jumlah berkas lampiran maksimal 5 berkas.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      for (const rawPath of attachmentPaths) {
        if (typeof rawPath !== 'string') continue;
        const trimmed = rawPath.trim();
        if (!trimmed) continue;
        if (!trimmed.startsWith('services/temp/') || trimmed.includes('..')) {
          return new Response(JSON.stringify({ error: 'Path berkas lampiran tidak valid atau di luar direktori sementara.' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        validatedAttachments.push(trimmed);
      }
    }

    // Pindahkan berkas dari temp ke permanent jika di R2
    const permanentPaths: string[] = [];
    for (const tempKey of validatedAttachments) {
      if (tempKey.startsWith('services/temp/') && env?.PRIVATE_BUCKET) {
        const permKey = tempKey.replace('services/temp/', 'services/permanent/');
        try {
          const obj = await env.PRIVATE_BUCKET.get(tempKey);
          if (obj) {
            await env.PRIVATE_BUCKET.put(permKey, obj.body, {
              httpMetadata: obj.httpMetadata,
            });
            await env.PRIVATE_BUCKET.delete(tempKey);
            permanentPaths.push(permKey);
            continue;
          }
        } catch (e) {
          console.warn('Failed to move temp file to permanent:', e);
        }
      }
      permanentPaths.push(tempKey);
    }

    // 6. Buat Record Permintaan Baru di D1
    const requestCode = generateRequestCode();
    const db = getDb(env.DB);

    await db.insert(transcriptionRequests).values({
      requestCode,
      serviceType,
      clientName: cleanName,
      clientWhatsapp: waValidation.normalized,
      notes: (notes || '').trim() || null,
      attachmentPaths: JSON.stringify(permanentPaths),
      status: 'review',
    });

    // 7. Notifikasi Email Otomatis ke Admin (US-06.4)
    const adminEmail = env.ADMIN_EMAIL || 'admin@partiatur.internal';
    const emailProvider = getEmailProvider(env);
    const siteUrl = env.PUBLIC_SITE_URL || 'http://localhost:4321';
    const adminUrl = `${siteUrl}/admin/jasa`;

    const safeRequestCode = escapeHtml(requestCode);
    const safeServiceType = escapeHtml(serviceType);
    const safeClientName = escapeHtml(cleanName);
    const safeNotes = escapeHtml((notes || '').trim() || '-');

    const adminNotificationHtml = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #1c1917;">
        <h2 style="color: #c2410c;">Permohonan Jasa Notasi Baru (${safeRequestCode})</h2>
        <p>Terdapat permohonan jasa baru yang membutuhkan peninjauan dan kuotasi penawaran harga:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
          <tr><td style="padding: 6px 0; color: #78716c;">Kode Permintaan</td><td><strong>${safeRequestCode}</strong></td></tr>
          <tr><td style="padding: 6px 0; color: #78716c;">Jenis Layanan</td><td><strong>${safeServiceType}</strong></td></tr>
          <tr><td style="padding: 6px 0; color: #78716c;">Nama Klien</td><td><strong>${safeClientName}</strong></td></tr>
          <tr><td style="padding: 6px 0; color: #78716c;">WhatsApp</td><td><a href="https://wa.me/${waValidation.normalized}">${waValidation.normalized}</a></td></tr>
          <tr><td style="padding: 6px 0; color: #78716c;">Lampiran</td><td>${permanentPaths.length} berkas</td></tr>
          <tr><td style="padding: 6px 0; color: #78716c;">Catatan</td><td>${safeNotes}</td></tr>
        </table>
        <div style="margin-top: 24px;">
          <a href="${adminUrl}" style="background-color: #c2410c; color: #ffffff; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
            Buka Panel Permintaan Jasa →
          </a>
        </div>
      </div>
    `;

    try {
      await emailProvider.sendEmail({
        to: adminEmail,
        subject: `[Partiatur Admin] Permohonan Jasa Baru: ${requestCode} (${cleanName})`,
        htmlContent: adminNotificationHtml,
        emailType: 'admin_alert',
        payloadRef: requestCode,
      });

      await queueEmailOutbox(env.DB, {
        to: adminEmail,
        subject: `[Partiatur Admin] Permohonan Jasa Baru: ${requestCode} (${cleanName})`,
        htmlContent: adminNotificationHtml,
        emailType: 'admin_alert',
        payloadRef: requestCode,
      });
    } catch (mailErr) {
      console.warn('Failed sending admin notification email:', mailErr);
    }

    return new Response(
      JSON.stringify({
        success: true,
        requestCode,
        clientName: cleanName,
        clientWhatsapp: waValidation.normalized,
      }),
      {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err: unknown) {
    console.error('Create transcription request error:', err);
    const message = err instanceof Error ? err.message : 'Gagal menyimpan permohonan jasa.';
    return new Response(
      JSON.stringify({ error: message }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};
