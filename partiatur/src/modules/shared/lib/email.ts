import type { D1Database } from '@cloudflare/workers-types';
import { getDb } from '../db/client';
import { emailOutbox } from '../db/schema';
import { escapeHtml } from './format';

export interface SendEmailOptions {
  to: string;
  subject: string;
  htmlContent: string;
  emailType: 'order_receipt' | 'link_recovery' | 'service_confirmation' | 'admin_alert';
  payloadRef?: string;
}

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface EmailProvider {
  sendEmail(options: SendEmailOptions): Promise<SendEmailResult>;
}

export class MockEmailProvider implements EmailProvider {
  async sendEmail(options: SendEmailOptions): Promise<SendEmailResult> {
    // Masking email to prevent PII leak in logs
    const maskedEmail = options.to.replace(/(?<=.{2}).(?=[^@]*?@)/g, '*');
    console.log(`[MockEmailProvider] Mengirim email ke ${maskedEmail} | Subject: "${options.subject}"`);
    return {
      success: true,
      messageId: `mock-email-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    };
  }
}

export class ResendEmailProvider implements EmailProvider {
  private apiKey: string;
  private fromAddress: string;

  constructor(apiKey: string, fromAddress = 'Partiatur <noreply@partiatur.com>') {
    this.apiKey = apiKey;
    this.fromAddress = fromAddress;
  }

  async sendEmail(options: SendEmailOptions): Promise<SendEmailResult> {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          from: this.fromAddress,
          to: options.to,
          subject: options.subject,
          html: options.htmlContent,
        }),
      });

      const data = (await res.json()) as { id?: string; message?: string };
      if (!res.ok) {
        return {
          success: false,
          error: data.message || `Resend error HTTP ${res.status}`,
        };
      }

      return {
        success: true,
        messageId: data.id,
      };
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Gagal menghubungi API Resend',
      };
    }
  }
}

export function getEmailProvider(env: {
  EMAIL_PROVIDER?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
}): EmailProvider {
  if (env.EMAIL_PROVIDER === 'resend' && env.RESEND_API_KEY) {
    return new ResendEmailProvider(env.RESEND_API_KEY, env.EMAIL_FROM);
  }
  return new MockEmailProvider();
}

/**
 * Catat email ke antrean D1 email_outbox untuk jaminan resiliensi pengiriman
 */
export async function queueEmailOutbox(
  dbBinding: D1Database,
  options: SendEmailOptions,
  status: 'pending' | 'sent' | 'failed' = 'pending',
  lastError: string | null = null
): Promise<number> {
  const db = getDb(dbBinding);
  const nowIso = new Date().toISOString();
  const result = await db
    .insert(emailOutbox)
    .values({
      recipientEmail: options.to,
      subject: options.subject,
      htmlBody: options.htmlContent,
      status,
      retryCount: 0,
      lastError,
      sentAt: status === 'sent' ? nowIso : null,
    })
    .returning({ id: emailOutbox.id });

  return result[0]?.id || 0;
}

/**
 * Mengirim email transaksional dan mencatat hasilnya ke outbox D1 dalam satu alur terpadu.
 * Kegagalan pengiriman tidak melempar error ke pemanggil, melainkan dicatat ke outbox sebagai failed/pending.
 */
export async function sendAndRecordEmail(
  dbBinding: D1Database | undefined,
  env: {
    EMAIL_PROVIDER?: string;
    RESEND_API_KEY?: string;
    EMAIL_FROM?: string;
  },
  options: SendEmailOptions
): Promise<SendEmailResult> {
  const provider = getEmailProvider(env);
  let result: SendEmailResult;
  try {
    result = await provider.sendEmail(options);
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Unknown email sending error';
    result = { success: false, error: errorMsg };
  }

  if (dbBinding) {
    try {
      await queueEmailOutbox(
        dbBinding,
        options,
        result.success ? 'sent' : 'failed',
        result.error || null
      );
    } catch (dbErr) {
      console.warn('Failed recording email to outbox:', dbErr);
    }
  }

  return result;
}

/**
 * Template HTML email tanda terima bukti bayar & hak unduh partitur (US-05.3)
 */
export function buildOrderReceiptHtml(params: {
  orderCode: string;
  scoreTitle: string;
  composer: string;
  grossAmount: number;
  downloadUrl: string;
  expiresAtFormatted: string;
  whatsappSupportNumber?: string;
}): string {
  const safeOrderCode = escapeHtml(params.orderCode);
  const safeScoreTitle = escapeHtml(params.scoreTitle);
  const safeComposer = escapeHtml(params.composer);
  const safeDownloadUrl = escapeHtml(params.downloadUrl);
  const safeExpiresAt = escapeHtml(params.expiresAtFormatted);
  const waNumber = params.whatsappSupportNumber || '6281234567890';
  const waDisplay = waNumber.startsWith('62') ? `+62 ${waNumber.slice(2, 5)}-${waNumber.slice(5, 9)}-${waNumber.slice(9)}` : waNumber;

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1c1917; background-color: #fafaf9; border-radius: 12px; border: 1px solid #e7e5e4;">
      <div style="text-align: center; margin-bottom: 24px;">
        <h1 style="color: #c2410c; margin: 0; font-size: 24px; font-family: Georgia, serif;">Partiatur</h1>
        <p style="color: #78716c; font-size: 13px; margin-top: 4px;">Partitur Paduan Suara & Pelayanan Musik Liturgi Katolik</p>
      </div>

      <div style="background-color: #ffffff; padding: 24px; border-radius: 8px; border: 1px solid #e7e5e4; margin-bottom: 20px;">
        <h2 style="font-size: 18px; margin-top: 0; color: #15803d;">✓ Pembayaran Berhasil</h2>
        <p style="font-size: 14px; line-height: 1.5; color: #44403c;">
          Terima kasih atas pembelian partitur di Partiatur. Hak unduh berkas master PDF resmi Anda telah aktif.
        </p>

        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px;">
          <tr>
            <td style="padding: 8px 0; color: #78716c; border-bottom: 1px solid #f5f5f4;">Nomor Pesanan</td>
            <td style="padding: 8px 0; font-weight: bold; text-align: right; border-bottom: 1px solid #f5f5f4; font-family: monospace;">${safeOrderCode}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #78716c; border-bottom: 1px solid #f5f5f4;">Judul Partitur</td>
            <td style="padding: 8px 0; font-weight: bold; text-align: right; border-bottom: 1px solid #f5f5f4;">${safeScoreTitle}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #78716c; border-bottom: 1px solid #f5f5f4;">Komposer</td>
            <td style="padding: 8px 0; text-align: right; border-bottom: 1px solid #f5f5f4;">${safeComposer}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #78716c; border-bottom: 1px solid #f5f5f4;">Total Pembayaran</td>
            <td style="padding: 8px 0; font-weight: bold; text-align: right; border-bottom: 1px solid #f5f5f4; color: #c2410c;">Rp ${params.grossAmount.toLocaleString('id-ID')}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #78716c;">Masa Berlaku Unduhan</td>
            <td style="padding: 8px 0; text-align: right; color: #b45309;">Hingga ${safeExpiresAt} (Maks 5x)</td>
          </tr>
        </table>

        <div style="text-align: center; margin: 28px 0 16px 0;">
          <a href="${safeDownloadUrl}" style="background-color: #c2410c; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px; display: inline-block;">
            Unduh Berkas Master PDF
          </a>
        </div>
        <p style="text-align: center; font-size: 11px; color: #a8a29e; margin: 0;">
          Atau buka tautan berikut di peramban Anda:<br />
          <a href="${safeDownloadUrl}" style="color: #c2410c; word-break: break-all;">${safeDownloadUrl}</a>
        </p>
      </div>

      <div style="font-size: 12px; color: #78716c; text-align: center; line-height: 1.5;">
        <p>Partitur ini diterbitkan dengan lisensi penggunaan untuk ibadat dan paduan suara paroki.<br />
        Butuh bantuan transaksi? Hubungi admin kami via WhatsApp: <a href="https://wa.me/${encodeURIComponent(waNumber)}?text=Halo%20Admin%20Partiatur,%20saya%20butuh%20bantuan%20pesanan%20${encodeURIComponent(params.orderCode)}" style="color: #c2410c;">${escapeHtml(waDisplay)}</a></p>
      </div>
    </div>
  `;
}
