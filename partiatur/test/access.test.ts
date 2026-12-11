import { describe, it, expect } from 'vitest';
import {
  verifyAdminAuth,
  createAdminSessionToken,
  ADMIN_SESSION_COOKIE_NAME,
} from '../src/modules/auth/access';

describe('Admin Authentication & Access Control (US-08.1, R7)', () => {
  it('allows access with signed admin_session cookie (Supabase Admin Session)', async () => {
    const env = {
      ENV: 'development',
      USER_SESSION_SECRET: 'secret-key-for-test-at-least-32-chars-long!!',
    };
    const token = await createAdminSessionToken(
      { id: 'usr-admin-uuid-1', email: 'admin@liturginotes.internal', name: 'Super Admin' },
      env
    );
    expect(token).toBeTruthy();

    const request = new Request('https://liturginotes.internal/admin', {
      headers: { cookie: `${ADMIN_SESSION_COOKIE_NAME}=${token}` },
    });

    const result = await verifyAdminAuth(request, env);
    expect(result.authenticated).toBe(true);
    expect(result.email).toBe('admin@liturginotes.internal');
  });

  it('rejects access in development mode when session cookie and bypass header are missing', async () => {
    const request = new Request('https://liturginotes.internal/admin');
    const env = { ENV: 'development' };

    const result = await verifyAdminAuth(request, env);
    expect(result.authenticated).toBe(false);
    expect(result.error).toContain('Sesi administrator tidak ditemukan');
  });

  it('allows access in dev mode with x-admin-dev-bypass header (Automated Dev Test)', async () => {
    const request = new Request('https://liturginotes.internal/admin', {
      headers: { 'x-admin-dev-bypass': 'true' },
    });
    const env = { ENV: 'development' };

    const result = await verifyAdminAuth(request, env);
    expect(result.authenticated).toBe(true);
    expect(result.email).toBe('dev-admin@partiatur.internal');
  });

  it('rejects access in production when cf-access-jwt-assertion header is missing', async () => {
    const request = new Request('https://liturginotes.com/admin');
    const env = {
      ENV: 'production',
      CF_ACCESS_TEAM_DOMAIN: 'https://liturginotes.cloudflareaccess.com',
      CF_ACCESS_AUD: 'aud-test-12345',
    };

    const result = await verifyAdminAuth(request, env);
    expect(result.authenticated).toBe(false);
    expect(result.error).toContain('Header Cf-Access-Jwt-Assertion tidak ditemukan');
  });

  it('rejects access in production when Access env variables are missing', async () => {
    const request = new Request('https://liturginotes.com/admin', {
      headers: { 'cf-access-jwt-assertion': 'dummy.jwt.token' },
    });
    const env = { ENV: 'production' };

    const result = await verifyAdminAuth(request, env);
    expect(result.authenticated).toBe(false);
    expect(result.error).toContain('Konfigurasi CF_ACCESS_TEAM_DOMAIN atau CF_ACCESS_AUD belum diatur');
  });
});
