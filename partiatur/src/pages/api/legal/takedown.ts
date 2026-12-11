import type { APIRoute } from 'astro';
import { getDb } from '../../../modules/shared/db/client';
import { adminAuditLogs } from '../../../modules/shared/db/schema';
import { verifyTurnstileToken } from '../../../modules/auth/turnstile';
import { getEmailProvider, queueEmailOutbox } from '../../../modules/shared/lib/email';
import { escapeHtml } from '../../../modules/shared/lib/format';
import { env } from 'cloudflare:workers';

export const prerender = false;

interface TakedownRequestBody {
  scoreUrl?: string;
  reporterName?: string;
  reporterEmail?: string;
  claimDescription?: string;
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
    const body = (await request.json()) as TakedownRequestBody;
    const scoreUrl = (body.scoreUrl || '').trim();
    const reporterName = (body.reporterName || '').trim();
    const reporterEmail = (body.reporterEmail || '').trim().toLowerCase();
    const claimDescription = (body.claimDescription || '').trim();
    const turnstileToken = (body.turnstileToken || '').trim();

    if (!scoreUrl || !reporterName || !reporterEmail || !claimDescription) {
      return new Response(
        JSON.stringify({ error: 'Seluruh kolom wajib diisi pada formulir permohonan takedown.' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(reporterEmail)) {
      return new Response(JSON.stringify({ error: 'Format alamat email pelapor tidak valid.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const clientIp = request.headers.get('cf-connecting-ip') || '127.0.0.1';
    const secretKey = env.TURNSTILE_SECRET_KEY;
    if (!secretKey) {
      return new Response(JSON.stringify({ error: 'TURNSTILE secret not configured.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const turnstileResult = await verifyTurnstileToken(turnstileToken, secretKey, clientIp);
    if (!turnstileResult.success) {
      return new Response(
        JSON.stringify({ error: 'Verifikasi keamanan Turnstile gagal. Silakan coba lagi.' }),
        {
          status: 403,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    const db = getDb(env.DB);
    await db.insert(adminAuditLogs).values({
      adminEmail: reporterEmail,
      action: 'legal.takedown_request',
      targetResource: scoreUrl,
      details: JSON.stringify({ reporterName, reporterEmail, claimDescription }),
      ipAddress: clientIp,
    });

    const adminEmail = env.ADMIN_EMAIL || 'legal@partiatur.internal';
    const safeUrl = escapeHtml(scoreUrl);
    const safeName = escapeHtml(reporterName);
    const safeEmail = escapeHtml(reporterEmail);
    const safeClaim = escapeHtml(claimDescription);

    const htmlContent = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #1c1917;">
        <h2 style="color: #b91c1c;">Laporan Permohonan Takedown Hak Cipta</h2>
        <p>Terdapat laporan klaim hak cipta baru yang masuk melalui formulir Takedown Partiatur:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
          <tr><td style="padding: 6px 0; color: #78716c;">URL Partitur</td><td><strong>${safeUrl}</strong></td></tr>
          <tr><td style="padding: 6px 0; color: #78716c;">Nama Pelapor</td><td><strong>${safeName}</strong></td></tr>
          <tr><td style="padding: 6px 0; color: #78716c;">Email Pelapor</td><td><a href="mailto:${safeEmail}">${safeEmail}</a></td></tr>
          <tr><td style="padding: 6px 0; color: #78716c;">Deskripsi Klaim</td><td>${safeClaim}</td></tr>
        </table>
      </div>
    `;

    try {
      const emailProvider = getEmailProvider(env);
      await emailProvider.sendEmail({
        to: adminEmail,
        subject: `[Partiatur Legal] Permohonan Takedown: ${reporterName}`,
        htmlContent,
        emailType: 'admin_alert',
        payloadRef: scoreUrl,
      });

      await queueEmailOutbox(env.DB, {
        to: adminEmail,
        subject: `[Partiatur Legal] Permohonan Takedown: ${reporterName}`,
        htmlContent,
        emailType: 'admin_alert',
        payloadRef: scoreUrl,
      });
    } catch (mailErr) {
      console.warn('Failed sending takedown notification email:', mailErr);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Laporan permohonan takedown telah diterima dan tercatat.',
      }),
      {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err: unknown) {
    console.error('Takedown request error:', err);
    return new Response(
      JSON.stringify({ error: 'Terjadi kesalahan saat memproses laporan takedown.' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};

