import type { APIRoute } from 'astro';
import { getUserDashboardData } from '../../../modules/auth/supabase';
import { getUserSession } from '../../../modules/auth/session';
import { jsonResponse } from '../../../modules/shared/lib/runtime';
import { env } from 'cloudflare:workers';

export const prerender = false;

/**
 * Dasbor pengguna (notifikasi + riwayat pesanan).
 * Identitas HANYA diambil dari cookie sesi bertanda tangan — parameter `?email=`
 * sengaja diabaikan untuk mencegah IDOR (membaca data email orang lain).
 */
export const GET: APIRoute = async ({ cookies }) => {
  const runtimeEnv = env || {};
  const session = await getUserSession(cookies, runtimeEnv);
  // #region agent log
  fetch('http://127.0.0.1:7299/ingest/ed36ad62-930f-43a9-9f04-6e7ded96d19c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'8e093b'},body:JSON.stringify({sessionId:'8e093b',runId:'pre-fix',hypothesisId:'B',location:'src/pages/api/user/me.ts:GET',message:'getUserSession for dashboard',data:{hasSession:Boolean(session),hasCookie:Boolean(cookies.get('partiatur_session')?.value),envLabel:runtimeEnv.ENV||null},timestamp:Date.now()})}).catch(()=>{});
  // #endregion

  if (!session) {
    return jsonResponse({ error: 'Sesi tidak ditemukan atau telah berakhir.', notifications: [], orders: [] }, 401, {
      'Cache-Control': 'private, no-store',
    });
  }

  try {
    const dashboard = await getUserDashboardData(runtimeEnv, session.email);
    return jsonResponse(
      {
        success: true,
        user: {
          id: session.userId,
          email: session.email,
          name: session.name,
          role: session.role,
          provider: session.provider,
        },
        notifications: dashboard.notifications,
        orders: dashboard.orders,
      },
      200,
      { 'Cache-Control': 'private, no-store' }
    );
  } catch (err) {
    console.error('User dashboard fetch error:', err);
    return jsonResponse({ error: 'Gagal memuat dasbor pengguna.', notifications: [], orders: [] }, 500);
  }
};
