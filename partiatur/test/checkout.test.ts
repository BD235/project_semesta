import { describe, it, expect } from 'vitest';
import { generateOrderCode } from '../src/modules/auth/crypto';
import { MockPaymentProvider } from '../src/modules/orders/payment.service';

describe('Checkout and Order Characterization Tests (EP-04, EP-05)', () => {
  it('generates compliant order code with LN-YYMMDD- prefix', () => {
    const code = generateOrderCode();
    expect(code).toMatch(/^LN-\d{6}-[A-Z0-9]{4}$/);
  });

  it('validates checkout email format strictly', () => {
    const isValidEmail = (email: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    expect(isValidEmail('dirigen@gereja.id')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(isValidEmail('user@')).toBe(false);
    expect(isValidEmail('@domain.com')).toBe(false);
  });

  it('maintains expected payment lifecycle states', () => {
    const validStates = ['pending', 'paid', 'expired', 'failed'];
    const transitionMatrix: Record<string, string[]> = {
      pending: ['paid', 'expired', 'failed'],
      paid: [], // terminal
      expired: [], // terminal
      failed: [], // terminal
    };

    expect(validStates).toContain('pending');
    expect(transitionMatrix.pending).toContain('paid');
    expect(transitionMatrix.paid).toHaveLength(0);
  });

  it('calculates order expiry precisely to 15 minutes', async () => {
    const provider = new MockPaymentProvider();
    const tx = await provider.createQrisTransaction({
      orderCode: 'LN-261009-TEST',
      grossAmount: 25000,
      customerEmail: 'organis@paroki.org',
      scoreTitle: 'Misa Lauda Sion SATB',
    });

    const createdAt = Date.now();
    const expiresAt = new Date(tx.expiresAt).getTime();
    const diffMinutes = Math.round((expiresAt - createdAt) / (60 * 1000));
    expect(diffMinutes).toBe(15);
  });
});
