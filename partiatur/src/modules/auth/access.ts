import { jwtVerify, SignJWT, createRemoteJWKSet } from 'jose';
import type { AstroCookies } from 'astro';
import { isDevelopmentEnv, isLocalDevRequest } from '../shared/lib/runtime';

export const ADMIN_SESSION_COOKIE_NAME = 'admin_session';
export const ADMIN_SESSION_ISSUER = 'partiatur-admin';
const DEV_ONLY_SECRET = 'partiatur-local-dev-session-secret-do-not-use-in-prod';

export interface AdminAuthResult {
  authenticated: boolean;
  email: string;
  id?: string | number;
  error?: string;
}

function getAdminSessionKey(env?: Partial<Env>): Uint8Array | null {
  const secret = env?.USER_SESSION_SECRET?.trim();
  if (secret && secret.length >= 32) {
    return new TextEncoder().encode(secret);
  }
  // Di mode development, gunakan dev-secret jika USER_SESSION_SECRET belum disetel
  if (env?.ENV === 'development') {
    return new TextEncoder().encode(DEV_ONLY_SECRET);
  }
  return null;
}

function extractCookieValue(cookieHeader: string, name: string): string | null {
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Membuat token JWT sesi admin (HS256) berumur 7 hari.
 */
export async function createAdminSessionToken(
  admin: { id: string | number; email: string; name?: string },
  env?: Partial<Env>
): Promise<string | null> {
  const key = getAdminSessionKey(env);
  if (!key) return null;

  return await new SignJWT({
    email: admin.email,
    name: admin.name || admin.email,
    role: 'admin',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(admin.id))
    .setIssuer(ADMIN_SESSION_ISSUER)
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(key);
}

/**
 * Menyetel cookie sesi admin HttpOnly.
 */
export function setAdminSessionCookie(cookies: AstroCookies, token: string): void {
  cookies.set(ADMIN_SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60, // 7 hari
  });
}

/**
 * Menghapus cookie sesi admin saat logout.
 */
export function clearAdminSessionCookie(cookies: AstroCookies): void {
  cookies.delete(ADMIN_SESSION_COOKIE_NAME, { path: '/' });
}

// Cache JWKS instance per team domain URL
const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function getJwks(teamDomain: string) {
  const normalizedDomain = teamDomain.endsWith('/') ? teamDomain.slice(0, -1) : teamDomain;
  const certsUrl = `${normalizedDomain}/cdn-cgi/access/certs`;
  
  if (!jwksCache.has(certsUrl)) {
    jwksCache.set(certsUrl, createRemoteJWKSet(new URL(certsUrl)));
  }
  return jwksCache.get(certsUrl)!;
}

/**
 * Memvalidasi autentikasi Admin via:
 * 1. Cookie sesi HttpOnly bertanda tangan Supabase/Admin (`admin_session`)
 * 2. Header `x-admin-dev-bypass` / cookie `admin_dev_session=true` (khusus pengujian & dev mode lokal)
 * 3. Cloudflare Access JWT Assertion (khusus integrasi staging/production Zero Trust)
 */
export async function verifyAdminAuth(
  request: Request,
  env?: Partial<Env>
): Promise<AdminAuthResult> {
  const envObj = env || {};
  const cookieHeader = request.headers.get('cookie') || '';

  // 1. Cek Cookie Sesi Admin Bertanda Tangan (Admin Session Token)
  const sessionToken = extractCookieValue(cookieHeader, ADMIN_SESSION_COOKIE_NAME);
  if (sessionToken) {
    const key = getAdminSessionKey(envObj);
    if (key) {
      try {
        const { payload } = await jwtVerify(sessionToken, key, {
          issuer: ADMIN_SESSION_ISSUER,
          algorithms: ['HS256'],
        });

        if (payload.role === 'admin' && typeof payload.email === 'string') {
          return {
            authenticated: true,
            email: payload.email,
            id: payload.sub,
          };
        }
      } catch {
        // Token tidak valid atau kadaluwarsa, abaikan dan lanjut ke pemeriksaan lain
      }
    }
  }

  // 2. Dev Mode Bypass: Hanya aktif bila ENV === 'development' DAN request lokal
  // DAN membawa header x-admin-dev-bypass atau cookie admin_dev_session
  if (isLocalDevRequest(envObj, request)) {
    const devHeader = request.headers.get('x-admin-dev-bypass');
    if (devHeader === 'true' || cookieHeader.includes('admin_dev_session=true')) {
      return {
        authenticated: true,
        email: 'dev-admin@partiatur.internal',
      };
    }
  }

  // 3. Production / Staging Mode: Verifikasi Kriptografis Cloudflare Access JWT jika dikonfigurasi
  const hasCloudflareAccessConfig = Boolean(envObj.CF_ACCESS_TEAM_DOMAIN || envObj.CF_ACCESS_AUD);
  const jwt = request.headers.get('cf-access-jwt-assertion');

  if (hasCloudflareAccessConfig && !jwt && !sessionToken) {
    return {
      authenticated: false,
      email: '',
      error: 'Header Cf-Access-Jwt-Assertion tidak ditemukan',
    };
  }

  if (jwt) {
    const teamDomain = envObj.CF_ACCESS_TEAM_DOMAIN;
    const policyAud = envObj.CF_ACCESS_AUD;

    if (!teamDomain || !policyAud) {
      return {
        authenticated: false,
        email: '',
        error: 'Konfigurasi CF_ACCESS_TEAM_DOMAIN atau CF_ACCESS_AUD belum diatur di server',
      };
    }

    const normalizedTeamDomain = teamDomain.endsWith('/') ? teamDomain.slice(0, -1) : teamDomain;

    try {
      const JWKS = getJwks(normalizedTeamDomain);
      const { payload } = await jwtVerify(jwt, JWKS, {
        issuer: normalizedTeamDomain,
        audience: policyAud,
      });

      const email = String(payload.email || payload.sub || 'unknown-admin');
      return {
        authenticated: true,
        email,
      };
    } catch (err: unknown) {
      console.error('Cloudflare Access JWT verification failed:', err);
      return {
        authenticated: false,
        email: '',
        error: err instanceof Error ? err.message : 'Verifikasi token Cloudflare Access gagal',
      };
    }
  }

  return {
    authenticated: false,
    email: '',
    error: 'Sesi administrator tidak ditemukan. Silakan masuk terlebih dahulu.',
  };
}
