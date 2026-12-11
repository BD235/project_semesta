/**
 * Modul Integrasi Database Supabase (PostgreSQL REST + Auth + Storage)
 * dengan Fallback Otomatis ke Database Lokal (Cloudflare D1 SQLite)
 *
 * Jika `PUBLIC_SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` / `PUBLIC_SUPABASE_ANON_KEY`
 * telah dikonfigurasi di `.dev.vars` atau `wrangler.jsonc`, seluruh operasi user
 * dan notifikasi dijalankan ke Supabase PostgreSQL.
 * Jika belum dikonfigurasi, sistem otomatis menyimpan ke tabel `users` & `user_notifications`
 * di database SQLite lokal sehingga aplikasi tetap berjalan penuh tanpa error.
 *
 * Catatan: pesanan (orders) selalu ditulis ke D1, sehingga riwayat pesanan
 * selalu dibaca dari D1 terlepas dari mode akun pengguna.
 */

import { getDb } from '../shared/db/client';
import { users, userNotifications, orders, scores } from '../shared/db/schema';
import { eq, desc } from 'drizzle-orm';
import { hashPassword, verifyPassword } from './crypto';

export interface SupabaseConfig {
  url: string;
  apiKey: string;
}

export interface UserProfileDTO {
  id: string | number;
  email: string;
  name: string;
  role: string;
  parishName?: string | null;
  provider: 'supabase' | 'local-d1';
}

export interface UserOrderHistoryItem {
  orderCode: string;
  scoreTitle: string;
  scoreSlug: string;
  amount: number;
  paymentStatus: string;
  createdAt: string;
}

export interface UserNotificationDTO {
  id: number | string;
  title: string;
  message: string;
  linkUrl: string;
  isRead: boolean;
  createdAt: string;
}

export type AuthResult = { success: true; user: UserProfileDTO } | { success: false; error: string };

/** Panjang minimum kata sandi untuk akun BARU. */
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 256;

const SUPABASE_TIMEOUT_MS = 8_000;
const INVALID_CREDENTIALS = 'Kata sandi yang Anda masukkan tidak sesuai untuk email ini.';

export class SupabaseRequestError extends Error {
  constructor(public readonly status: number, path: string) {
    super(`Supabase REST ${status} pada ${path.split('?')[0]}`);
    this.name = 'SupabaseRequestError';
  }
}

