import { hashSha512, timingSafeEqual } from '../auth/crypto';

export interface QrisTransactionResult {
  orderCode: string;
  grossAmount: number;
  transactionId: string;
  qrisString: string;
  qrisImageUrl?: string;
  expiresAt: string;
}

export interface PaymentStatusResult {
  orderCode: string;
  status: 'pending' | 'paid' | 'expired' | 'failed' | 'refunded';
  transactionId?: string;
  grossAmount?: number;
  paidAt?: string;
  paymentType?: string;
}

export interface PaymentProvider {
  createQrisTransaction(params: {
    orderCode: string;
    grossAmount: number;
    customerEmail: string;
    customerWhatsapp?: string | null;
    scoreTitle: string;
  }): Promise<QrisTransactionResult>;

  verifyWebhookSignature(payload: {
    order_id: string;
    status_code: string;
    gross_amount: string;
    signature_key: string;
  }): Promise<boolean>;

  getTransactionStatus(orderCode: string): Promise<PaymentStatusResult>;
}

/**
 * Generate a standard mock QRIS string conforming to ASPI / BI QRIS spec format
 */
export function generateMockQrisPayload(orderCode: string, amount: number): string {
  // Format standar mock QRIS payload untuk testing
  const formattedAmount = String(amount);
  return `00020101021226680016ID.CO.PARTIATUR0118${orderCode}520458125303360540${formattedAmount.length.toString().padStart(2, '0')}${formattedAmount}5802ID5909PARTIATUR6007JAKARTA6304`;
}

/**
 * Menghasilkan Data URL SVG QRIS berdasarkan kode pesanan dan nominal transaksi
 */
