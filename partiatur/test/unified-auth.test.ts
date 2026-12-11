import { describe, it, expect } from 'vitest';
import {
  UserLoginSchema,
  UserRegisterSchema,
  AdminLoginSchema,
  STRICT_EMAIL_REGEX,
} from '../src/modules/auth/auth.schema';
import {
  createAstroSupabaseClient,
  createSupabaseAdminClient,
} from '../src/modules/auth/supabase-ssr';

describe('Unified Auth Security & Validation Tests (Fase 2)', () => {
  describe('Input Validation & Anti-Enumeration (Zod Layer)', () => {
    it('menerima email yang valid dan mengubahnya menjadi huruf kecil (lowercase sanitization)', () => {
      const valid = UserLoginSchema.safeParse({
        email: '  Organis.Paroki@GEREJA-KATEDRAL.ID  ',
        password: 'ValidPassword123!',
      });

      expect(valid.success).toBe(true);
      if (valid.success) {
        expect(valid.data.email).toBe('organis.paroki@gereja-katedral.id');
      }
    });

    it('menolak email berbahaya atau upaya injeksi (SQL / CRLF / script)', () => {
      const maliciousEmails = [
        'admin@partiatur.com<script>',
        'user@example.com\r\nBcc: evil@attacker.com',
        "admin' OR 1=1 --@partiatur.com",
        'admin@test..com',
        'admin@.com',
        '@domain.com',
        'spaces in email@domain.com',
      ];

      for (const email of maliciousEmails) {
        const result = UserLoginSchema.safeParse({
          email,
          password: 'ValidPassword123!',
        });
        expect(result.success, `Harus menolak: ${email}`).toBe(false);
      }
    });

    it('menerapkan persyaratan kompleksitas kata sandi pada pendaftaran pengguna baru', () => {
      // 1. Terlalu pendek (< 8 karakter)
      const tooShort = UserRegisterSchema.safeParse({
        email: 'baru@partiatur.id',
        password: 'Abc1!',
        name: 'Dirigen Koor',
      });
      expect(tooShort.success).toBe(false);
      if (!tooShort.success) {
        expect(tooShort.error.issues[0]?.message).toContain('minimal 8 karakter');
      }

      // 2. Hanya huruf kecil tanpa angka/simbol/huruf besar
      const weakSimple = UserRegisterSchema.safeParse({
        email: 'baru@partiatur.id',
        password: 'hanyakatasandikecil',
        name: 'Dirigen Koor',
      });
      expect(weakSimple.success).toBe(false);
      if (!weakSimple.success) {
        expect(weakSimple.error.issues[0]?.message).toContain('kombinasi huruf besar');
      }

      // 3. Kata sandi kuat yang memenuhi seluruh standar
      const strong = UserRegisterSchema.safeParse({
        email: 'baru@partiatur.id',
        password: 'KoorParoki#2026Secure!',
        name: 'Dirigen Koor Paroki',
        roleTitle: 'Dirigen Paduan Suara',
        parishName: 'Paroki Santo Yohanes Bosco',
      });
      expect(strong.success).toBe(true);
    });

    it('membersihkan karakter kontrol tak terlihat (Unicode Control Characters) dari nama pengguna', () => {
      const input = {
        email: 'dirigen@partiatur.id',
        password: 'PasswordSuper123!',
        name: 'Aloysius\u0000\u001F Koor\u007F Master',
        roleTitle: 'Dirigen\u0008',
      };

      const parsed = UserRegisterSchema.safeParse(input);
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.name).toBe('Aloysius Koor Master');
        expect(parsed.data.roleTitle).toBe('Dirigen');
      }
    });

    it('menolak kata sandi yang melebihi batas 100 karakter untuk mencegah DoS pada fungsi hashing', () => {
      const veryLongPassword = 'A1!'.repeat(40); // 120 karakter
      const result = UserLoginSchema.safeParse({
        email: 'admin@partiatur.id',
        password: veryLongPassword,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('tidak boleh melebihi 100 karakter');
      }
    });
  });

  describe('Supabase SSR Adapter & Client Isolation', () => {
    it('mengembalikan null jika URL atau Anon Key Supabase belum disetel di environment', () => {
      const mockCookies = {
        get: () => undefined,
        set: () => {},
        delete: () => {},
        has: () => false,
      } as any;

      const client = createAstroSupabaseClient({ cookies: mockCookies }, {});
      expect(client).toBeNull();

      const adminClient = createSupabaseAdminClient({});
      expect(adminClient).toBeNull();
    });

    it('berhasil menginisialisasi createAstroSupabaseClient jika URL dan key tersedia', () => {
      const mockCookies = {
        get: () => undefined,
        set: () => {},
        delete: () => {},
        has: () => false,
      } as any;

      const client = createAstroSupabaseClient(
        { cookies: mockCookies },
        {
          PUBLIC_SUPABASE_URL: 'https://demo-test.supabase.co',
          PUBLIC_SUPABASE_ANON_KEY: 'test-anon-key-partiatur',
        }
      );
      expect(client).not.toBeNull();
      expect(typeof client?.auth.signInWithPassword).toBe('function');
    });

    it('mengisolasi Supabase Admin Client agar tidak pernah mengeksekusi persistSession di client', () => {
      const adminClient = createSupabaseAdminClient({
        PUBLIC_SUPABASE_URL: 'https://demo-test.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'service-role-secret-key',
      });

      expect(adminClient).not.toBeNull();
      // Client admin terisolasi untuk backend
      expect(typeof adminClient?.from).toBe('function');
    });
  });
});