export function getSupabaseConfig(envObj?: Partial<Env>): SupabaseConfig | null {
  const url = (envObj?.PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const apiKey = (envObj?.SUPABASE_SERVICE_ROLE_KEY || envObj?.PUBLIC_SUPABASE_ANON_KEY || '').trim();
  if (url && url.startsWith('https://') && apiKey) {
    return { url, apiKey };
  }
  return null;
}

/**
 * Pemanggilan PostgREST dengan timeout. Melempar `SupabaseRequestError` bila gagal,
 * sehingga pemanggil dapat membedakan "data kosong" dari "layanan bermasalah".
 */
async function supabaseRestFetch<T>(cfg: SupabaseConfig, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
    ...init,
    signal: AbortSignal.timeout(SUPABASE_TIMEOUT_MS),
    headers: {
      apikey: cfg.apiKey,
      Authorization: `Bearer ${cfg.apiKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    throw new SupabaseRequestError(res.status, path);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

function isUniqueViolation(err: unknown): boolean {
  if (err instanceof SupabaseRequestError) return err.status === 409;
  const msg = err instanceof Error ? `${err.message} ${String((err as { cause?: unknown }).cause ?? '')}` : '';
  return msg.includes('UNIQUE constraint failed');
}

interface NormalizedAuthInput {
  email: string;
  password: string;
  fullName: string;
  roleTitle: string;
  parishName: string | null;
  hasNewName: boolean;
  hasNewRole: boolean;
  mode?: 'login' | 'register';
}

/**
 * Validasi ketat format email untuk mencegah karakter berbahaya & PostgREST injection.
 */
export function isValidEmailStrict(email: string): boolean {
  if (!email || email.length > 254) return false;
  if (/[\r\n\0,;'"<>\\]/.test(email)) return false;
  const regex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  return regex.test(email);
}

/**
 * Sanitasi string teks untuk mencegah XSS & karakter kontrol.
 */
export function sanitizeInputText(value: unknown, maxLength = 120): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\0\r\n]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

/**
 * Masuk atau Daftar Akun Pengguna ke Database (Supabase PostgreSQL / D1 SQLite)
 */
export async function authenticateOrRegisterUser(
  envObj: Partial<Env>,
  input: {
    email: string;
    password: string;
    name?: string;
    role?: string;
    parishName?: string;
    mode?: 'login' | 'register';
  }
): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();

  if (!isValidEmailStrict(email)) {
    return { success: false, error: 'Format alamat email tidak valid atau mengandung karakter yang tidak diizinkan.' };
  }

  const fullName = sanitizeInputText(input.name, 120) || email.split('@')[0] || 'Pelayan Liturgi';
  const roleTitle = sanitizeInputText(input.role, 80) || 'Pencari Partitur';
  const parishName = input.parishName ? sanitizeInputText(input.parishName, 160) : null;

  const normalized: NormalizedAuthInput = {
    email,
    password: input.password,
    fullName,
    roleTitle,
    parishName,
    hasNewName: Boolean((input.name || '').trim()),
    hasNewRole: Boolean((input.role || '').trim()),
    mode: input.mode,
  };

  const sbCfg = getSupabaseConfig(envObj);
  if (sbCfg) {
    // Jangan pernah fallback ke D1 saat Supabase dikonfigurasi: mencegah akun ganda (split-brain)
    return authenticateWithSupabase(sbCfg, normalized);
  }

  if (!envObj.DB) {
    return { success: false, error: 'Koneksi database tidak tersedia.' };
  }
  return authenticateWithD1(envObj.DB, normalized);
}

async function authenticateWithSupabase(sbCfg: SupabaseConfig, input: NormalizedAuthInput): Promise<AuthResult> {
  interface SbUserRow {
    id: string;
    email: string;
    password_hash: string | null;
    full_name: string;
    role_title: string;
    parish_name: string | null;
  }

  const existing = await supabaseRestFetch<SbUserRow[]>(
    sbCfg,
    `users?email=eq.${encodeURIComponent(input.email)}&select=id,email,password_hash,full_name,role_title,parish_name&limit=1`
  );
  const userRow = existing?.[0];

  // 1. Validasi Mode Pendaftaran: Jika mode REGISTER dan email sudah ada, TOLAK KERAS
  if (input.mode === 'register' && userRow) {
    return {
      success: false,
      error: 'Alamat email ini sudah terdaftar. Silakan beralih ke tab Masuk atau gunakan email lain.',
    };
  }

  // 2. Validasi Mode Masuk: Jika mode LOGIN dan email belum terdaftar, TOLAK
  if (input.mode === 'login' && !userRow) {
    return {
      success: false,
      error: 'Akun dengan alamat email ini belum terdaftar. Silakan buat akun baru terlebih dahulu.',
    };
  }

  if (userRow) {
    // Akun dari Supabase Auth (tanpa password_hash lokal) TIDAK boleh diakses dengan sandi apa pun
    if (!userRow.password_hash) {
      return {
        success: false,
        error: 'Akun ini terdaftar melalui metode masuk lain. Silakan gunakan metode masuk tersebut.',
      };
    }

    const check = await verifyPassword(input.password, userRow.password_hash, input.email);
    if (!check.valid) {
      return { success: false, error: INVALID_CREDENTIALS };
    }

    const patch: Record<string, string> = {};
    if (check.needsRehash) patch.password_hash = await hashPassword(input.password);
    if (input.hasNewName) patch.full_name = input.fullName;
    if (input.hasNewRole) patch.role_title = input.roleTitle;

    if (Object.keys(patch).length > 0) {
      await supabaseRestFetch<SbUserRow[]>(sbCfg, `users?id=eq.${encodeURIComponent(userRow.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ ...patch, updated_at: new Date().toISOString() }),
      });
    }

    return {
      success: true,
      user: {
        id: userRow.id,
        email: userRow.email,
        name: input.hasNewName ? input.fullName : userRow.full_name,
        role: input.hasNewRole ? input.roleTitle : userRow.role_title,
        parishName: userRow.parish_name,
        provider: 'supabase',
      },
    };
  }

  if (input.password.length < MIN_PASSWORD_LENGTH) {
    return { success: false, error: `Kata sandi akun baru minimal ${MIN_PASSWORD_LENGTH} karakter.` };
  }

  let inserted: SbUserRow[] | null;
  try {
    inserted = await supabaseRestFetch<SbUserRow[]>(sbCfg, 'users', {
      method: 'POST',
      body: JSON.stringify({
        email: input.email,
        password_hash: await hashPassword(input.password),
        full_name: input.fullName,
        role_title: input.roleTitle,
        parish_name: input.parishName,
        is_admin: false,
      }),
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      return { success: false, error: 'Alamat email ini sudah terdaftar. Silakan beralih ke tab Masuk.' };
    }
    throw err;
  }

  const createdUser = inserted?.[0];
  if (!createdUser) {
    throw new Error('Supabase tidak mengembalikan data akun yang baru dibuat.');
  }

  await safeNotify(() =>
    supabaseRestFetch(sbCfg, 'user_notifications', {
      method: 'POST',
      body: JSON.stringify([
        {
          user_id: createdUser.id,
          title: `Selamat Datang, ${createdUser.full_name}`,
          message: 'Akun Supabase Anda telah aktif. Seluruh riwayat unduhan PDF & pesanan QRIS akan tersimpan di akun ini.',
          link_url: '/pesanan/pulihkan',
          is_read: false,
        },
      ]),
    })
  );

  return {
    success: true,
    user: {
      id: createdUser.id,
      email: createdUser.email,
      name: createdUser.full_name,
      role: createdUser.role_title,
      parishName: createdUser.parish_name,
      provider: 'supabase',
    },
  };
}

