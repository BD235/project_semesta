import { defineMiddleware } from 'astro:middleware';
import { verifyAdminAuth } from './modules/auth/access';
import { getUserSession } from './modules/auth/session';
import { env } from 'cloudflare:workers';

function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

export const onRequest = defineMiddleware(async (context, next) => {
  const runtimeEnv = (typeof env !== 'undefined' ? env : {}) as Partial<Env>;
  const pathname = context.url.pathname;

  // 1. Route Guard: Portal Administrator (/admin/*)
  // Menjaga route admin agar hanya dapat diakses setelah autentikasi berhasil.
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    const adminAuth = await verifyAdminAuth(context.request, runtimeEnv);
    // #region agent log
    fetch('http://127.0.0.1:7299/ingest/ed36ad62-930f-43a9-9f04-6e7ded96d19c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'8e093b'},body:JSON.stringify({sessionId:'8e093b',runId:'pre-fix',hypothesisId:'D',location:'src/middleware.ts:admin-guard',message:'admin route guard',data:{pathname,authenticated:adminAuth.authenticated,error:adminAuth.error||null,hasCfAccess:Boolean(runtimeEnv.CF_ACCESS_TEAM_DOMAIN||runtimeEnv.CF_ACCESS_AUD),envLabel:runtimeEnv.ENV||null},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    if (!adminAuth.authenticated) {
      return context.redirect(`/admin/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }

  // 2. Route Guard: API Administrator (/api/admin/*)
  // Melindungi seluruh endpoint API admin kecuali endpoint login/logout (/api/admin/auth)
  if (pathname.startsWith('/api/admin') && pathname !== '/api/admin/auth') {
    const adminAuth = await verifyAdminAuth(context.request, runtimeEnv);
    if (!adminAuth.authenticated) {
      return new Response(
        JSON.stringify({
          error: adminAuth.error || 'Akses ditolak: Diperlukan sesi administrator.',
        }),
        {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }
  }

  // 3. Route Guard: Dashboard Pengguna (/dashboard/* atau /akun/* jika dilindungi)
  if (pathname.startsWith('/dashboard')) {
    const userSession = await getUserSession(context.cookies, runtimeEnv);
    if (!userSession) {
      return context.redirect(`/masuk?redirect=${encodeURIComponent(pathname)}`);
    }
  }

  // Nonce dibuat SEBELUM halaman dirender supaya bisa ditempel ke
  // <script is:inline nonce={Astro.locals.cspNonce}> / define:vars.
  const nonce = generateNonce();
  context.locals.cspNonce = nonce;

  const response = await next();

  // Security Headers for HTML responses
  if (response.headers.get('content-type')?.includes('text/html')) {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.headers.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');

    // CSP with nonce, Supabase connect-src, and CSRF protection
    // Di mode dev, Vite menyuntikkan CSS sebagai <style> inline (tanpa nonce) dan
    // script HMR inline. CSP ketat akan memblokir semuanya sehingga halaman tampil
    // tanpa styling. Jadi CSP hanya diterapkan di production.
    if (import.meta.env.DEV) {
      return response;
    }

    const csp = `
      default-src 'self';
      script-src 'self' 'nonce-${nonce}' https://challenges.cloudflare.com https://static.cloudflareinsights.com;
      style-src 'self' 'unsafe-inline';
      img-src 'self' data: blob: https://*.r2.dev https://*.r2.cloudflarestorage.com https://*.midtrans.com https://api.midtrans.com https://api.sandbox.midtrans.com;
      media-src 'none';
      frame-src 'self' https://challenges.cloudflare.com;
      connect-src 'self' https://cloudflareinsights.com https://*.supabase.co;
    `.replace(/\s+/g, ' ').trim();
    response.headers.set('Content-Security-Policy', csp);
  }

  return response;
});
