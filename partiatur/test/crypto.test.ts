import { describe, it, expect } from 'vitest';
import {
  generateSecureToken,
  hashSha256,
  hashSha512,
  generateOrderCode,
  generateRequestCode,
  normalizeSearchText,
  timingSafeEqual,
  hashPassword,
  verifyPassword,
} from '../src/modules/auth/crypto';

describe('LiturgiNotes Crypto & Utility Tests', () => {
  it('generates secure random token with >= 128 bit entropy', () => {
    const token = generateSecureToken(16); // 16 bytes = 128 bit
    expect(token).toHaveLength(32); // 32 hex characters

    const defaultToken = generateSecureToken(); // 32 bytes = 256 bit
    expect(defaultToken).toHaveLength(64);
    
    // Pastikan dua token berturut-turut unik
    const secondToken = generateSecureToken();
    expect(defaultToken).not.toBe(secondToken);
  });

  it('computes deterministic SHA-256 hash', async () => {
    const input = 'sample-token-secret-123';
    const hash1 = await hashSha256(input);
    const hash2 = await hashSha256(input);
    expect(hash1).toHaveLength(64);
    expect(hash1).toBe(hash2);
    expect(hash1).toMatch(/^[0-9a-f]{64}$/);
  });

  it('computes SHA-512 hash correctly for Midtrans signature formula', async () => {
    // SHA512(order_id + status_code + gross_amount + ServerKey)
    const payload = 'LN-261008-000120025000.00SB-Mid-server-TESTKEY';
    const signature = await hashSha512(payload);
    expect(signature).toHaveLength(128);
    expect(signature).toMatch(/^[0-9a-f]{128}$/);
  });

  it('generates order code conforming to LN-YYMMDD-XXXX format', () => {
    const code = generateOrderCode();
    expect(code).toMatch(/^LN-\d{6}-[0-9A-F]{4}$/);
  });

  it('generates request code conforming to SRV-YYMMDD-XXXX format', () => {
    const code = generateRequestCode();
    expect(code).toMatch(/^SRV-\d{6}-[0-9A-F]{4}$/);
  });

  it('normalizes search text by removing diacritics and punctuation', () => {
    const raw = 'Ave Maria, Gratia Plena! (Arr. J.S. Bach/Gounod)';
    const normalized = normalizeSearchText(raw);
    expect(normalized).toBe('ave maria gratia plena arr j s bach gounod');
  });

  it('timingSafeEqual correctly compares identical and different strings without timing leak', () => {
    expect(timingSafeEqual('secret-token-123', 'secret-token-123')).toBe(true);
    expect(timingSafeEqual('secret-token-123', 'secret-token-124')).toBe(false);
    expect(timingSafeEqual('short', 'much-longer-string')).toBe(false);
    expect(timingSafeEqual('', '')).toBe(true);
    expect(timingSafeEqual('a', '')).toBe(false);
  });

  it('hashPassword uses PBKDF2 with salt and verifies correctly with verifyPassword', async () => {
    const password = 'KoorLiturgi@2026';
    const email = 'choir@paroki.org';

    const hash = await hashPassword(password);
    expect(hash).toMatch(/^pbkdf2-sha256\$100000\$.+\$.+$/);

    // Verifikasi kata sandi benar
    const validCheck = await verifyPassword(password, hash, email);
    expect(validCheck.valid).toBe(true);
    expect(validCheck.needsRehash).toBe(false);

    // Kata sandi salah ditolak
    const invalidCheck = await verifyPassword('SalahPassword123', hash, email);
    expect(invalidCheck.valid).toBe(false);

    // Format legacy SHA-256 terverifikasi dan ditandai needsRehash
    const legacyHash = await hashSha256(`partiatur-auth:${email}:${password}`);
    const legacyCheck = await verifyPassword(password, legacyHash, email);
    expect(legacyCheck.valid).toBe(true);
    expect(legacyCheck.needsRehash).toBe(true);
  });
});