async function authenticateWithD1(d1: D1Database, input: NormalizedAuthInput): Promise<AuthResult> {
  const db = getDb(d1);
  const existingLocal = await db.select().from(users).where(eq(users.email, input.email)).limit(1);
  const u = existingLocal[0];

  // 1. Validasi Mode Pendaftaran D1: Jika mode REGISTER dan email sudah ada, TOLAK
  if (input.mode === 'register' && u) {
    return {
      success: false,
      error: 'Alamat email ini sudah terdaftar. Silakan beralih ke tab Masuk atau gunakan email lain.',
    };
  }

  // 2. Validasi Mode Masuk D1: Jika mode LOGIN dan email belum terdaftar, TOLAK
  if (input.mode === 'login' && !u) {
    return {
      success: false,
      error: 'Akun dengan alamat email ini belum terdaftar. Silakan buat akun baru terlebih dahulu.',
    };
  }

  if (u) {
    const check = await verifyPassword(input.password, u.passwordHash, input.email);
    if (!check.valid) {
      return { success: false, error: INVALID_CREDENTIALS };
    }

    const updatedName = input.hasNewName ? input.fullName : u.fullName;
    const updatedRole = input.hasNewRole ? input.roleTitle : u.roleTitle;

    if (input.hasNewName || input.hasNewRole || check.needsRehash) {
      await db
        .update(users)
        .set({
          fullName: updatedName,
          roleTitle: updatedRole,
          ...(check.needsRehash ? { passwordHash: await hashPassword(input.password) } : {}),
          updatedAt: new Date().toISOString(),
        })
        .where(eq(users.id, u.id));
    }

    return {
      success: true,
      user: {
        id: u.id,
        email: u.email,
        name: updatedName,
        role: updatedRole,
        parishName: u.parishName,
        provider: 'local-d1',
      },
    };
  }

  if (input.password.length < MIN_PASSWORD_LENGTH) {
    return { success: false, error: `Kata sandi akun baru minimal ${MIN_PASSWORD_LENGTH} karakter.` };
  }

  let newUser: typeof users.$inferSelect | undefined;
  try {
    const insertedLocal = await db
      .insert(users)
      .values({
        email: input.email,
        passwordHash: await hashPassword(input.password),
        fullName: input.fullName,
        roleTitle: input.roleTitle,
        parishName: input.parishName,
      })
      .returning();
    newUser = insertedLocal[0];
  } catch (err) {
    if (isUniqueViolation(err)) {
      return { success: false, error: 'Akun dengan email ini baru saja dibuat. Silakan coba masuk kembali.' };
    }
    throw err;
  }

  if (!newUser) {
    throw new Error('Gagal membuat akun pengguna baru di D1.');
  }

  // Tambahkan notifikasi sambutan & info riwayat transaksi untuk user baru di database
  await safeNotify(() =>
    db.insert(userNotifications).values([
      {
        userEmail: input.email,
        title: `Selamat Datang, ${input.fullName}`,
        message: 'Akun Anda telah terdaftar di database. Setiap pembelian & unduhan PDF partitur akan tercatat otomatis.',
        linkUrl: '/katalog',
        isRead: false,
      },
      {
        userEmail: input.email,
        title: 'Riwayat Transaksi & Pemulihan PDF Aktif',
        message: 'Anda dapat melihat dan mengunduh ulang seluruh partitur PDF yang pernah dibeli menggunakan email akun ini.',
        linkUrl: '/pesanan/pulihkan',
        isRead: false,
      },
    ])
  );

  return {
    success: true,
    user: {
      id: newUser.id,
      email: newUser.email,
      name: newUser.fullName,
      role: newUser.roleTitle,
      parishName: newUser.parishName,
      provider: 'local-d1',
    },
  };
}

