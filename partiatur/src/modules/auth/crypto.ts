/**
 * Utilitas Kriptografi LiturgiNotes
 * Memenuhi Aturan Keamanan:
 * - Token acak kriptografis minimal 128 bit (16 bytes)
 * - Simpan token dalam bentuk hash SHA-256
 * - Pembuatan kode pesanan dan kode permintaan yang unik dan aman
 */

/**
 * Menghasilkan token acak dengan entropi minimal 128 bit (16 byte), dienkode ke hex atau base64url.
 * Default: 32 bytes (256 bit) untuk keamanan ekstra.
 */
export function generateSecureToken(byteLength: number = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Menghitung hash SHA-256 dari string input.
 * Mengembalikan hex string 64 karakter.
 */
export async function hashSha256(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Menghitung hash SHA-512 (dipakai untuk Midtrans Signature verification).
 * SHA512(order_id + status_code + gross_amount + ServerKey)
 */
export async function hashSha512(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-512', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function randomHex(bytesCount: number): string {
  const bytes = new Uint8Array(bytesCount);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

/**
 * Tanggal AAMMDD dalam zona waktu WIB (UTC+7), karena runtime Workers selalu UTC.
 */
function wibDateStamp(now: Date = new Date()): string {
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const year = String(wib.getUTCFullYear()).slice(-2);
  const month = String(wib.getUTCMonth() + 1).padStart(2, '0');
  const date = String(wib.getUTCDate()).padStart(2, '0');
  return `${year}${month}${date}`;
}

/**
 * Menghasilkan kode pesanan unik sesuai PRD Bagian 3: LN-AAMMDD-XXXX (4 karakter hex acak)
 * Contoh: LN-261008-7F3A
 */
export function generateOrderCode(): string {
  return `LN-${wibDateStamp()}-${randomHex(2)}`;
}

/**
 * Menghasilkan kode permintaan jasa unik sesuai PRD Bagian 3: SRV-AAMMDD-XXXX (4 karakter hex acak)
 * Contoh: SRV-261008-B1C2
 */
export function generateRequestCode(): string {
  return `SRV-${wibDateStamp()}-${randomHex(2)}`;
}

/**
 * Perbandingan string constant-time untuk mencegah timing attack
 * (signature webhook, hash kata sandi, dsb.).
 */
export function timingSafeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  // Tetap iterasi sepanjang input terpanjang agar durasi tidak bocor dari panjang string
  const length = Math.max(aBytes.length, bBytes.length);
  let diff = aBytes.length ^ bBytes.length;
  for (let i = 0; i < length; i++) {
    diff |= (aBytes[i] ?? 0) ^ (bBytes[i] ?? 0);
  }
  return diff === 0;
}

// ---------------------------------------------------------------------------
// Hash Kata Sandi (PBKDF2-SHA256 dengan salt acak per pengguna)
// ---------------------------------------------------------------------------

/** workerd membatasi iterasi PBKDF2 maksimal 100.000. */
const PBKDF2_ITERATIONS = 100_000;
const PBKDF2_PREFIX = 'pbkdf2-sha256';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as unknown as BufferSource, iterations },
    keyMaterial,
    256
  );
  return new Uint8Array(bits);
}

/**
 * Menghasilkan hash kata sandi berformat `pbkdf2-sha256$<iterasi>$<salt b64>$<hash b64>`.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const derived = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `${PBKDF2_PREFIX}$${PBKDF2_ITERATIONS}$${bytesToBase64(salt)}$${bytesToBase64(derived)}`;
}

/**
 * Hash lama (SHA-256 deterministik) — hanya dipakai untuk memverifikasi akun lama
 * lalu meng-upgrade-nya ke PBKDF2 saat login berhasil.
 */
function legacyPasswordHash(email: string, password: string): Promise<string> {
  return hashSha256(`partiatur-auth:${email}:${password}`);
}

/**
 * Memverifikasi kata sandi terhadap hash tersimpan (PBKDF2 maupun format lama).
 * `needsRehash` bernilai true bila hash perlu di-upgrade ke format terbaru.
 */
export async function verifyPassword(
  password: string,
  storedHash: string,
  email: string
): Promise<{ valid: boolean; needsRehash: boolean }> {
  if (storedHash.startsWith(`${PBKDF2_PREFIX}$`)) {
    const [, iterationsRaw, saltB64, hashB64] = storedHash.split('$');
    const iterations = Number(iterationsRaw);
    if (!saltB64 || !hashB64 || !Number.isInteger(iterations) || iterations <= 0) {
      return { valid: false, needsRehash: false };
    }
    const derived = await pbkdf2(password, base64ToBytes(saltB64), iterations);
    const valid = timingSafeEqual(bytesToBase64(derived), hashB64);
    return { valid, needsRehash: valid && iterations < PBKDF2_ITERATIONS };
  }

  // Format lama: hex SHA-256 64 karakter
  if (/^[0-9a-f]{64}$/.test(storedHash)) {
    const valid = timingSafeEqual(await legacyPasswordHash(email, password), storedHash);
    return { valid, needsRehash: valid };
  }

  return { valid: false, needsRehash: false };
}

/**
 * Normalisasi teks untuk pencarian LIKE tanpa peka huruf besar-kecil atau tanda baca
 */
export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Hapus diakritik
    .replace(/[^a-z0-9\s]/g, ' ')    // Ganti tanda baca dengan spasi
    .replace(/\s+/g, ' ')           // Rapatkan spasi ganda
    .trim();
}
