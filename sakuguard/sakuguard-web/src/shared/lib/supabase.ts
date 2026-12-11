import { createClient } from '@supabase/supabase-js';
import type { Database } from '../contracts/database.types';

function resolveSupabaseUrl(): string {
  const configuredUrl = import.meta.env.VITE_SUPABASE_URL || '';

  // Gunakan proxy Vite (/supabase-api) saat diakses dari browser lokal (WSL2)
  // untuk menghindari koneksi timeout langsung ke bridge Docker dari browser Windows.
  if (
    typeof window !== 'undefined' &&
    (configuredUrl.includes('127.0.0.1:54321') ||
      configuredUrl.includes('localhost:54321') ||
      configuredUrl === '')
  ) {
    return `${window.location.origin}/supabase-api`;
  }

  return configuredUrl || 'http://127.0.0.1:54321';
}

const supabaseUrl = resolveSupabaseUrl();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
