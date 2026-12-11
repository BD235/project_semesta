/// <reference types="astro/client" />

type D1Database = import('@cloudflare/workers-types').D1Database;
type R2Bucket = import('@cloudflare/workers-types').R2Bucket;

interface ImportMetaEnv {
  readonly ENV?: string;
  readonly PUBLIC_SITE_URL?: string;
  readonly PUBLIC_TURNSTILE_SITE_KEY?: string;
  readonly TURNSTILE_SECRET_KEY?: string;
  readonly CF_ACCESS_TEAM_DOMAIN?: string;
  readonly CF_ACCESS_AUD?: string;
  readonly PAYMENT_PROVIDER?: string;
  readonly MIDTRANS_SERVER_KEY?: string;
  readonly MIDTRANS_CLIENT_KEY?: string;
  readonly MIDTRANS_IS_PRODUCTION?: string;
  readonly EMAIL_PROVIDER?: string;
  readonly RESEND_API_KEY?: string;
  readonly EMAIL_FROM?: string;
  readonly ADMIN_EMAIL?: string;
  readonly R2_ACCOUNT_ID?: string;
  readonly R2_ACCESS_KEY_ID?: string;
  readonly R2_SECRET_ACCESS_KEY?: string;
  readonly PUBLIC_SUPABASE_URL?: string;
  readonly PUBLIC_SUPABASE_ANON_KEY?: string;
  readonly SUPABASE_SERVICE_ROLE_KEY?: string;
  readonly SUPABASE_DB_URL?: string;
  readonly USER_SESSION_SECRET?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare global {
  interface __BaseEnv_Env {
    WHATSAPP_SUPPORT_NUMBER?: string;
    PUBLIC_CF_ANALYTICS_TOKEN?: string;
    RESEND_API_KEY?: string;
    MIDTRANS_SERVER_KEY?: string;
    EMAIL_FROM?: string;
    ADMIN_NOTIFICATION_EMAIL?: string;
    /** Secret HMAC (min. 32 karakter) untuk menandatangani cookie sesi pengguna. */
    USER_SESSION_SECRET?: string;
  }
  namespace Cloudflare {
    interface Env {
      DB: D1Database;
      PUBLIC_BUCKET: R2Bucket;
      PRIVATE_BUCKET: R2Bucket;
      ENV?: string;
      PUBLIC_SITE_URL?: string;
      PUBLIC_TURNSTILE_SITE_KEY?: string;
      TURNSTILE_SECRET_KEY?: string;
      CF_ACCESS_TEAM_DOMAIN?: string;
      CF_ACCESS_AUD?: string;
      PAYMENT_PROVIDER?: string;
      MIDTRANS_SERVER_KEY?: string;
      MIDTRANS_CLIENT_KEY?: string;
      MIDTRANS_IS_PRODUCTION?: string;
      EMAIL_PROVIDER?: string;
      RESEND_API_KEY?: string;
      EMAIL_FROM?: string;
      ADMIN_EMAIL?: string;
      R2_ACCOUNT_ID?: string;
      R2_ACCESS_KEY_ID?: string;
      R2_SECRET_ACCESS_KEY?: string;
      WHATSAPP_SUPPORT_NUMBER?: string;
      PUBLIC_CF_ANALYTICS_TOKEN?: string;
      PUBLIC_SUPABASE_URL?: string;
      PUBLIC_SUPABASE_ANON_KEY?: string;
      SUPABASE_SERVICE_ROLE_KEY?: string;
      SUPABASE_DB_URL?: string;
      USER_SESSION_SECRET?: string;
    }
  }
  interface Env {
    DB?: D1Database;
    PUBLIC_BUCKET?: R2Bucket;
    PRIVATE_BUCKET?: R2Bucket;
    ENV?: string;
    PUBLIC_SITE_URL?: string;
    PUBLIC_TURNSTILE_SITE_KEY?: string;
    TURNSTILE_SECRET_KEY?: string;
    CF_ACCESS_TEAM_DOMAIN?: string;
    CF_ACCESS_AUD?: string;
    PAYMENT_PROVIDER?: string;
    MIDTRANS_SERVER_KEY?: string;
    MIDTRANS_CLIENT_KEY?: string;
    MIDTRANS_IS_PRODUCTION?: string;
    EMAIL_PROVIDER?: string;
    RESEND_API_KEY?: string;
    EMAIL_FROM?: string;
    ADMIN_EMAIL?: string;
    R2_ACCOUNT_ID?: string;
    R2_ACCESS_KEY_ID?: string;
    R2_SECRET_ACCESS_KEY?: string;
    WHATSAPP_SUPPORT_NUMBER?: string;
    PUBLIC_CF_ANALYTICS_TOKEN?: string;
    PUBLIC_SUPABASE_URL?: string;
    PUBLIC_SUPABASE_ANON_KEY?: string;
    SUPABASE_SERVICE_ROLE_KEY?: string;
    SUPABASE_DB_URL?: string;
    USER_SESSION_SECRET?: string;
    [key: string]: unknown;
  }
}

declare module 'cloudflare:workers' {
  export const env: Env;
}

namespace App {
  interface Locals {
    adminUser?: {
      email: string;
      authenticated: boolean;
    };
    /** Nonce CSP per-request, dibuat di src/middleware.ts. */
    cspNonce?: string;
  }
}
