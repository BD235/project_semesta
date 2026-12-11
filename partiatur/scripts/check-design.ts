/**
 * Skrip Pemeriksa Kepatuhan Sistem Desain (DESIGN.md) — Partiatur (C2.i)
 *
 * Memeriksa kode di `src/`:
 * 1. Tidak ada Emoji di antarmuka (harus memakai ikon Lucide).
 * 2. Tidak ada kelas warna Tailwind hard-coded (amber-*, stone-*, dsb.) di luar file token resmi.
 * 3. Tidak ada ukuran font di bawah 14px (text-xs, text-[10px-13px]) pada elemen konten penting.
 *
 * Dijalankan otomatis oleh `pnpm run verify`.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

interface Violation {
  file: string;
  line: number;
  type: 'EMOJI' | 'HARDCODED_COLOR' | 'SMALL_FONT';
  content: string;
  reason: string;
}

// Berkas yang dikecualikan dari pemeriksaan warna hard-coded karena merupakan definisi token
const TOKEN_FILES_WHITELIST = [
  'src/assets/app.css',
  'src/lib/ui/status.ts',
];

// Regex untuk mendeteksi Emoji (Extended_Pictographic)
// Karakter teknis seperti tanda centang, silang, panah, titik peluru dikecualikan
const EMOJI_REGEX = /\p{Extended_Pictographic}/gu;
const TECHNICAL_WHITELIST = new Set(['✓', '✕', '→', '←', '↔', '•', '·', '©', '®', '™', '§', '¶', '±', '×', '÷', '≤', '≥', '≠', '∞']);

// Regex untuk kelas warna bawaan Tailwind
const HARDCODED_COLOR_REGEX = /\b(bg|text|border|ring|outline|from|to|via)-(amber|stone|emerald|slate|zinc|gray|neutral|red|blue|green|purple|indigo|rose|yellow)-[0-9]{2,3}(\/[0-9]+)?\b/g;

// Regex untuk font di bawah 14px
const SMALL_FONT_REGEX = /\btext-(xs|\[(?:10|11|12|13)px\])\b/g;

function getFiles(pathOrDir: string): string[] {
  let files: string[] = [];
  const stat = statSync(pathOrDir);
  if (!stat.isDirectory()) {
    if (pathOrDir.endsWith('.astro') || (pathOrDir.endsWith('.ts') && !pathOrDir.endsWith('.d.ts'))) {
      return [pathOrDir];
    }
    return [];
  }
  const entries = readdirSync(pathOrDir);
  for (const entry of entries) {
    const fullPath = join(pathOrDir, entry);
    const itemStat = statSync(fullPath);
    if (itemStat.isDirectory()) {
      files = files.concat(getFiles(fullPath));
    } else if (fullPath.endsWith('.astro') || (fullPath.endsWith('.ts') && !fullPath.endsWith('.d.ts'))) {
      files.push(fullPath);
    }
  }
  return files;
}

export function checkDesignCompliance(targetDir: string = './src'): { violations: Violation[]; pass: boolean } {
  const files = getFiles(targetDir);
  const violations: Violation[] = [];

  for (const file of files) {
    const isTokenFile = TOKEN_FILES_WHITELIST.some((tf) => file.replace(/\\/g, '/').endsWith(tf));
    const content = readFileSync(file, 'utf-8');
    const lines = content.split('\n');

    lines.forEach((lineText, idx) => {
      const lineNum = idx + 1;

      // 1. Cek Emoji
      const emojiMatches = lineText.match(EMOJI_REGEX);
      if (emojiMatches) {
        for (const char of emojiMatches) {
          if (!TECHNICAL_WHITELIST.has(char)) {
            // Cek apakah ada komentar whitelist di baris tersebut
            if (!lineText.includes('design-ignore-emoji')) {
              violations.push({
                file,
                line: lineNum,
                type: 'EMOJI',
                content: char,
                reason: `Ditemukan emoji '${char}' di antarmuka. Ganti dengan ikon Lucide.`,
              });
            }
          }
        }
      }

      // 2. Cek Hardcoded Colors (hanya jika bukan file token)
      if (!isTokenFile) {
        const colorMatches = lineText.match(HARDCODED_COLOR_REGEX);
        if (colorMatches) {
          for (const match of colorMatches) {
            if (!lineText.includes('design-ignore-color')) {
              violations.push({
                file,
                line: lineNum,
                type: 'HARDCODED_COLOR',
                content: match,
                reason: `Ditemukan warna hard-coded '${match}'. Gunakan token semantik daisyUI.`,
              });
            }
          }
        }
      }

      // 3. Cek Ukuran Font Kecil (< 14px)
      // Diizinkan hanya jika ada komentar penjelas yang sah (misal: badge dekoratif atau tag kecil)
      const smallFontMatches = lineText.match(SMALL_FONT_REGEX);
      if (smallFontMatches) {
        for (const match of smallFontMatches) {
          if (!lineText.includes('design-ignore-font') && !lineText.includes('badge-') && !lineText.includes('range-xs')) {
            violations.push({
              file,
              line: lineNum,
              type: 'SMALL_FONT',
              content: match,
              reason: `Ditemukan teks kecil '${match}' (< 14px). Minimum teks konten adalah 14px (text-caption/text-sm).`,
            });
          }
        }
      }
    });
  }

  return {
    violations,
    pass: violations.length === 0,
  };
}

// Eksekusi jika dipanggil via CLI
if (import.meta.url.endsWith(process.argv[1]) || process.argv[1]?.includes('check-design')) {
  const isStrict = process.argv.includes('--strict');
  const targetDir = process.argv.find((a) => a.startsWith('--dir='))?.replace('--dir=', '') || './src';

  const result = checkDesignCompliance(targetDir);

  console.log(`\n======================================================`);
  console.log(`  Pemeriksaan Kepatuhan Sistem Desain Partiatur (DESIGN.md)`);
  console.log(`======================================================`);
  console.log(`Target: ${targetDir}`);
  console.log(`Total temuan: ${result.violations.length} pelanggaran\n`);

  if (result.violations.length > 0) {
    const sample = result.violations.slice(0, 15);
    for (const v of sample) {
      console.log(`❌ [${v.type}] ${v.file}:${v.line} -> ${v.content}`);
      console.log(`   ${v.reason}`);
    }
    if (result.violations.length > 15) {
      console.log(`\n... dan ${result.violations.length - 15} pelanggaran lainnya.`);
    }

    if (isStrict) {
      console.error('\nGAGAL: Terdapat pelanggaran aturan desain.');
      process.exit(1);
    }
  } else {
    console.log('✅ SEMUA LULUS: Tidak ada emoji, warna hard-coded, atau font kecil di luar token!');
  }
}
