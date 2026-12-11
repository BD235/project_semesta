import { getSupabaseConfig, isValidEmailStrict } from './supabase';
import { verifyPassword } from './crypto';
import { getDb } from '../shared/db/client';
import { users, adminAuditLogs } from '../shared/db/schema';
import { eq } from 'drizzle-orm';

export interface AdminAuthCredentials {
  email: string;
  password: string;
  clientIp?: string;
}

export interface AdminAuthResultData {
  success: boolean;
  admin?: {
    id: string | number;
    email: string;
    name: string;
  };
  error?: string;
}

interface SupabaseUserAdminRow {
  id: string;
  email: string;
  password_hash: string | null;
  full_name: string;
  is_admin: boolean;
  role_title: string;
}

/**
 * Memvalidasi kredensial administrator terhadap database Supabase PostgreSQL (public.users)
 * dengan memeriksa status `is_admin = true` dan memverifikasi kata sandi secara aman.
 */
export async function authenticateAdmin(
  env: Partial<Env>,
  credentials: AdminAuthCredentials
): Promise<AdminAuthResultData> {
  const email = credentials.email.trim().toLowerCase();
  const password = credentials.password.trim();
  const clientIp = credentials.clientIp || '127.0.0.1';

  if (!email || !password) {
    return { success: false, error: 'Email dan kata sandi wajib diisi.' };
  }

  if (!isValidEmailStrict(email)) {
    return { success: false, error: 'Format alamat email tidak valid atau mengandung karakter terlarang.' };
  }

  const configuredAdminEmail = (env.ADMIN_EMAIL || '').trim().toLowerCase();
  const sbCfg = getSupabaseConfig(env);

  // 1. Jalur Utama: Autentikasi Menggunakan Supabase
  if (sbCfg) {
    try {
      const res = await fetch(
        `${sbCfg.url}/rest/v1/users?email=eq.${encodeURIComponent(email)}&select=id,email,password_hash,full_name,is_admin,role_title&limit=1`,
        {
          headers: {
            apikey: sbCfg.apiKey,
            Authorization: `Bearer ${sbCfg.apiKey}`,
            'Content-Type': 'application/json',
          },
          signal: AbortSignal.timeout(8000),
        }
      );

      if (!res.ok) {
        console.error(`Supabase admin fetch failed: HTTP ${res.status}`);
        return { success: false, error: 'Gagal menghubungi database Supabase.' };
      }

      const usersList = (await res.json()) as SupabaseUserAdminRow[];
      const user = usersList?.[0];

      if (!user) {
        return { success: false, error: 'Email atau kata sandi administrator tidak valid.' };
      }

      // Verifikasi hak akses admin di Supabase (kolom is_admin atau ADMIN_EMAIL)
      const hasAdminPrivilege = user.is_admin === true || (configuredAdminEmail && user.email === configuredAdminEmail);

      if (!hasAdminPrivilege) {
        // Log percobaan akses admin tidak sah untuk forensik keamanan
        try {
          await fetch(`${sbCfg.url}/rest/v1/admin_audit_logs`, {
            method: 'POST',
            headers: {
              apikey: sbCfg.apiKey,
              Authorization: `Bearer ${sbCfg.apiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              admin_email: user.email,
              action: 'UNAUTHORIZED_ADMIN_ATTEMPT',
              target_resource: 'admin_portal',
              details: 'Percobaan masuk oleh akun non-admin',
              ip_address: clientIp,
            }),
          });
        } catch {
          // non-critical
        }

        return {
          success: false,
          error: 'Akses ditolak: Akun ini tidak terdaftar sebagai administrator di Supabase.',
        };
      }

      // Verifikasi Kata Sandi
      let isPasswordValid = false;

      if (user.password_hash) {
        const check = await verifyPassword(password, user.password_hash, user.email);
        isPasswordValid = check.valid;
      } else {
        // Jika user dibuat langsung melalui Supabase Auth (password_hash kosong)
        try {
          const authRes = await fetch(`${sbCfg.url}/auth/v1/token?grant_type=password`, {
            method: 'POST',
            headers: {
              apikey: sbCfg.apiKey,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password }),
            signal: AbortSignal.timeout(8000),
          });
          isPasswordValid = authRes.ok;
        } catch {
          isPasswordValid = false;
        }
      }

      if (!isPasswordValid) {
        // Catat kegagalan sandi di log audit
        try {
          await fetch(`${sbCfg.url}/rest/v1/admin_audit_logs`, {
            method: 'POST',
            headers: {
              apikey: sbCfg.apiKey,
              Authorization: `Bearer ${sbCfg.apiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              admin_email: user.email,
              action: 'ADMIN_LOGIN_FAILED',
              target_resource: 'admin_portal',
              details: 'Kata sandi tidak cocok',
              ip_address: clientIp,
            }),
          });
        } catch {
          // non-critical
        }

        return { success: false, error: 'Email atau kata sandi administrator tidak valid.' };
      }

      // Catat aktivitas login berhasil ke Log Audit Supabase
      try {
        await fetch(`${sbCfg.url}/rest/v1/admin_audit_logs`, {
          method: 'POST',
          headers: {
            apikey: sbCfg.apiKey,
            Authorization: `Bearer ${sbCfg.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            admin_email: user.email,
            action: 'ADMIN_LOGIN',
            target_resource: 'admin_portal',
            details: 'Autentikasi admin berhasil via Supabase',
            ip_address: clientIp,
          }),
        });
      } catch (auditErr) {
        console.warn('Gagal mencatat log audit admin ke Supabase (non-kritis):', auditErr);
      }

      return {
        success: true,
        admin: {
          id: user.id,
          email: user.email,
          name: user.full_name || 'Administrator',
        },
      };
    } catch (err) {
      console.error('Admin auth Supabase error:', err);
      return { success: false, error: 'Terjadi kendala saat memvalidasi administrator ke Supabase.' };
    }
  }

  // 2. Jalur Fallback: Database D1 Lokal jika Supabase belum dikonfigurasi
  if (env.DB) {
    try {
      const db = getDb(env.DB);
      const localUsers = await db.select().from(users).where(eq(users.email, email)).limit(1);
      const localUser = localUsers[0];

      if (!localUser) {
        return { success: false, error: 'Email atau kata sandi administrator tidak valid.' };
      }

      const hasAdminPrivilege = configuredAdminEmail && localUser.email === configuredAdminEmail;
      if (!hasAdminPrivilege) {
        return {
          success: false,
          error: 'Akses ditolak: Akun ini tidak terdaftar sebagai administrator.',
        };
      }

      const check = await verifyPassword(password, localUser.passwordHash, localUser.email);
      if (!check.valid) {
        return { success: false, error: 'Email atau kata sandi administrator tidak valid.' };
      }

      try {
        await db.insert(adminAuditLogs).values({
          adminEmail: localUser.email,
          action: 'ADMIN_LOGIN',
          targetResource: 'admin_portal',
          details: 'Autentikasi admin lokal berhasil',
          ipAddress: clientIp,
        });
      } catch {
        // non-critical
      }

      return {
        success: true,
        admin: {
          id: localUser.id,
          email: localUser.email,
          name: localUser.fullName,
        },
      };
    } catch (dbErr) {
      console.error('Local admin auth error:', dbErr);
    }
  }

  return { success: false, error: 'Layanan database autentikasi admin tidak tersedia.' };
}
