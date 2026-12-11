import type { APIRoute } from 'astro';
import {
  UserLoginSchema,
  UserRegisterSchema,
} from '../../../modules/auth/auth.schema';
import {
  loginUser,
  registerUser,
  logoutUser,
} from '../../../modules/auth/unified-auth.service';
import { getUserDashboardData } from '../../../modules/auth/supabase';
import { isSessionConfigured } from '../../../modules/auth/session';
import { createRateLimiter, getClientIp } from '../../../modules/shared/lib/rate-limit';
import { jsonResponse } from '../../../modules/shared/lib/runtime';
import { env } from 'cloudflare:workers';

export const prerender = false;

// Pembatasan percobaan masuk untuk menahan brute force kata sandi (per IP & per email)
const authIpLimiter = createRateLimiter({ limit: 10, windowMs: 60_000 });
const authEmailLimiter = createRateLimiter({ limit: 5, windowMs: 5 * 60_000 });

export const POST: APIRoute = async ({ request, cookies }) => {
  const runtimeEnv = env || {};

  if (!isSessionConfigured(runtimeEnv)) {
    console.error('USER_SESSION_SECRET belum dikonfigurasi; autentikasi pengguna dinonaktifkan.');
    return jsonResponse({ error: 'Layanan akun pengguna belum dikonfigurasi.' }, 503);
  }

  const clientIp = getClientIp(request);
  if (!authIpLimiter.check(clientIp)) {
    return jsonResponse({ error: 'Terlalu banyak percobaan masuk. Silakan tunggu 1 menit.' }, 429);
  }

  try {
    let rawBody: Record<string, unknown>;
    try {
      rawBody = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ error: 'Format permintaan tidak valid (bukan JSON).' }, 400);
    }

    const mode = rawBody.mode === 'register' ? 'register' : 'login';
    const emailCandidate = typeof rawBody.email === 'string' ? rawBody.email.trim().toLowerCase() : '';

    if (emailCandidate && !authEmailLimiter.check(emailCandidate)) {
      return jsonResponse({ error: 'Terlalu banyak percobaan untuk email ini. Silakan tunggu beberapa menit.' }, 429);
    }

    const authContext = { cookies, request };

    // 1. Alur Registrasi Akun Baru
    if (mode === 'register') {
      const parsed = UserRegisterSchema.safeParse({
        email: rawBody.email,
        password: rawBody.password,
        name: rawBody.name,
        roleTitle: rawBody.role,
        parishName: rawBody.parishName,
        turnstileToken: rawBody.turnstileToken,
      });

      if (!parsed.success) {
        const firstError = parsed.error.issues[0]?.message || 'Input registrasi tidak valid.';
        // #region agent log
        fetch('http://127.0.0.1:7299/ingest/ed36ad62-930f-43a9-9f04-6e7ded96d19c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'8e093b'},body:JSON.stringify({sessionId:'8e093b',runId:'pre-fix',hypothesisId:'C',location:'src/pages/api/user/auth.ts:register-parse',message:'register schema failed',data:{firstError,issueCount:parsed.error.issues.length},timestamp:Date.now()})}).catch(()=>{});
        // #endregion
        return jsonResponse({ error: firstError }, 400);
      }

      const result = await registerUser(parsed.data, authContext, runtimeEnv);
      // #region agent log
      fetch('http://127.0.0.1:7299/ingest/ed36ad62-930f-43a9-9f04-6e7ded96d19c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'8e093b'},body:JSON.stringify({sessionId:'8e093b',runId:'pre-fix',hypothesisId:'C',location:'src/pages/api/user/auth.ts:register',message:'registerUser result',data:{success:result.success,statusCode:result.statusCode||null,error:result.error||null,hasUserId:Boolean(result.data?.id),hasSupabaseUrl:Boolean(runtimeEnv.PUBLIC_SUPABASE_URL),hasServiceKey:Boolean(runtimeEnv.SUPABASE_SERVICE_ROLE_KEY),sessionConfigured:isSessionConfigured(runtimeEnv)},timestamp:Date.now()})}).catch(()=>{});
      // #endregion

      if (!result.success || !result.data) {
        return jsonResponse(
          { error: result.error || 'Pendaftaran akun gagal.' },
          result.statusCode || 400
        );
      }

      const dashboard = await getUserDashboardData(runtimeEnv, result.data.email);
      return jsonResponse({
        success: true,
        user: result.data,
        notifications: dashboard.notifications,
        orders: dashboard.orders,
      });
    }

    // 2. Alur Masuk (Login)
    const parsed = UserLoginSchema.safeParse({
      email: rawBody.email,
      password: rawBody.password,
      turnstileToken: rawBody.turnstileToken,
    });

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Email atau kata sandi tidak valid.';
      return jsonResponse({ error: firstError }, 400);
    }

    const result = await loginUser(parsed.data, authContext, runtimeEnv);
    // #region agent log
    fetch('http://127.0.0.1:7299/ingest/ed36ad62-930f-43a9-9f04-6e7ded96d19c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'8e093b'},body:JSON.stringify({sessionId:'8e093b',runId:'pre-fix',hypothesisId:'A',location:'src/pages/api/user/auth.ts:login',message:'loginUser result',data:{success:result.success,statusCode:result.statusCode||null,error:result.error||null,hasUserId:Boolean(result.data?.id),hasSupabaseUrl:Boolean(runtimeEnv.PUBLIC_SUPABASE_URL),hasAnonKey:Boolean(runtimeEnv.PUBLIC_SUPABASE_ANON_KEY),hasServiceKey:Boolean(runtimeEnv.SUPABASE_SERVICE_ROLE_KEY),sessionConfigured:isSessionConfigured(runtimeEnv),envLabel:runtimeEnv.ENV||null},timestamp:Date.now()})}).catch(()=>{});
    // #endregion

    if (!result.success || !result.data) {
      return jsonResponse(
        { error: result.error || 'Email atau kata sandi tidak valid.' },
        result.statusCode || 401
      );
    }

    const dashboard = await getUserDashboardData(runtimeEnv, result.data.email);
    return jsonResponse({
      success: true,
      user: result.data,
      notifications: dashboard.notifications,
      orders: dashboard.orders,
    });
  } catch (err) {
    console.error('User auth error:', err);
    return jsonResponse({ error: 'Terjadi kesalahan saat memproses autentikasi pengguna.' }, 500);
  }
};

/**
 * Mengakhiri sesi pengguna: membersihkan HttpOnly cookie sesi aplikasi dan Supabase.
 */
export const DELETE: APIRoute = async ({ request, cookies }) => {
  const runtimeEnv = env || {};
  await logoutUser({ cookies, request }, runtimeEnv);
  return jsonResponse({ success: true, message: 'Sesi pengguna berhasil diakhiri.' });
};