/** Efek samping non-kritis (notifikasi) tidak boleh menggagalkan alur utama. */
async function safeNotify(task: () => Promise<unknown>): Promise<void> {
  try {
    await task();
  } catch (err) {
    console.warn('Gagal mencatat notifikasi pengguna (non-kritis):', err);
  }
}

async function getOrderHistoryFromD1(d1: D1Database | undefined, email: string): Promise<UserOrderHistoryItem[]> {
  if (!d1) return [];
  const db = getDb(d1);
  return db
    .select({
      orderCode: orders.orderCode,
      amount: orders.grossAmount,
      paymentStatus: orders.paymentStatus,
      createdAt: orders.createdAt,
      scoreTitle: scores.title,
      scoreSlug: scores.slug,
    })
    .from(orders)
    .innerJoin(scores, eq(orders.scoreId, scores.id))
    .where(eq(orders.customerEmail, email))
    .orderBy(desc(orders.id))
    .limit(10);
}

async function getNotifications(envObj: Partial<Env>, email: string): Promise<UserNotificationDTO[]> {
  const sbCfg = getSupabaseConfig(envObj);
  if (sbCfg) {
    interface SbNotifRow {
      id: number;
      title: string;
      message: string;
      link_url: string;
      is_read: boolean;
      created_at: string;
    }
    // Satu round-trip: join notifikasi melalui relasi users (inner join PostgREST)
    const rows = await supabaseRestFetch<Array<{ user_notifications: SbNotifRow[] }>>(
      sbCfg,
      `users?email=eq.${encodeURIComponent(email)}&select=user_notifications(id,title,message,link_url,is_read,created_at)` +
        `&user_notifications.order=created_at.desc&user_notifications.limit=10&limit=1`
    );
    return (rows?.[0]?.user_notifications || []).map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      linkUrl: n.link_url,
      isRead: n.is_read,
      createdAt: n.created_at,
    }));
  }

  if (!envObj.DB) return [];
  const db = getDb(envObj.DB);
  const notifRows = await db
    .select()
    .from(userNotifications)
    .where(eq(userNotifications.userEmail, email))
    .orderBy(desc(userNotifications.id))
    .limit(10);

  return notifRows.map((n) => ({
    id: n.id,
    title: n.title,
    message: n.message,
    linkUrl: n.linkUrl,
    isRead: n.isRead,
    createdAt: n.createdAt,
  }));
}

/**
 * Mengambil Notifikasi Masuk & Riwayat Transaksi Partitur Berdasarkan Email User.
 * PENTING: pemanggil wajib memastikan `emailRaw` berasal dari sesi terautentikasi.
 */
export async function getUserDashboardData(
  envObj: Partial<Env>,
  emailRaw: string
): Promise<{
  notifications: UserNotificationDTO[];
  orders: UserOrderHistoryItem[];
}> {
  const email = emailRaw.trim().toLowerCase();
  if (!email) {
    return { notifications: [], orders: [] };
  }

  // Notifikasi & riwayat pesanan independen -> jalankan paralel
  const [notifications, orderHistory] = await Promise.all([
    getNotifications(envObj, email),
    getOrderHistoryFromD1(envObj.DB, email),
  ]);

  return { notifications, orders: orderHistory };
}

/**
 * Mencatat Notifikasi Baru untuk User saat Transaksi / Unduhan PDF Berhasil.
 * Bersifat best-effort: tidak pernah melempar error ke pemanggil.
 */
export async function recordUserNotification(
  envObj: Partial<Env>,
  input: {
    userEmail: string;
    title: string;
    message: string;
    linkUrl?: string;
  }
): Promise<void> {
  const email = input.userEmail.trim().toLowerCase();
  if (!email || email.endsWith('@partiatur.internal')) return;

  await safeNotify(async () => {
    const sbCfg = getSupabaseConfig(envObj);
    if (sbCfg) {
      const sbUsers = await supabaseRestFetch<Array<{ id: string }>>(
        sbCfg,
        `users?email=eq.${encodeURIComponent(email)}&select=id&limit=1`
      );
      const sbUserId = sbUsers?.[0]?.id;
      if (sbUserId) {
        await supabaseRestFetch(sbCfg, 'user_notifications', {
          method: 'POST',
          body: JSON.stringify({
            user_id: sbUserId,
            title: input.title,
            message: input.message,
            link_url: input.linkUrl || '/pesanan/pulihkan',
            is_read: false,
          }),
        });
      }
      return;
    }

    if (envObj.DB) {
      const db = getDb(envObj.DB);
      await db.insert(userNotifications).values({
        userEmail: email,
        title: input.title,
        message: input.message,
        linkUrl: input.linkUrl || '/pesanan/pulihkan',
        isRead: false,
      });
    }
  });
}
