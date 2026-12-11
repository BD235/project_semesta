import { writeFileSync } from 'node:fs';

function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

interface SeedScore {
  slug: string;
  title: string;
  composer: string;
  arranger?: string;
  liturgicalSeason: string;
  songCategory: string;
  notationFormat: string;
  keySignature: string;
  pageCount: number;
  description: string;
  price: number;
  isFree: boolean;
  status: string;
  coverImagePath: string;
  previewLockedImagePath: string;
  masterPdfPath: string;
  copyrightNotice: string;
  licenseTerms: string;
}

const seedScores: SeedScore[] = [
  {
    slug: 'o-holy-night-malam-kudus-satb',
    title: 'O Holy Night (Malam Kudus)',
    composer: 'Adolphe Adam',
    arranger: 'Partiatur Choir Series',
    liturgicalSeason: 'natal',
    songCategory: 'komuni',
    notationFormat: 'satb',
    keySignature: 'Bes',
    pageCount: 5,
    description: 'Aransemen paduan suara SATB khidmat untuk Misa Malam Natal. Lengkap dengan dinamika dan teks Indonesia/Inggris.',
    price: 25000,
    isFree: false,
    status: 'published',
    coverImagePath: 'preview/o-holy-night-cover.webp',
    previewLockedImagePath: 'preview/o-holy-night-locked.webp',
    masterPdfPath: 'master/o-holy-night-master.pdf',
    copyrightNotice: 'Domain Publik (Karya Asli) / Hak Cipta Aransemen © 2026 Partiatur',
    licenseTerms: 'Lisensi Ibadat Paroki: Boleh dicetak untuk kebutuhan satu paduan suara gereja. Dilarang mendistribusikan ulang atau menjual kembali.',
  },
  {
    slug: 'attende-domine-dengarlah-ya-tuhan',
    title: 'Attende Domine (Dengarlah ya Tuhan)',
    composer: 'Gregorian Chant, Mode V',
    arranger: 'Tim Musik Liturgi',
    liturgicalSeason: 'prapaskah',
    songCategory: 'pembuka',
    notationFormat: 'unisono',
    keySignature: 'F',
    pageCount: 2,
    description: 'Melodi pokok himne tobat Masa Prapaskah dengan terjemahan teks Bahasa Indonesia resmi.',
    price: 0,
    isFree: true,
    status: 'published',
    coverImagePath: 'preview/attende-domine-cover.webp',
    previewLockedImagePath: 'preview/attende-domine-locked.webp',
    masterPdfPath: 'master/attende-domine-master.pdf',
    copyrightNotice: 'Domain Publik (Tradisi Gregorian)',
    licenseTerms: 'Bebas digunakan dan dicetak untuk kepentingan ibadat umat dan lingkungan.',
  },
  {
    slug: 'surrexit-christus-kristus-bangkit',
    title: 'Surrexit Christus (Kristus Bangkit)',
    composer: 'J.G. Pitoni',
    arranger: 'Revisi Harmoni Partiatur',
    liturgicalSeason: 'paskah',
    songCategory: 'pembuka',
    notationFormat: 'satb',
    keySignature: 'G',
    pageCount: 4,
    description: 'Motet Paskah 4 suara SATB penuh sukacita dan kemuliaan kebangkitan Tuhan.',
    price: 30000,
    isFree: false,
    status: 'published',
    coverImagePath: 'preview/surrexit-christus-cover.webp',
    previewLockedImagePath: 'preview/surrexit-christus-locked.webp',
    masterPdfPath: 'master/surrexit-christus-master.pdf',
    copyrightNotice: 'Domain Publik / Aransemen Berlisensi Partiatur',
    licenseTerms: 'Lisensi Ibadat Paroki: Boleh dicetak untuk kebutuhan paduan suara gereja.',
  },
  {
    slug: 'ratu-surga-bersukacitalah-regina-caeli',
    title: 'Ratu Surga Bersukacitalah (Regina Caeli)',
    composer: 'Tradisional Katolik',
    arranger: 'Komisi Liturgi',
    liturgicalSeason: 'paskah',
    songCategory: 'penutup',
    notationFormat: 'not_balok',
    keySignature: 'F',
    pageCount: 1,
    description: 'Antifon Maria Masa Paskah dalam not balok dan not angka melodi pokok.',
    price: 0,
    isFree: true,
    status: 'published',
    coverImagePath: 'preview/regina-caeli-cover.webp',
    previewLockedImagePath: 'preview/regina-caeli-locked.webp',
    masterPdfPath: 'master/regina-caeli-master.pdf',
    copyrightNotice: 'Domain Publik',
    licenseTerms: 'Bebas digunakan untuk ibadat umat.',
  },
  {
    slug: 'rorate-caeli-desuper-embunkanlah-ya-langit',
    title: 'Rorate Caeli Desuper',
    composer: 'Chant Gregorian',
    arranger: 'Tim Liturgi',
    liturgicalSeason: 'adven',
    songCategory: 'pembuka',
    notationFormat: 'unisono',
    keySignature: 'D',
    pageCount: 2,
    description: 'Kidung kerinduan Masa Adven menantikan kedatangan Sang Penebus.',
    price: 0,
    isFree: true,
    status: 'published',
    coverImagePath: 'preview/rorate-caeli-cover.webp',
    previewLockedImagePath: 'preview/rorate-caeli-locked.webp',
    masterPdfPath: 'master/rorate-caeli-master.pdf',
    copyrightNotice: 'Domain Publik',
    licenseTerms: 'Bebas dicetak untuk umat paroki.',
  },
  {
    slug: 'datanglah-ya-rahmat-o-come-divine-messiah',
    title: 'Datanglah Ya Rahmat (O Come Divine Messiah)',
    composer: 'Abbe Pellegrin, Harmoni Tradisional',
    arranger: 'Aransemen SATB Partiatur',
    liturgicalSeason: 'adven',
    songCategory: 'pembuka',
    notationFormat: 'satb',
    keySignature: 'Es',
    pageCount: 3,
    description: 'Aransemen paduan suara 4 suara untuk Masa Adven dengan akor organ pendukung.',
    price: 25000,
    isFree: false,
    status: 'published',
    coverImagePath: 'preview/o-come-messiah-cover.webp',
    previewLockedImagePath: 'preview/o-come-messiah-locked.webp',
    masterPdfPath: 'master/o-come-messiah-master.pdf',
    copyrightNotice: 'Hak Cipta Aransemen © 2026 Partiatur',
    licenseTerms: 'Lisensi Koor Paroki: Boleh dicetak untuk koor pembeli.',
  },
  {
    slug: 'lihatlah-kayu-salib-ecce-lignum',
    title: 'Lihatlah Kayu Salib (Ecce Lignum Crucis)',
    composer: 'Kidung Liturgi Jumat Agung',
    arranger: 'Tim Musik Liturgi',
    liturgicalSeason: 'pekan_suci',
    songCategory: 'persembahan',
    notationFormat: 'satb',
    keySignature: 'F',
    pageCount: 2,
    description: 'Upacara penghormatan salib pada Ibadat Jumat Agung dengan sautan imam dan koor.',
    price: 0,
    isFree: true,
    status: 'published',
    coverImagePath: 'preview/ecce-lignum-cover.webp',
    previewLockedImagePath: 'preview/ecce-lignum-locked.webp',
    masterPdfPath: 'master/ecce-lignum-master.pdf',
    copyrightNotice: 'Domain Publik',
    licenseTerms: 'Bebas digunakan untuk perayaan liturgi gereja.',
  },
  {
    slug: 'stabat-mater-dolorosa-satb',
    title: 'Stabat Mater Dolorosa',
    composer: 'G.B. Pergolesi',
    arranger: 'Transkripsi Koor SATB Partiatur',
    liturgicalSeason: 'pekan_suci',
    songCategory: 'penutup',
    notationFormat: 'satb',
    keySignature: 'Dm',
    pageCount: 6,
    description: 'Renungan duka ibunda Maria di bawah salib Yesus untuk Masa Prapaskah dan Pekan Suci.',
    price: 35000,
    isFree: false,
    status: 'draft', // Draf untuk uji filtering admin
    coverImagePath: 'preview/stabat-mater-cover.webp',
    previewLockedImagePath: 'preview/stabat-mater-locked.webp',
    masterPdfPath: 'master/stabat-mater-master.pdf',
    copyrightNotice: 'Domain Publik / Aransemen © 2026 Partiatur',
    licenseTerms: 'Lisensi Ibadat Koor Paroki.',
  },
  {
    slug: 'tuhan-kasihanilah-kami-misa-lauda-sion',
    title: 'Tuhan Kasihanilah Kami (Misa Lauda Sion)',
    composer: 'P. Schuetze',
    arranger: 'Iringan Organ & SATB',
    liturgicalSeason: 'biasa',
    songCategory: 'pembuka',
    notationFormat: 'satb',
    keySignature: 'C',
    pageCount: 3,
    description: 'Ordinarium Misa bagian Kyrie yang tenang dan kontemplatif untuk perayaan Ekaristi hari Minggu.',
    price: 20000,
    isFree: false,
    status: 'published',
    coverImagePath: 'preview/misa-lauda-sion-kyrie-cover.webp',
    previewLockedImagePath: 'preview/misa-lauda-sion-kyrie-locked.webp',
    masterPdfPath: 'master/misa-lauda-sion-kyrie-master.pdf',
    copyrightNotice: 'Aransemen © 2026 Partiatur',
    licenseTerms: 'Lisensi Koor Paroki.',
  },
  {
    slug: 'kudus-sanctus-misa-biasa',
    title: 'Kudus (Sanctus - Misa Perayaan)',
    composer: 'Tradisi Liturgi Katolik',
    arranger: 'Unisono Umat',
    liturgicalSeason: 'biasa',
    songCategory: 'komuni',
    notationFormat: 'not_angka',
    keySignature: 'G',
    pageCount: 1,
    description: 'Bagian Kudus melodi pokok not angka mudah diikuti seluruh umat.',
    price: 0,
    isFree: true,
    status: 'published',
    coverImagePath: 'preview/sanctus-cover.webp',
    previewLockedImagePath: 'preview/sanctus-locked.webp',
    masterPdfPath: 'master/sanctus-master.pdf',
    copyrightNotice: 'Domain Publik',
    licenseTerms: 'Bebas dicetak untuk lembar panduan umat.',
  },
];

