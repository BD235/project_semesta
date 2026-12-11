import type { APIRoute } from 'astro';
import { AdminLoginSchema } from '../../../modules/auth/auth.schema';
import { loginAdmin, logoutAdmin } from '../../../modules/auth/unified-auth.service';
import { createRateLimiter, getClientIp } from '../../../modules/shared/lib/rate-limit';
import { jsonResponse } from '../../../modules/shared/lib/runtime';
import { env } from 'cloudflare:workers';

export const prerender = false;

// Pembatasan percobaan login admin untuk mencegah serangan brute force (per IP & per Email)
const adminLoginIpLimiter = createRateLimiter({ limit: 5, windowMs: 60_000 });
const adminLoginEmailLimiter = createRateLimiter({ limit: 5, windowMs: 5 * 60_000 });

export const POST: APIRoute = async ({ request, cookies }) => {
  const runtimeEnv = env || {};
  const clientIp = getClientIp(request);

  if (!adminLoginIpLimiter.check(clientIp)) {
    return jsonResponse({ error: 'Terlalu banyak percobaan masuk admin dari perangkat ini. Silakan tunggu 1 menit.' }, 429);
  }

  try {
    let rawBody: Record<string, unknown>;
    try {
      rawBody = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ error: 'Format permintaan tidak valid (bukan JSON).' }, 400);
    }

    const parsed = AdminLoginSchema.safeParse({
      email: rawBody.email,
      password: rawBody.password,
      turnstileToken: rawBody.turnstileToken,
    });

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Email atau kata sandi administrator wajib diisi.';
      return jsonResponse({ error: firstError }, 400);
    }

    const { email, password } = parsed.data;

    if (!adminLoginEmailLimiter.check(email)) {
      return jsonResponse({ error: 'Terlalu banyak percobaan untuk akun ini. Silakan tunggu 5 menit.' }, 429);
    }

    const authContext = { cookies, request };

    // Autentikasi via Unified Auth Service (mendukung Supabase Auth & fallback database admin)
    const result = await loginAdmin(
      { email, password },
      authContext,
      runtimeEnv,
      clientIp
    );
    // #region agent log
    fetch('http://127.0.0.1:7299/ingest/ed36ad62-930f-43a9-9f04-6e7ded96d19c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'8e093b'},body:JSON.stringify({sessionId:'8e093b',runId:'pre-fix',hypothesisId:'D',location:'src/pages/api/admin/auth.ts:login',message:'loginAdmin result',data:{success:result.success,statusCode:result.statusCode||null,error:result.error||null,hasAdminEmail:Boolean(runtimeEnv.ADMIN_EMAIL),hasCfAccess:Boolean(runtimeEnv.CF_ACCESS_TEAM_DOMAIN||runtimeEnv.CF_ACCESS_AUD),envLabel:runtimeEnv.ENV||null},timestamp:Date.now()})}).catch(()=>{});
    // #endregion

    if (!result.success || !result.data) {
      return jsonResponse(
        { error: result.error || 'Email atau kata sandi administrator tidak valid.' },
        result.statusCode || 401
      );
    }

    return jsonResponse({
      success: true,
      admin: result.data,
    });
  } catch (err) {
    console.error('Admin login API error:', err);
    return jsonResponse({ error: 'Terjadi kesalahan internal saat memproses autentikasi admin.' }, 500);
  }
};

export const DELETE: APIRoute = async ({ request, cookies }) => {
  const runtimeEnv = env || {};
  await logoutAdmin({ cookies, request }, runtimeEnv);
  return jsonResponse({ success: true, message: 'Sesi administrator berhasil diakhiri.' });
};
