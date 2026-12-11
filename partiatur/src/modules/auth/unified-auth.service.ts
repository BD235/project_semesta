/**
 * Layanan Autentikasi Terpadu (Unified Auth Service) — Partiatur
 * Mengorkestrasi autentikasi untuk Pengguna (User) dan Pengelola (Admin)
 * dengan dukungan Supabase Auth modern (@supabase/ssr), migrasi transparan akun legacy,
 * session berbasis HttpOnly cookies, dan audit logging forensik.
 */

import { createAstroSupabaseClient, createSupabaseAdminClient, type AstroAuthContext } from './supabase-ssr';
import { createAdminSessionToken, setAdminSessionCookie, clearAdminSessionCookie, verifyAdminAuth, type AdminAuthResult } from './access';
import { setUserSession, clearUserSession, getUserSession, type UserSession } from './session';
import { verifyPassword, hashPassword } from './crypto';
import type { UserLoginInput, UserRegisterInput, AdminLoginInput } from './auth.schema';

export interface AuthOperationResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode?: number;
}

export interface AuthenticatedUserPayload {
  id: string;
  email: string;
  name: string;
  role: string;
  parishName?: string;
  isAdmin: boolean;
}

const GENERIC_AUTH_ERROR = 'Email atau kata sandi tidak valid.';

/**
 * Mencatat aktivitas login dan insiden keamanan ke tabel public.admin_audit_logs
 */
async function recordAuditLog(
  env: Partial<Env>,
  entry: {
    adminEmail: string;
    action: string;
    targetResource: string;
    details: string;
    ipAddress?: string;
  }
): Promise<void> {
  try {
    const adminClient = createSupabaseAdminClient(env);
    if (!adminClient) return;

    await adminClient.from('admin_audit_logs').insert({
      admin_email: entry.adminEmail,
      action: entry.action,
      target_resource: entry.targetResource,
      details: entry.details,
      ip_address: entry.ipAddress || '127.0.0.1',
    });
  } catch (err) {
    console.warn('Gagal mencatat log audit Supabase:', err);
  }
}

/**
 * 1. Autentikasi Pengguna Umum (User Login)
 * Mendukung autentikasi via Supabase Auth dan fallback/migrasi transparan dari public.users
 */
