/**
 * Helper lingkungan runtime & respons HTTP bersama.
 */

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

/** True hanya jika ENV secara eksplisit 'development' (fail-closed). */
export function isDevelopmentEnv(env: { ENV?: string } | undefined | null): boolean {
  return env?.ENV === 'development';
}

/**
 * True jika request ditujukan ke host lokal/privat (localhost, *.localhost, *.internal).
 * Dipakai sebagai lapisan pertahanan kedua untuk fitur khusus dev, agar Worker yang
 * tidak sengaja ter-deploy dengan ENV=development tetap tidak membuka bypass ke publik.
 */
export function isLocalRequest(request: Request): boolean {
  try {
    const { hostname } = new URL(request.url);
    return (
      LOCAL_HOSTNAMES.has(hostname) ||
      hostname.endsWith('.localhost') ||
      hostname.endsWith('.internal')
    );
  } catch {
    return false;
  }
}

/** Fitur khusus pengembangan hanya aktif bila ENV=development DAN request lokal. */
export function isLocalDevRequest(env: { ENV?: string } | undefined | null, request: Request): boolean {
  return isDevelopmentEnv(env) && isLocalRequest(request);
}

/** URL situs publik untuk tautan email (fallback ke origin request). */
export function resolveSiteUrl(env: { PUBLIC_SITE_URL?: string } | undefined | null, fallbackOrigin: string): string {
  return (env?.PUBLIC_SITE_URL || fallbackOrigin).replace(/\/+$/, '');
}

/** Respons JSON standar. */
export function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