function generateSeedSql(): string {
  const statements: string[] = [];
  
  statements.push('-- Seed Data: scores table');
  for (const s of seedScores) {
    const titleNorm = normalizeSearchText(s.title);
    const composerNorm = normalizeSearchText(s.composer);
    const esc = (val: string | undefined) => val ? `'${val.replace(/'/g, "''")}'` : 'NULL';
    
    statements.push(`INSERT INTO scores (
      slug, title, title_normalized, composer, composer_normalized, arranger,
      liturgical_season, song_category, notation_format, key_signature, page_count,
      description, price, is_free, status, cover_image_path, preview_locked_image_path,
      master_pdf_path, copyright_notice, license_terms
    ) VALUES (
      ${esc(s.slug)}, ${esc(s.title)}, ${esc(titleNorm)}, ${esc(s.composer)}, ${esc(composerNorm)}, ${esc(s.arranger)},
      ${esc(s.liturgicalSeason)}, ${esc(s.songCategory)}, ${esc(s.notationFormat)}, ${esc(s.keySignature)}, ${s.pageCount},
      ${esc(s.description)}, ${s.price}, ${s.isFree ? 1 : 0}, ${esc(s.status)}, ${esc(s.coverImagePath)}, ${esc(s.previewLockedImagePath)},
      ${esc(s.masterPdfPath)}, ${esc(s.copyrightNotice)}, ${esc(s.licenseTerms)}
    ) ON CONFLICT(slug) DO UPDATE SET
      title = excluded.title,
      title_normalized = excluded.title_normalized,
      composer = excluded.composer,
      composer_normalized = excluded.composer_normalized,
      arranger = excluded.arranger,
      liturgical_season = excluded.liturgical_season,
      song_category = excluded.song_category,
      notation_format = excluded.notation_format,
      key_signature = excluded.key_signature,
      page_count = excluded.page_count,
      description = excluded.description,
      price = excluded.price,
      is_free = excluded.is_free,
      status = excluded.status,
      cover_image_path = excluded.cover_image_path,
      preview_locked_image_path = excluded.preview_locked_image_path,
      master_pdf_path = excluded.master_pdf_path,
      copyright_notice = excluded.copyright_notice,
      license_terms = excluded.license_terms;`);
  }

  return statements.join('\n');
}

const sqlContent = generateSeedSql();
writeFileSync('drizzle/seed.sql', sqlContent, 'utf-8');
console.log('Successfully generated drizzle/seed.sql with 10 liturgical scores (no audio previews).');
