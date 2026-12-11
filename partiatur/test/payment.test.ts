import { describe, it, expect } from 'vitest';
import { MockPaymentProvider, MidtransPaymentProvider } from '../src/modules/orders/payment.service';
import { hashSha512 } from '../src/modules/auth/crypto';

describe('LiturgiNotes Payment Provider Tests (EP-04, R9)', () => {
  it('MockPaymentProvider creates valid QRIS transaction payload', async () => {
    const provider = new MockPaymentProvider();
    const tx = await provider.createQrisTransaction({
      orderCode: 'LN-261008-TEST',
      grossAmount: 35000,
      customerEmail: 'choir@example.com',
      scoreTitle: 'Panis Angelicus SATB',
    });

    expect(tx.orderCode).toBe('LN-261008-TEST');
    expect(tx.grossAmount).toBe(35000);
    expect(tx.qrisString).toContain('000201010212');
    expect(tx.qrisString).toContain('PARTIATUR');
    expect(tx.qrisImageUrl).toContain('data:image/svg+xml');

    // Pastikan masa kedaluwarsa kira-kira 15 menit ke depan (toleransi 10 detik)
    const expiresAt = new Date(tx.expiresAt).getTime();
    const now = Date.now();
    const diffMinutes = (expiresAt - now) / (1000 * 60);
    expect(diffMinutes).toBeGreaterThanOrEqual(14.8);
    expect(diffMinutes).toBeLessThanOrEqual(15.2);
  });

  it('MockPaymentProvider simulates transaction status', async () => {
    const provider = new MockPaymentProvider();
    
    // Default simulated status
    const pendingStatus = await provider.getTransactionStatus('LN-261008-PENDING');
    expect(pendingStatus.status).toBe('pending');

    // Force simulation status
    provider.simulateStatus('LN-261008-PAID', 'paid');
    const paidStatus = await provider.getTransactionStatus('LN-261008-PAID');
    expect(paidStatus.status).toBe('paid');
  });

  it('MidtransPaymentProvider verifies SHA-512 webhook signature strictly (R9)', async () => {
    const serverKey = 'SB-Mid-server-TESTKEY123';
    const provider = new MidtransPaymentProvider(serverKey);

    const orderId = 'LN-261008-ABCD';
    const statusCode = '200';
    const grossAmount = '35000.00';

    // Rumus resmi Midtrans: SHA512(order_id + status_code + gross_amount + ServerKey)
    const validSignature = await hashSha512(`${orderId}${statusCode}${grossAmount}${serverKey}`);

    const isValid = await provider.verifyWebhookSignature({
      order_id: orderId,
      status_code: statusCode,
      gross_amount: grossAmount,
      signature_key: validSignature,
    });

    expect(isValid).toBe(true);

    // Tampered payload atau signature salah harus ditolak
    const isInvalid = await provider.verifyWebhookSignature({
      order_id: orderId,
      status_code: statusCode,
      gross_amount: '30000.00', // Nominal diubah pembobol
      signature_key: validSignature,
    });

    expect(isInvalid).toBe(false);
  });
});
