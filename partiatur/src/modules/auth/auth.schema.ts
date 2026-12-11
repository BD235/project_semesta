/**
 * Skema Validasi Autentikasi & Akun Pengguna — Partiatur
 * Menggunakan Zod untuk validasi ketat, sanitasi input, dan pencegahan eksploitasi.
 */

import { z } from 'zod';

// Regex alamat email ketat (RFC 5322 subset) yang menolak kontrol karakter, karakter terlarang, atau injeksi SQL/CRLF
export const STRICT_EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export const MIN_PASSWORD_LEN = 8;
export const MAX_PASSWORD_LEN = 100;

/**
 * Sanitasi string sederhana untuk menghapus karakter kontrol tersembunyi
 */
function sanitizeText(val: string): string {
  return val.replace(/[\u0000-\u001F\u007F-\u009F]/g, '').trim();
}

/**
 * Skema Validasi Alamat Email
 */
export const EmailSchema = z
  .string('Alamat email wajib diisi.')
  .trim()
  .toLowerCase()
  .min(3, 'Alamat email terlalu pendek.')
  .max(150, 'Alamat email melebihi batas maksimum 150 karakter.')
  .regex(STRICT_EMAIL_REGEX, 'Format alamat email tidak valid atau mengandung karakter terlarang.');

/**
 * Skema Validasi Password Dasar (untuk login)
 */
export const LoginPasswordSchema = z
  .string('Kata sandi wajib diisi.')
  .min(1, 'Kata sandi wajib diisi.')
  .max(MAX_PASSWORD_LEN, `Kata sandi tidak boleh melebihi ${MAX_PASSWORD_LEN} karakter.`);

/**
 * Skema Validasi Password Akun Baru (Kompleksitas & Ketahanan)
 * Wajib minimal 8 karakter, mengandung huruf besar, huruf kecil, dan angka/simbol.
 */
export const StrongPasswordSchema = z
  .string('Kata sandi wajib diisi.')
  .min(MIN_PASSWORD_LEN, `Kata sandi minimal ${MIN_PASSWORD_LEN} karakter.`)
  .max(MAX_PASSWORD_LEN, `Kata sandi tidak boleh melebihi ${MAX_PASSWORD_LEN} karakter.`)
  .refine(
    (pwd) => /[a-z]/.test(pwd) && /[A-Z]/.test(pwd) && /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pwd),
    {
      message: 'Kata sandi harus mengandung kombinasi huruf besar, huruf kecil, dan angka atau simbol.',
    }
  );

/**
 * Skema Login Pengguna Umum
 */
export const UserLoginSchema = z.object({
  email: EmailSchema,
  password: LoginPasswordSchema,
  turnstileToken: z.string().optional(),
});

export type UserLoginInput = z.infer<typeof UserLoginSchema>;

/**
 * Skema Registrasi Pengguna Baru
 */
export const UserRegisterSchema = z.object({
  email: EmailSchema,
  password: StrongPasswordSchema,
  name: z
    .string('Nama lengkap wajib diisi.')
    .transform(sanitizeText)
    .pipe(
      z
        .string()
        .min(2, 'Nama lengkap minimal 2 karakter.')
        .max(100, 'Nama lengkap maksimal 100 karakter.')
    ),
  roleTitle: z
    .string()
    .optional()
    .transform((val) => (val ? sanitizeText(val).slice(0, 80) : 'Pencari Partitur')),
  parishName: z
    .string()
    .optional()
    .transform((val) => (val ? sanitizeText(val).slice(0, 150) : '')),
  turnstileToken: z.string().optional(),
});

export type UserRegisterInput = z.infer<typeof UserRegisterSchema>;

/**
 * Skema Login Administrator
 */
export const AdminLoginSchema = z.object({
  email: EmailSchema,
  password: LoginPasswordSchema,
  turnstileToken: z.string().optional(),
});

export type AdminLoginInput = z.infer<typeof AdminLoginSchema>;
