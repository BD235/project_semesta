/**
 * Supabase SSR Client Adapter untuk Astro & Cloudflare Workers — Partiatur
 * Menggunakan @supabase/ssr createServerClient dengan cookie aman (HttpOnly, Secure, SameSite=Lax).
 */

import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AstroCookies } from 'astro';

export interface AstroAuthContext {
  cookies: AstroCookies;
  request?: Request;
}

/**
 * Mengurai string cookie mentah dari HTTP header 'Cookie'
 */
function parseCookieHeader(cookieHeader: string): Array<{ name: string; value: string }> {
  if (!cookieHeader || typeof cookieHeader !== 'string') return [];
  return cookieHeader
    .split(';')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const eqIdx = item.indexOf('=');
      if (eqIdx === -1) return { name: item, value: '' };
      const name = item.slice(0, eqIdx).trim();
      const value = decodeURIComponent(item.slice(eqIdx + 1).trim());
      return { name, value };
    });
}

/**
 * Membuat Supabase Client untuk request SSR (User / Edge Runtime)
 * Menangani siklus token otomatis via cookie Set-Cookie terenkripsi dan aman.
 */
export function createAstroSupabaseClient(
  context: AstroAuthContext,
  env: Partial<Env>
): SupabaseClient | null {
  const url = (env.PUBLIC_SUPABASE_URL || '').trim();
  const anonKey = (env.PUBLIC_SUPABASE_ANON_KEY || '').trim();

  if (!url || !anonKey) {
    return null;
  }

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        const rawCookies = context.request?.headers.get('cookie') || '';
        return parseCookieHeader(rawCookies);
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          context.cookies.set(name, value, {
            ...options,
            httpOnly: true,
            secure: true,
            sameSite: 'lax',
            path: options?.path || '/',
          });
        });
      },
    },
  });
}

/**
 * Membuat Supabase Admin Client dengan Service Role Key
 * HANYA DIGUNAKAN DI SERVER-SIDE untuk operasi administratif berhak istimewa.
 * TIDAK PERNAH dikirim atau diekspos ke browser / client.
 */
export function createSupabaseAdminClient(env: Partial<Env>): SupabaseClient | null {
  const url = (env.PUBLIC_SUPABASE_URL || '').trim();
  const serviceKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!url || !serviceKey) {
    return null;
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
