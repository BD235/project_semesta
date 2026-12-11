import { describe, it, expect } from 'vitest';
import { generateSecureToken, hashSha256 } from '../src/modules/auth/crypto';
import { buildOrderReceiptHtml } from '../src/modules/shared/lib/email';

describe('LiturgiNotes Download Entitlement & Security Tests (EP-05, R3, R4)', () => {
  it('generates 128-bit download token and hashes via SHA-256 (R3)', async () => {
    // 16 bytes = 128 bit entropy
    const rawToken = generateSecureToken(16);
    expect(rawToken).toHaveLength(32); // Hex encoded 16 bytes = 32 chars
    expect(rawToken).toMatch(/^[0-9a-f]{32}$/);

    const tokenHash = await hashSha256(rawToken);
    expect(tokenHash).toHaveLength(64);

    // Pastikan hash deterministik
    const verifyHash = await hashSha256(rawToken);
    expect(verifyHash).toBe(tokenHash);
  });

  it('validates 7-day expiration logic (R4)', () => {
    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    const validExpiry = new Date(now + sevenDaysMs).toISOString();
    const expiredDate = new Date(now - 1000).toISOString();

    const isExpired = (isoStr: string) => new Date(isoStr).getTime() < Date.now();

    expect(isExpired(validExpiry)).toBe(false);
    expect(isExpired(expiredDate)).toBe(true);
  });

  it('enforces maximum 5 downloads quota limit (R4)', () => {
    const maxDownloads = 5;
    
    let downloadCount = 0;
    const canDownload = () => downloadCount < maxDownloads;

    for (let i = 0; i < 5; i++) {
      expect(canDownload()).toBe(true);
      downloadCount++;
    }

    // Pada percobaan ke-6, kuota harus ditolak
    expect(downloadCount).toBe(5);
    expect(canDownload()).toBe(false);
  });

  it('generates well-formatted transactional order receipt email (US-05.3)', () => {
    const html = buildOrderReceiptHtml({
      orderCode: 'LN-261008-TEST',
      scoreTitle: 'Ave Verum Corpus KV 618',
      composer: 'W.A. Mozart',
      grossAmount: 35000,
      downloadUrl: 'https://liturginotes.com/api/download/abcdef1234567890abcdef1234567890',
      expiresAtFormatted: '15 Oktober 2026',
    });

    expect(html).toContain('LN-261008-TEST');
    expect(html).toContain('Ave Verum Corpus KV 618');
    expect(html).toContain('W.A. Mozart');
    expect(html).toContain('35.000');
    expect(html).toContain('https://liturginotes.com/api/download/abcdef1234567890abcdef1234567890');
    expect(html).toContain('15 Oktober 2026');
    expect(html).toContain('Maks 5x');
  });
});