export async function loginUser(
  credentials: UserLoginInput,
  context: AstroAuthContext,
  env: Partial<Env>
): Promise<AuthOperationResult<AuthenticatedUserPayload>> {
  const email = credentials.email.trim().toLowerCase();
  const password = credentials.password;

  const adminClient = createSupabaseAdminClient(env);
  const userClient = createAstroSupabaseClient(context, env);
  // #region agent log
  fetch('http://127.0.0.1:7299/ingest/ed36ad62-930f-43a9-9f04-6e7ded96d19c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'8e093b'},body:JSON.stringify({sessionId:'8e093b',runId:'pre-fix',hypothesisId:'E',location:'src/modules/auth/unified-auth.service.ts:loginUser:entry',message:'loginUser clients',data:{hasUserClient:Boolean(userClient),hasAdminClient:Boolean(adminClient)},timestamp:Date.now()})}).catch(()=>{});
  // #endregion

  // 1. Coba Autentikasi via Supabase Auth (@supabase/ssr)
  if (userClient) {
    try {
      const { data: authData, error: authError } = await userClient.auth.signInWithPassword({
        email,
        password,
      });
      // #region agent log
      fetch('http://127.0.0.1:7299/ingest/ed36ad62-930f-43a9-9f04-6e7ded96d19c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'8e093b'},body:JSON.stringify({sessionId:'8e093b',runId:'pre-fix',hypothesisId:'A',location:'src/modules/auth/unified-auth.service.ts:loginUser:supabase',message:'supabase signInWithPassword',data:{hasUser:Boolean(authData?.user),authErrorStatus:(authError as {status?:number}|null)?.status||null,authErrorMessage:authError?.message||null},timestamp:Date.now()})}).catch(()=>{});
      // #endregion

      if (!authError && authData.user) {
        const authUser = authData.user;
        let profileName = authUser.user_metadata?.full_name || email.split('@')[0];
        let roleTitle = authUser.user_metadata?.role_title || 'Pencari Partitur';
        let parishName = authUser.user_metadata?.parish_name || '';
        let isAdmin = false;

        // Ambil data profil dari public.users
        if (adminClient) {
          const { data: profile } = await adminClient
            .from('users')
            .select('full_name, role_title, parish_name, is_admin')
            .or(`auth_user_id.eq.${authUser.id},email.eq.${email}`)
            .maybeSingle();

          if (profile) {
            if (profile.full_name) profileName = profile.full_name;
            if (profile.role_title) roleTitle = profile.role_title;
            if (profile.parish_name) parishName = profile.parish_name;
            isAdmin = Boolean(profile.is_admin);
          }
        }

        // Simpan sesi terenkripsi ke cookie HttpOnly
          const sessionSet = await setUserSession(context.cookies, env, {
          userId: authUser.id,
          email: authUser.email || email,
          name: profileName,
          role: roleTitle,
          provider: 'supabase',
        });
        // #region agent log
        fetch('http://127.0.0.1:7299/ingest/ed36ad62-930f-43a9-9f04-6e7ded96d19c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'8e093b'},body:JSON.stringify({sessionId:'8e093b',runId:'pre-fix',hypothesisId:'B',location:'src/modules/auth/unified-auth.service.ts:loginUser:setSession',message:'setUserSession after supabase login',data:{sessionSet,hasProfileName:Boolean(profileName),isAdmin},timestamp:Date.now()})}).catch(()=>{});
        // #endregion

        return {
          success: true,
          data: {
            id: authUser.id,
            email: authUser.email || email,
            name: profileName,
            role: roleTitle,
            parishName,
            isAdmin,
          },
        };
      }
    } catch {
      // Lanjut ke pemeriksaan tabel legacy jika Supabase Auth belum memiliki akun ini
    }
  }

  // 2. Jalur Migrasi Transparan: Periksa tabel public.users (Password Hash PBKDF2/SHA-256)
  if (adminClient) {
    try {
      const { data: legacyUser } = await adminClient
        .from('users')
        .select('id, email, password_hash, full_name, role_title, parish_name, is_admin, auth_user_id')
        .eq('email', email)
        .maybeSingle();

      if (legacyUser && legacyUser.password_hash) {
        const check = await verifyPassword(password, legacyUser.password_hash, legacyUser.email);
        if (check.valid) {
          let authUserId = legacyUser.auth_user_id;

          // Migrasikan user ke Supabase Auth (auth.users) secara otomatis di latar belakang
          try {
            const { data: newAuthUser } = await adminClient.auth.admin.createUser({
              email,
              password,
              email_confirm: true,
              user_metadata: {
                full_name: legacyUser.full_name,
                role_title: legacyUser.role_title,
                parish_name: legacyUser.parish_name || '',
              },
            });

            if (newAuthUser?.user) {
              authUserId = newAuthUser.user.id;
              await adminClient
                .from('users')
                .update({ auth_user_id: authUserId, updated_at: new Date().toISOString() })
                .eq('id', legacyUser.id);
            }
          } catch {
            // Abaikan jika akun auth.users sudah ada atau terhambat
          }

          // Tetapkan cookie sesi HttpOnly
          await setUserSession(context.cookies, env, {
            userId: authUserId || legacyUser.id,
            email: legacyUser.email,
            name: legacyUser.full_name,
            role: legacyUser.role_title,
            provider: 'supabase',
          });

          return {
            success: true,
            data: {
              id: authUserId || legacyUser.id,
              email: legacyUser.email,
              name: legacyUser.full_name,
              role: legacyUser.role_title,
              parishName: legacyUser.parish_name || '',
              isAdmin: Boolean(legacyUser.is_admin),
            },
          };
        }
      }
    } catch (e) {
      console.error('Pemeriksaan akun legacy gagal:', e);
    }
  }

  return {
    success: false,
    error: GENERIC_AUTH_ERROR,
    statusCode: 401,
  };
}

/**
 * 2. Registrasi Pengguna Baru (User Register)
 * Mendaftarkan akun ke Supabase Auth dengan email_confirm=true dan membuat profil di public.users
 */
export async function registerUser(
  data: UserRegisterInput,
  context: AstroAuthContext,
  env: Partial<Env>
): Promise<AuthOperationResult<AuthenticatedUserPayload>> {
  const email = data.email.trim().toLowerCase();
  const password = data.password;

  const adminClient = createSupabaseAdminClient(env);
  if (!adminClient) {
    return {
      success: false,
      error: 'Layanan autentikasi database belum dikonfigurasi di server.',
      statusCode: 503,
    };
  }

  // 1. Cek apakah email sudah terdaftar di public.users
  const { data: existingUser } = await adminClient
    .from('users')
    .select('id, email')
    .eq('email', email)
    .maybeSingle();

  if (existingUser) {
    return {
      success: false,
      error: 'Alamat email ini sudah terdaftar. Silakan beralih ke tab Masuk menggunakan kata sandi Anda.',
      statusCode: 409,
    };
  }

  // 2. Buat akun di Supabase Auth (langsung terkonfirmasi agar user bisa langsung menggunakan aplikasi)
  let authUserId: string | null = null;
  try {
    const { data: createdAuth, error: createAuthErr } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: data.name,
        role_title: data.roleTitle || 'Pencari Partitur',
        parish_name: data.parishName || '',
      },
    });

    if (createAuthErr) {
      const msg = createAuthErr.message.toLowerCase();
      if (msg.includes('already registered') || msg.includes('user already exists')) {
        return {
          success: false,
          error: 'Alamat email ini sudah terdaftar. Silakan beralih ke tab Masuk.',
          statusCode: 409,
        };
      }
      return {
        success: false,
        error: createAuthErr.message || 'Pendaftaran gagal diproses.',
        statusCode: 400,
      };
    }

    if (createdAuth?.user) {
      authUserId = createdAuth.user.id;
    }
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Gagal membuat akun di layanan otentikasi.',
      statusCode: 500,
    };
  }

  // 3. Pastikan data profil tersimpan di public.users
  const pwdHash = await hashPassword(password);
  let finalUserId = authUserId || crypto.randomUUID();

  try {
    const { data: insertedUser, error: insertErr } = await adminClient
      .from('users')
      .upsert(
        {
          auth_user_id: authUserId,
          email,
          password_hash: pwdHash,
          full_name: data.name,
          role_title: data.roleTitle || 'Pencari Partitur',
          parish_name: data.parishName || '',
          is_admin: false,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'email' }
      )
      .select('id')
      .single();

    if (!insertErr && insertedUser) {
      finalUserId = insertedUser.id;
    }
  } catch {
    // Non-kritis jika trigger handle_new_auth_user sudah memasukkannya
  }

  // 4. Kirim notifikasi sambutan ke akun baru
  try {
    await adminClient.from('user_notifications').insert({
      user_id: finalUserId,
      title: `Selamat Datang, ${data.name}`,
      message: 'Akun Partiatur Anda telah aktif. Seluruh riwayat unduhan PDF & pesanan partitur tersimpan di akun ini.',
      link_url: '/pesanan/pulihkan',
      is_read: false,
    });
  } catch {
    // non-blocking
  }

  // 5. Terbitkan sesi HttpOnly langsung ke browser
  await setUserSession(context.cookies, env, {
    userId: authUserId || finalUserId,
    email,
    name: data.name,
    role: data.roleTitle || 'Pencari Partitur',
    provider: 'supabase',
  });

  return {
    success: true,
    data: {
      id: authUserId || finalUserId,
      email,
      name: data.name,
      role: data.roleTitle || 'Pencari Partitur',
      parishName: data.parishName,
      isAdmin: false,
    },
  };
}

