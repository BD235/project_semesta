/**
 * Rate limiter fixed-window in-memory (per isolate Worker).
 *
 * Catatan: state hanya berlaku di satu isolate, sehingga ini adalah lapisan
 * pertahanan "best effort". Untuk penegakan global gunakan Cloudflare Rate Limiting
 * binding / Durable Object. Map dibatasi ukurannya agar tidak bocor memori.
 */

export interface RateLimiterOptions {
  /** Jumlah permintaan maksimum per jendela waktu. */
  limit: number;
  /** Panjang jendela waktu dalam milidetik. */
  windowMs: number;
  /** Batas jumlah kunci yang dilacak sebelum entri lama dibuang. */
  maxKeys?: number;
}

export interface RateLimiter {
  /** Mengembalikan true jika permintaan diizinkan. */
  check(key: string): boolean;
}

export function createRateLimiter({ limit, windowMs, maxKeys = 5_000 }: RateLimiterOptions): RateLimiter {
  const buckets = new Map<string, { count: number; resetAt: number }>();

  function evict(now: number): void {
    for (const [key, entry] of buckets) {
      if (now > entry.resetAt) buckets.delete(key);
    }
    // Jika masih penuh, buang entri tertua (urutan penyisipan Map)
    while (buckets.size >= maxKeys) {
      const oldest = buckets.keys().next().value;
      if (oldest === undefined) break;
      buckets.delete(oldest);
    }
  }

  return {
    check(key: string): boolean {
      const now = Date.now();
      const entry = buckets.get(key);

      if (!entry || now > entry.resetAt) {
        if (!entry && buckets.size >= maxKeys) evict(now);
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        return true;
      }

      if (entry.count >= limit) return false;
      entry.count++;
      return true;
    },
  };
}

/** Mengambil IP klien dari header Cloudflare. */
export function getClientIp(request: Request): string {
  return request.headers.get('cf-connecting-ip') || '127.0.0.1';
}

