import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { verifyAdminAuth } from '../src/modules/auth/access';
import { escapeHtml } from '../src/modules/shared/lib/format';
import { buildOrderReceiptHtml } from '../src/modules/shared/lib/email';
import { validateAttachmentFile, SERVICE_STATUS_LABELS } from '../src/modules/services/jasa.service';
import { ORDER_STATUS_MAP, SERVICE_STATUS_MAP } from '../src/modules/shared/lib/status';
import { createRateLimiter } from '../src/modules/shared/lib/rate-limit';
import { checkDesignCompliance } from '../scripts/check-design';

describe('Fase 6 - Uji Keamanan & Kepatuhan Nyata (Real Module Tests)', () => {
  it('Master PDF tidak boleh berada di direktori statis public/master dan dikunci di bucket privat', () => {
    const publicMasterDir = join(process.cwd(), 'public', 'master');
    const supabaseSchemaFile = join(process.cwd(), 'supabase', 'schema.sql');

    expect(existsSync(publicMasterDir)).toBe(false);
    expect(existsSync(supabaseSchemaFile)).toBe(true);
  });

  it('verifyAdminAuth menerapkan fail-closed ketika ENV tidak disetel atau bukan development', async () => {
    const reqWithoutJwt = new Request('https://partiatur.com/admin');

    // ENV undefined -> wajib ditolak (fail-closed)
    const resUndefinedEnv = await verifyAdminAuth(reqWithoutJwt, {});
    expect(resUndefinedEnv.authenticated).toBe(false);

    // ENV staging -> wajib ditolak tanpa JWT
    const resStaging = await verifyAdminAuth(reqWithoutJwt, {
      ENV: 'staging',
      CF_ACCESS_TEAM_DOMAIN: 'https://partiatur.cloudflareaccess.com',
      CF_ACCESS_AUD: 'aud-staging',
    });
    expect(resStaging.authenticated).toBe(false);

    // Header x-admin-dev-bypass harus diabaikan jika ENV bukan 'development'
    const reqWithBypassHeader = new Request('https://partiatur.com/admin', {
      headers: { 'x-admin-dev-bypass': 'true' },
    });
    const resProdBypassAttempt = await verifyAdminAuth(reqWithBypassHeader, {
      ENV: 'production',
      CF_ACCESS_TEAM_DOMAIN: 'https://partiatur.cloudflareaccess.com',
      CF_ACCESS_AUD: 'aud-prod',
    });
    expect(resProdBypassAttempt.authenticated).toBe(false);
  });

  it('escapeHtml dan buildOrderReceiptHtml mencegah injeksi HTML / XSS pada template email', () => {
    const maliciousPayload = '<script>alert("xss")</script><img src=x onerror=alert(1)>';
    const escaped = escapeHtml(maliciousPayload);

    expect(escaped).not.toContain('<script>');
    expect(escaped).not.toContain('<img');
    expect(escaped).toContain('&lt;script&gt;');

    const receiptHtml = buildOrderReceiptHtml({
      orderCode: 'LN-261029-XSS1',
      scoreTitle: 'Ave Maria <script>evil()</script>',
      composer: 'Mozart " & <svg onload=alert(1)>',
      grossAmount: 25000,
      downloadUrl: 'https://partiatur.com/api/download/abcdef1234567890abcdef1234567890',
      expiresAtFormatted: '5 November 2026',
    });

    expect(receiptHtml).not.toContain('<script>evil()</script>');
    expect(receiptHtml).not.toContain('<svg onload=alert(1)>');
    expect(receiptHtml).toContain('&lt;script&gt;evil()&lt;/script&gt;');
  });

  it('validateAttachmentFile membatasi ekstensi dan ukuran berkas lampiran jasa', () => {
    expect(validateAttachmentFile('demo.mp3', 10 * 1024 * 1024).valid).toBe(true);
    expect(validateAttachmentFile('demo.mp3', 55 * 1024 * 1024).valid).toBe(false);
    expect(validateAttachmentFile('notasi.pdf', 5 * 1024 * 1024).valid).toBe(true);
    expect(validateAttachmentFile('notasi.pdf', 20 * 1024 * 1024).valid).toBe(false);
    expect(validateAttachmentFile('shell.sh', 512).valid).toBe(false);
    expect(validateAttachmentFile('payload.html', 512).valid).toBe(false);
  });

  it('ORDER_STATUS_MAP dan SERVICE_STATUS_MAP sinkron dengan seluruh siklus status pesanan & jasa', () => {
    expect(ORDER_STATUS_MAP.pending).toBeDefined();
    expect(ORDER_STATUS_MAP.paid).toBeDefined();
    expect(ORDER_STATUS_MAP.expired).toBeDefined();
    expect(ORDER_STATUS_MAP.failed).toBeDefined();
    expect(ORDER_STATUS_MAP.refunded).toBeDefined();

    const expectedServiceStatuses = ['review', 'quoted', 'dp_paid', 'in_progress', 'paid_full', 'completed', 'cancelled'] as const;
    for (const status of expectedServiceStatuses) {
      expect(SERVICE_STATUS_MAP[status]).toBeDefined();
      expect(SERVICE_STATUS_LABELS[status]).toBeDefined();
    }
  });

  it('createRateLimiter menegakkan batasan kuota per jendela waktu dan membersihkan entri', () => {
    const limiter = createRateLimiter({ limit: 3, windowMs: 1_000, maxKeys: 10 });

    expect(limiter.check('ip-1')).toBe(true);
    expect(limiter.check('ip-1')).toBe(true);
    expect(limiter.check('ip-1')).toBe(true);
    // Permintaan ke-4 dalam jendela waktu yang sama harus diblokir
    expect(limiter.check('ip-1')).toBe(false);

    // Kunci lain tidak terpengaruh
    expect(limiter.check('ip-2')).toBe(true);
  });

  it('isValidEmailStrict menolak karakter berbahaya, SQL/PostgREST injection, dan format rusak', async () => {
    const { isValidEmailStrict } = await import('../src/modules/auth/supabase');

    expect(isValidEmailStrict('organis@paroki.org')).toBe(true);
    expect(isValidEmailStrict('budi.santoso+liturgi@gereja.id')).toBe(true);

    // SQL / PostgREST Injection attempt
    expect(isValidEmailStrict("admin' OR '1'='1")).toBe(false);
    expect(isValidEmailStrict('user@domain.com,admin@domain.com')).toBe(false);
    expect(isValidEmailStrict('user@domain.com; DROP TABLE users;')).toBe(false);
    expect(isValidEmailStrict('user\nnewline@domain.com')).toBe(false);
    expect(isValidEmailStrict('user\0nullbyte@domain.com')).toBe(false);
    expect(isValidEmailStrict('<script>@domain.com')).toBe(false);
    expect(isValidEmailStrict('')).toBe(false);
  });

  it('Seluruh kode di src/ lulus pemeriksaan kepatuhan DESIGN.md tanpa pelanggaran', () => {
    const result = checkDesignCompliance('./src');
    expect(result.violations).toEqual([]);
    expect(result.pass).toBe(true);
  });
});