/**
 * 3. Autentikasi Pengelola / Administrator (Admin Login)
 * Memverifikasi kata sandi + memeriksa hak akses is_admin secara ketat.
 */
export async function loginAdmin(
  credentials: AdminLoginInput,
  context: AstroAuthContext,
  env: Partial<Env>,
  clientIp = '127.0.0.1'
): Promise<AuthOperationResult<{ id: string; email: string; name: string }>> {
  const email = credentials.email.trim().toLowerCase();
  const password = credentials.password;

  const adminClient = createSupabaseAdminClient(env);
  const userClient = createAstroSupabaseClient(context, env);

  const configuredAdminEmail = (env.ADMIN_EMAIL || '').trim().toLowerCase();
  let adminRecord: { id: string; email: string; name: string } | null = null;
  let isPasswordValid = false;

  // 1. Coba verifikasi via Supabase Auth (auth.users)
  if (userClient) {
    try {
      const { data: authData, error: authError } = await userClient.auth.signInWithPassword({
        email,
        password,
      });
      // #region agent log
      fetch('http://127.0.0.1:7299/ingest/ed36ad62-930f-43a9-9f04-6e7ded96d19c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'8e093b'},body:JSON.stringify({sessionId:'8e093b',runId:'pre-fix',hypothesisId:'D',location:'src/modules/auth/unified-auth.service.ts:loginAdmin:supabase',message:'admin supabase signIn',data:{hasUser:Boolean(authData?.user),authErrorStatus:(authError as {status?:number}|null)?.status||null,authErrorMessage:authError?.message||null,appRole:authData?.user?.app_metadata?.role||null},timestamp:Date.now()})}).catch(()=>{});
      // #endregion

      if (!authError && authData.user) {
        const authUser = authData.user;
        const isClaimAdmin = authUser.app_metadata?.role === 'admin';
        const isEmailMatch = configuredAdminEmail !== '' && email === configuredAdminEmail;

        let hasPrivilege = isClaimAdmin || isEmailMatch;

        if (!hasPrivilege && adminClient) {
          const { data: userRow } = await adminClient
            .from('users')
            .select('is_admin, full_name')
            .or(`auth_user_id.eq.${authUser.id},email.eq.${email}`)
            .maybeSingle();

          if (userRow?.is_admin === true) {
            hasPrivilege = true;
          }
        }

        if (hasPrivilege) {
          adminRecord = {
            id: authUser.id,
            email: authUser.email || email,
            name: authUser.user_metadata?.full_name || 'Administrator',
          };
          isPasswordValid = true;
        } else {
          // Bukan admin: batalkan sesi seketika
          await userClient.auth.signOut();
          await recordAuditLog(env, {
            adminEmail: email,
            action: 'UNAUTHORIZED_ADMIN_ATTEMPT',
            targetResource: 'admin_portal',
            details: 'Percobaan login portal admin oleh akun non-admin',
            ipAddress: clientIp,
          });

          return {
            success: false,
            error: 'Akses ditolak: Akun ini tidak terdaftar sebagai administrator.',
            statusCode: 403,
          };
        }
      }
    } catch {
      // Lanjut ke pemeriksaan database public.users
    }
  }

  // 2. Jalur Pemeriksaan Database public.users (Password Hash PBKDF2)
  if (!adminRecord && adminClient) {
    try {
      const { data: userRow } = await adminClient
        .from('users')
        .select('id, email, password_hash, full_name, is_admin, auth_user_id')
        .eq('email', email)
        .maybeSingle();

      if (userRow) {
        const isPrivileged = userRow.is_admin === true || (configuredAdminEmail !== '' && userRow.email === configuredAdminEmail);
        // #region agent log
        fetch('http://127.0.0.1:7299/ingest/ed36ad62-930f-43a9-9f04-6e7ded96d19c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'8e093b'},body:JSON.stringify({sessionId:'8e093b',runId:'pre-fix',hypothesisId:'D',location:'src/modules/auth/unified-auth.service.ts:loginAdmin:legacy',message:'admin public.users row',data:{foundRow:true,isAdminCol:Boolean(userRow.is_admin),isPrivileged,hasPasswordHash:Boolean(userRow.password_hash),hasAuthUserId:Boolean(userRow.auth_user_id)},timestamp:Date.now()})}).catch(()=>{});
        // #endregion

        if (!isPrivileged) {
          await recordAuditLog(env, {
            adminEmail: email,
            action: 'UNAUTHORIZED_ADMIN_ATTEMPT',
            targetResource: 'admin_portal',
            details: 'Percobaan login admin oleh akun non-admin',
            ipAddress: clientIp,
          });

          return {
            success: false,
            error: 'Akses ditolak: Akun ini tidak terdaftar sebagai administrator.',
            statusCode: 403,
          };
        }

        if (userRow.password_hash) {
          const check = await verifyPassword(password, userRow.password_hash, userRow.email);
          if (check.valid) {
            isPasswordValid = true;
            adminRecord = {
              id: userRow.auth_user_id || userRow.id,
              email: userRow.email,
              name: userRow.full_name || 'Administrator',
            };

            // Migrasikan otomatis ke auth.users dengan peran admin
            try {
              const { data: migratedAuth } = await adminClient.auth.admin.createUser({
                email,
                password,
                email_confirm: true,
                app_metadata: { role: 'admin' },
                user_metadata: { full_name: userRow.full_name },
              });
              if (migratedAuth?.user) {
                await adminClient
                  .from('users')
                  .update({ auth_user_id: migratedAuth.user.id })
                  .eq('id', userRow.id);
              }
            } catch {
              // Abaikan jika sudah ada
            }
          }
        }
      } else {
        // #region agent log
        fetch('http://127.0.0.1:7299/ingest/ed36ad62-930f-43a9-9f04-6e7ded96d19c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'8e093b'},body:JSON.stringify({sessionId:'8e093b',runId:'pre-fix',hypothesisId:'D',location:'src/modules/auth/unified-auth.service.ts:loginAdmin:legacy',message:'admin public.users row',data:{foundRow:false},timestamp:Date.now()})}).catch(()=>{});
        // #endregion
      }
    } catch (e) {
      console.error('Pemeriksaan admin di database gagal:', e);
    }
  }

  if (!isPasswordValid || !adminRecord) {
    await recordAuditLog(env, {
      adminEmail: email,
      action: 'ADMIN_LOGIN_FAILED',
      targetResource: 'admin_portal',
      details: 'Kata sandi administrator tidak cocok',
      ipAddress: clientIp,
    });

    return {
      success: false,
      error: 'Email atau kata sandi administrator tidak valid.',
      statusCode: 401,
    };
  }

  // 3. Terbitkan token sesi admin bertanda tangan HS256
  const adminToken = await createAdminSessionToken(adminRecord, env);
  if (!adminToken) {
    return {
      success: false,
      error: 'Kunci enkripsi sesi server belum dikonfigurasi.',
      statusCode: 500,
    };
  }

  setAdminSessionCookie(context.cookies, adminToken);

  // Catat keberhasilan login admin
  await recordAuditLog(env, {
    adminEmail: email,
    action: 'ADMIN_LOGIN',
    targetResource: 'admin_portal',
    details: 'Autentikasi admin berhasil via database Supabase',
    ipAddress: clientIp,
  });

  return {
    success: true,
    data: adminRecord,
  };
}

/**
 * 4. Mengakhiri Sesi Pengguna (User Logout)
 */
export async function logoutUser(context: AstroAuthContext, env: Partial<Env>): Promise<void> {
  clearUserSession(context.cookies);
  const supabase = createAstroSupabaseClient(context, env);
  if (supabase) {
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // non-critical
    }
  }
}

/**
 * 5. Mengakhiri Sesi Administrator (Admin Logout)
 */
export async function logoutAdmin(context: AstroAuthContext, env: Partial<Env>): Promise<void> {
  clearAdminSessionCookie(context.cookies);
  const supabase = createAstroSupabaseClient(context, env);
  if (supabase) {
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // non-critical
    }
  }
}

/**
 * 6. Verifikasi Sesi Pengguna Aktif
 */
export async function verifyActiveUserSession(
  context: AstroAuthContext,
  env: Partial<Env>
): Promise<UserSession | null> {
  const localSession = await getUserSession(context.cookies, env);
  if (localSession) {
    return localSession;
  }

  const supabase = createAstroSupabaseClient(context, env);
  if (supabase) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user && user.email) {
        return {
          userId: user.id,
          email: user.email,
          name: user.user_metadata?.full_name || user.email,
          role: user.user_metadata?.role_title || 'Pencari Partitur',
          provider: 'supabase',
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * 7. Verifikasi Sesi Administrator Aktif
 */
export async function verifyActiveAdminSession(
  request: Request,
  env?: Partial<Env>
): Promise<AdminAuthResult> {
  return await verifyAdminAuth(request, env);
}
