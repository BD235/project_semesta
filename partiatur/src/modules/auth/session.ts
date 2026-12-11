/**
 * Sesi Pengguna (cookie HttpOnly berisi JWT HS256 bertanda tangan).
 *
 * Menggantikan "login" berbasis localStorage: server kini mengetahui identitas
 * pengguna dari cookie yang tidak dapat dipalsukan maupun dibaca JavaScript.
 */

import { SignJWT, jwtVerify } from 'jose';
import type { AstroCookies } from 'astro';
import { isDevelopmentEnv } from '../shared/lib/runtime';

export const SESSION_COOKIE_NAME = 'partiatur_session';
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 hari
const SESSION_ISSUER = 'partiatur';
/** Secret khusus pengembangan lokal — TIDAK PERNAH dipakai di luar ENV=development. */
const DEV_ONLY_SECRET = 'partiatur-local-dev-session-secret-do-not-use-in-prod';

export interface UserSession {
  userId: string;
  email: string;
  name: string;
  role: string;
  provider: 'supabase' | 'local-d1';
}

interface SessionEnv {
  ENV?: string;
  USER_SESSION_SECRET?: string;
}

function getSessionKey(env: SessionEnv): Uint8Array | null {
  const secret = env.USER_SESSION_SECRET?.trim();
  if (secret && secret.length >= 32) {
    return new TextEncoder().encode(secret);
  }
  // Fail-closed: tanpa secret yang memadai, sesi hanya tersedia di development
  if (isDevelopmentEnv(env)) {
    return new TextEncoder().encode(DEV_ONLY_SECRET);
  }
  return null;
}

/** True jika server memiliki konfigurasi untuk menerbitkan sesi. */
export function isSessionConfigured(env: SessionEnv): boolean {
  return getSessionKey(env) !== null;
}

export async function setUserSession(cookies: AstroCookies, env: SessionEnv, session: UserSession): Promise<boolean> {
  const key = getSessionKey(env);
  if (!key) return false;

  const token = await new SignJWT({
    email: session.email,
    name: session.name,
    role: session.role,
    provider: session.provider,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(session.userId)
    .setIssuer(SESSION_ISSUER)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(key);

  cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    // Browser modern memperlakukan http://localhost sebagai secure context
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
  return true;
}

export async function getUserSession(cookies: AstroCookies, env: SessionEnv): Promise<UserSession | null> {
  const token = cookies.get(SESSION_COOKIE_NAME)?.value;
  const key = getSessionKey(env);
  if (!token || !key) return null;

  try {
    const { payload } = await jwtVerify(token, key, { issuer: SESSION_ISSUER, algorithms: ['HS256'] });
    if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') return null;
    return {
      userId: payload.sub,
      email: payload.email,
      name: typeof payload.name === 'string' ? payload.name : payload.email,
      role: typeof payload.role === 'string' ? payload.role : 'Pencari Partitur',
      provider: payload.provider === 'supabase' ? 'supabase' : 'local-d1',
    };
  } catch {
    return null;
  }
}

export function clearUserSession(cookies: AstroCookies): void {
  cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
}