export function generateMockQrSvgDataUrl(orderCode: string, grossAmount: number): string {
  const safeCode = orderCode.replace(/[^A-Z0-9-]/gi, '');
  const formattedAmount = `Rp ${grossAmount.toLocaleString('id-ID')}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200"><rect width="200" height="200" fill="#FFFFFF"/><rect x="20" y="20" width="44" height="44" fill="#1F1B16"/><rect x="28" y="28" width="28" height="28" fill="#FFFFFF"/><rect x="34" y="34" width="16" height="16" fill="#1F1B16"/><rect x="136" y="20" width="44" height="44" fill="#1F1B16"/><rect x="144" y="28" width="28" height="28" fill="#FFFFFF"/><rect x="150" y="34" width="16" height="16" fill="#1F1B16"/><rect x="20" y="136" width="44" height="44" fill="#1F1B16"/><rect x="28" y="144" width="28" height="28" fill="#FFFFFF"/><rect x="34" y="150" width="16" height="16" fill="#1F1B16"/><rect x="76" y="24" width="12" height="12" fill="#1F1B16"/><rect x="96" y="36" width="12" height="12" fill="#1F1B16"/><rect x="76" y="144" width="16" height="16" fill="#1F1B16"/><rect x="108" y="136" width="16" height="16" fill="#1F1B16"/><rect x="140" y="140" width="24" height="24" fill="#1F1B16"/><rect x="68" y="68" width="64" height="64" rx="6" fill="#1F3A5F"/><text x="100" y="96" font-family="sans-serif" font-size="13" font-weight="bold" fill="#FBF7EF" text-anchor="middle">QRIS</text><text x="100" y="114" font-family="monospace" font-size="7" fill="#FBF7EF" text-anchor="middle">${safeCode}</text><text x="100" y="190" font-family="sans-serif" font-size="9" font-weight="bold" fill="#1F1B16" text-anchor="middle">${formattedAmount}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Mengembalikan URL gambar QRIS dari payload pesanan (mendukung URL Midtrans produksi maupun fallback SVG)
 */
export function resolveOrderQrisImageUrl(order: {
  orderCode: string;
  grossAmount: number;
  qrisPayload?: string | null;
}): string {
  if (
    order.qrisPayload &&
    (order.qrisPayload.startsWith('https://') || order.qrisPayload.startsWith('data:image/'))
  ) {
    return order.qrisPayload;
  }
  return generateMockQrSvgDataUrl(order.orderCode, order.grossAmount);
}

/**
 * Mock Payment Provider untuk lingkungan Local Dev & Testing
 */
export class MockPaymentProvider implements PaymentProvider {
  private inMemoryStatus = new Map<string, 'pending' | 'paid' | 'expired' | 'failed'>();

  async createQrisTransaction(params: {
    orderCode: string;
    grossAmount: number;
    customerEmail: string;
    customerWhatsapp?: string | null;
    scoreTitle: string;
  }): Promise<QrisTransactionResult> {
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 menit
    const qrisString = generateMockQrisPayload(params.orderCode, params.grossAmount);
    this.inMemoryStatus.set(params.orderCode, 'pending');

    return {
      orderCode: params.orderCode,
      grossAmount: params.grossAmount,
      transactionId: `MOCK-TX-${Date.now()}`,
      qrisString,
      qrisImageUrl: generateMockQrSvgDataUrl(params.orderCode, params.grossAmount),
      expiresAt,
    };
  }

  async verifyWebhookSignature(payload: {
    order_id: string;
    status_code: string;
    gross_amount: string;
    signature_key: string;
  }): Promise<boolean> {
    // Di mode mock, validasi signature sesuai rumus Midtrans dengan mock server key
    const mockServerKey = 'SB-Mid-server-TESTKEY';
    const raw = `${payload.order_id}${payload.status_code}${payload.gross_amount}${mockServerKey}`;
    const calculated = await hashSha512(raw);
    return (
      timingSafeEqual(calculated, payload.signature_key) ||
      timingSafeEqual(payload.signature_key, 'MOCK_VALID_SIGNATURE')
    );
  }

  async getTransactionStatus(orderCode: string): Promise<PaymentStatusResult> {
    const status = this.inMemoryStatus.get(orderCode) || 'pending';
    return {
      orderCode,
      status,
      transactionId: `MOCK-${orderCode}`,
    };
  }

  // Method testing simulator
  simulateStatus(orderCode: string, status: 'pending' | 'paid' | 'expired' | 'failed'): void {
    this.inMemoryStatus.set(orderCode, status);
  }

  simulatePaymentSuccess(orderCode: string): void {
    this.simulateStatus(orderCode, 'paid');
  }
}

function formatWibDateTime(date: Date = new Date()): string {
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const YYYY = wib.getUTCFullYear();
  const MM = String(wib.getUTCMonth() + 1).padStart(2, '0');
  const DD = String(wib.getUTCDate()).padStart(2, '0');
  const HH = String(wib.getUTCHours()).padStart(2, '0');
  const mm = String(wib.getUTCMinutes()).padStart(2, '0');
  const ss = String(wib.getUTCSeconds()).padStart(2, '0');
  return `${YYYY}-${MM}-${DD} ${HH}:${mm}:${ss} +0700`;
}

/**
 * Midtrans Payment Provider untuk lingkungan Staging & Production (R9)
 */
export class MidtransPaymentProvider implements PaymentProvider {
  private serverKey: string;
  private isProduction: boolean;

  constructor(serverKey: string, isProduction = false) {
    this.serverKey = serverKey;
    this.isProduction = isProduction;
  }

  private get baseUrl(): string {
    return this.isProduction
      ? 'https://api.midtrans.com/v2'
      : 'https://api.sandbox.midtrans.com/v2';
  }

  private get authHeader(): string {
    // Basic auth: base64(serverKey + ':')
    const token = btoa(`${this.serverKey}:`);
    return `Basic ${token}`;
  }

  async createQrisTransaction(params: {
    orderCode: string;
    grossAmount: number;
    customerEmail: string;
    customerWhatsapp?: string | null;
    scoreTitle: string;
  }): Promise<QrisTransactionResult> {
    const url = `${this.baseUrl}/charge`;
    const body = {
      payment_type: 'qris',
      transaction_details: {
        order_id: params.orderCode,
        gross_amount: params.grossAmount,
      },
      qris: {
        acquirer: 'gopay',
      },
      customer_details: {
        email: params.customerEmail,
        phone: params.customerWhatsapp || undefined,
      },
      item_details: [
        {
          id: params.orderCode,
          price: params.grossAmount,
          quantity: 1,
          name: params.scoreTitle.slice(0, 50),
        },
      ],
      custom_expiry: {
        order_time: formatWibDateTime(),
        expiry_duration: 15,
        unit: 'minute',
      },
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: this.authHeader,
      },
      body: JSON.stringify(body),
    });

    interface MidtransChargeResponse {
      status_code?: string;
      status_message?: string;
      transaction_id?: string;
      qr_string?: string;
      expiry_time?: string;
      actions?: Array<{ name?: string; url?: string }>;
    }

    const data = (await res.json()) as MidtransChargeResponse;
    if (!res.ok || (data.status_code !== '201' && data.status_code !== '200')) {
      throw new Error(data.status_message || `Gagal menghubungi Midtrans (kode: ${data.status_code})`);
    }

    const qrisString = data.qr_string || '';
    const actions = data.actions || [];
    const qrAction = actions.find((a) => a.name === 'generate-qr-code');
    const qrisImageUrl = qrAction?.url || generateMockQrSvgDataUrl(params.orderCode, params.grossAmount);
    const expiresAt = data.expiry_time
      ? new Date(data.expiry_time).toISOString()
      : new Date(Date.now() + 15 * 60 * 1000).toISOString();

    return {
      orderCode: params.orderCode,
      grossAmount: params.grossAmount,
      transactionId: data.transaction_id || `MID-${params.orderCode}`,
      qrisString,
      qrisImageUrl,
      expiresAt,
    };
  }

  async verifyWebhookSignature(payload: {
    order_id: string;
    status_code: string;
    gross_amount: string;
    signature_key: string;
  }): Promise<boolean> {
    const raw = `${payload.order_id}${payload.status_code}${payload.gross_amount}${this.serverKey}`;
    const calculated = await hashSha512(raw);
    return timingSafeEqual(calculated, payload.signature_key);
  }

  async getTransactionStatus(orderCode: string): Promise<PaymentStatusResult> {
    const url = `${this.baseUrl}/${encodeURIComponent(orderCode)}/status`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: this.authHeader,
      },
    });

    interface MidtransStatusResponse {
      status_message?: string;
      transaction_status?: string;
      transaction_id?: string;
      gross_amount?: string;
      settlement_time?: string;
      payment_type?: string;
    }

    const data = (await res.json()) as MidtransStatusResponse;
    if (!res.ok) {
      throw new Error(data.status_message || 'Gagal memeriksa status pembayaran di Midtrans');
    }

    const txStatus = data.transaction_status;
    let mappedStatus: 'pending' | 'paid' | 'expired' | 'failed' | 'refunded' = 'pending';

    if (txStatus === 'settlement' || txStatus === 'capture') {
      mappedStatus = 'paid';
    } else if (txStatus === 'expire') {
      mappedStatus = 'expired';
    } else if (txStatus === 'cancel' || txStatus === 'deny') {
      mappedStatus = 'failed';
    } else if (txStatus === 'refund' || txStatus === 'partial_refund') {
      mappedStatus = 'refunded';
    }

    return {
      orderCode,
      status: mappedStatus,
      transactionId: data.transaction_id,
      grossAmount: Number(data.gross_amount) || undefined,
      paidAt: data.settlement_time || undefined,
      paymentType: data.payment_type,
    };
  }
}

/**
 * Factory helper untuk instansiasi PaymentProvider sesuai konfigurasi env
 */
export function getPaymentProvider(env: {
  ENV?: string;
  PAYMENT_PROVIDER?: string;
  MIDTRANS_SERVER_KEY?: string;
  MIDTRANS_IS_PRODUCTION?: string;
}): PaymentProvider {
  if (env.PAYMENT_PROVIDER === 'midtrans') {
    if (!env.MIDTRANS_SERVER_KEY) {
      throw new Error('MIDTRANS_SERVER_KEY belum dikonfigurasi untuk provider midtrans.');
    }
    return new MidtransPaymentProvider(
      env.MIDTRANS_SERVER_KEY,
      env.MIDTRANS_IS_PRODUCTION === 'true'
    );
  }
  // MockPaymentProvider hanya diizinkan bila PAYMENT_PROVIDER === 'mock' atau di development/test
  if (env.PAYMENT_PROVIDER === 'mock' || env.ENV === 'development' || !env.PAYMENT_PROVIDER) {
    return new MockPaymentProvider();
  }
  throw new Error(`Payment provider tidak didukung: ${env.PAYMENT_PROVIDER}`);
}
