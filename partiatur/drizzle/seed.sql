-- Seed Data: scores table
INSERT INTO scores (
      slug, title, title_normalized, composer, composer_normalized, arranger,
      liturgical_season, song_category, notation_format, key_signature, page_count,
      description, price, is_free, status, cover_image_path, preview_locked_image_path,
      master_pdf_path, copyright_notice, license_terms
    ) VALUES (
      'o-holy-night-malam-kudus-satb', 'O Holy Night (Malam Kudus)', 'o holy night (malam kudus)', 'Adolphe Adam', 'adolphe adam', 'Partiatur Choir Series',
      'natal', 'komuni', 'satb', 'Bes', 5,
      'Aransemen paduan suara SATB khidmat untuk Misa Malam Natal. Lengkap dengan dinamika dan teks Indonesia/Inggris.', 25000, 0, 'published', 'preview/o-holy-night-cover.webp', 'preview/o-holy-night-locked.webp',
      'master/o-holy-night-master.pdf', 'Domain Publik (Karya Asli) / Hak Cipta Aransemen © 2026 Partiatur', 'Lisensi Ibadat Paroki: Boleh dicetak untuk kebutuhan satu paduan suara gereja. Dilarang mendistribusikan ulang atau menjual kembali.'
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
      license_terms = excluded.license_terms;
INSERT INTO scores (
      slug, title, title_normalized, composer, composer_normalized, arranger,
      liturgical_season, song_category, notation_format, key_signature, page_count,
      description, price, is_free, status, cover_image_path, preview_locked_image_path,
      master_pdf_path, copyright_notice, license_terms
    ) VALUES (
      'attende-domine-dengarlah-ya-tuhan', 'Attende Domine (Dengarlah ya Tuhan)', 'attende domine (dengarlah ya tuhan)', 'Gregorian Chant, Mode V', 'gregorian chant, mode v', 'Tim Musik Liturgi',
      'prapaskah', 'pembuka', 'unisono', 'F', 2,
      'Melodi pokok himne tobat Masa Prapaskah dengan terjemahan teks Bahasa Indonesia resmi.', 0, 1, 'published', 'preview/attende-domine-cover.webp', 'preview/attende-domine-locked.webp',
      'master/attende-domine-master.pdf', 'Domain Publik (Tradisi Gregorian)', 'Bebas digunakan dan dicetak untuk kepentingan ibadat umat dan lingkungan.'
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
      license_terms = excluded.license_terms;
INSERT INTO scores (
      slug, title, title_normalized, composer, composer_normalized, arranger,
      liturgical_season, song_category, notation_format, key_signature, page_count,
      description, price, is_free, status, cover_image_path, preview_locked_image_path,
      master_pdf_path, copyright_notice, license_terms
    ) VALUES (
      'surrexit-christus-kristus-bangkit', 'Surrexit Christus (Kristus Bangkit)', 'surrexit christus (kristus bangkit)', 'J.G. Pitoni', 'j.g. pitoni', 'Revisi Harmoni Partiatur',
      'paskah', 'pembuka', 'satb', 'G', 4,
      'Motet Paskah 4 suara SATB penuh sukacita dan kemuliaan kebangkitan Tuhan.', 30000, 0, 'published', 'preview/surrexit-christus-cover.webp', 'preview/surrexit-christus-locked.webp',
      'master/surrexit-christus-master.pdf', 'Domain Publik / Aransemen Berlisensi Partiatur', 'Lisensi Ibadat Paroki: Boleh dicetak untuk kebutuhan paduan suara gereja.'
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
      license_terms = excluded.license_terms;
INSERT INTO scores (
      slug, title, title_normalized, composer, composer_normalized, arranger,
      liturgical_season, song_category, notation_format, key_signature, page_count,
      description, price, is_free, status, cover_image_path, preview_locked_image_path,
      master_pdf_path, copyright_notice, license_terms
    ) VALUES (
      'ratu-surga-bersukacitalah-regina-caeli', 'Ratu Surga Bersukacitalah (Regina Caeli)', 'ratu surga bersukacitalah (regina caeli)', 'Tradisional Katolik', 'tradisional katolik', 'Komisi Liturgi',
      'paskah', 'penutup', 'not_balok', 'F', 1,
      'Antifon Maria Masa Paskah dalam not balok dan not angka melodi pokok.', 0, 1, 'published', 'preview/regina-caeli-cover.webp', 'preview/regina-caeli-locked.webp',
      'master/regina-caeli-master.pdf', 'Domain Publik', 'Bebas digunakan untuk ibadat umat.'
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
      license_terms = excluded.license_terms;
INSERT INTO scores (
      slug, title, title_normalized, composer, composer_normalized, arranger,
      liturgical_season, song_category, notation_format, key_signature, page_count,
      description, price, is_free, status, cover_image_path, preview_locked_image_path,
      master_pdf_path, copyright_notice, license_terms
    ) VALUES (
      'rorate-caeli-desuper-embunkanlah-ya-langit', 'Rorate Caeli Desuper', 'rorate caeli desuper', 'Chant Gregorian', 'chant gregorian', 'Tim Liturgi',
      'adven', 'pembuka', 'unisono', 'D', 2,
      'Kidung kerinduan Masa Adven menantikan kedatangan Sang Penebus.', 0, 1, 'published', 'preview/rorate-caeli-cover.webp', 'preview/rorate-caeli-locked.webp',
      'master/rorate-caeli-master.pdf', 'Domain Publik', 'Bebas dicetak untuk umat paroki.'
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
      license_terms = excluded.license_terms;
INSERT INTO scores (
      slug, title, title_normalized, composer, composer_normalized, arranger,
      liturgical_season, song_category, notation_format, key_signature, page_count,
      description, price, is_free, status, cover_image_path, preview_locked_image_path,
      master_pdf_path, copyright_notice, license_terms
    ) VALUES (
      'datanglah-ya-rahmat-o-come-divine-messiah', 'Datanglah Ya Rahmat (O Come Divine Messiah)', 'datanglah ya rahmat (o come divine messiah)', 'Abbe Pellegrin, Harmoni Tradisional', 'abbe pellegrin, harmoni tradisional', 'Aransemen SATB Partiatur',
      'adven', 'pembuka', 'satb', 'Es', 3,
      'Aransemen paduan suara 4 suara untuk Masa Adven dengan akor organ pendukung.', 25000, 0, 'published', 'preview/o-come-messiah-cover.webp', 'preview/o-come-messiah-locked.webp',
      'master/o-come-messiah-master.pdf', 'Hak Cipta Aransemen © 2026 Partiatur', 'Lisensi Koor Paroki: Boleh dicetak untuk koor pembeli.'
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
      license_terms = excluded.license_terms;
INSERT INTO scores (
      slug, title, title_normalized, composer, composer_normalized, arranger,
      liturgical_season, song_category, notation_format, key_signature, page_count,
      description, price, is_free, status, cover_image_path, preview_locked_image_path,
      master_pdf_path, copyright_notice, license_terms
    ) VALUES (
      'lihatlah-kayu-salib-ecce-lignum', 'Lihatlah Kayu Salib (Ecce Lignum Crucis)', 'lihatlah kayu salib (ecce lignum crucis)', 'Kidung Liturgi Jumat Agung', 'kidung liturgi jumat agung', 'Tim Musik Liturgi',
      'pekan_suci', 'persembahan', 'satb', 'F', 2,
      'Upacara penghormatan salib pada Ibadat Jumat Agung dengan sautan imam dan koor.', 0, 1, 'published', 'preview/ecce-lignum-cover.webp', 'preview/ecce-lignum-locked.webp',
      'master/ecce-lignum-master.pdf', 'Domain Publik', 'Bebas digunakan untuk perayaan liturgi gereja.'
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
      license_terms = excluded.license_terms;
INSERT INTO scores (
      slug, title, title_normalized, composer, composer_normalized, arranger,
      liturgical_season, song_category, notation_format, key_signature, page_count,
      description, price, is_free, status, cover_image_path, preview_locked_image_path,
      master_pdf_path, copyright_notice, license_terms
    ) VALUES (
      'stabat-mater-dolorosa-satb', 'Stabat Mater Dolorosa', 'stabat mater dolorosa', 'G.B. Pergolesi', 'g.b. pergolesi', 'Transkripsi Koor SATB Partiatur',
      'pekan_suci', 'penutup', 'satb', 'Dm', 6,
      'Renungan duka ibunda Maria di bawah salib Yesus untuk Masa Prapaskah dan Pekan Suci.', 35000, 0, 'draft', 'preview/stabat-mater-cover.webp', 'preview/stabat-mater-locked.webp',
      'master/stabat-mater-master.pdf', 'Domain Publik / Aransemen © 2026 Partiatur', 'Lisensi Ibadat Koor Paroki.'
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
      license_terms = excluded.license_terms;
INSERT INTO scores (
      slug, title, title_normalized, composer, composer_normalized, arranger,
      liturgical_season, song_category, notation_format, key_signature, page_count,
      description, price, is_free, status, cover_image_path, preview_locked_image_path,
      master_pdf_path, copyright_notice, license_terms
    ) VALUES (
      'tuhan-kasihanilah-kami-misa-lauda-sion', 'Tuhan Kasihanilah Kami (Misa Lauda Sion)', 'tuhan kasihanilah kami (misa lauda sion)', 'P. Schuetze', 'p. schuetze', 'Iringan Organ & SATB',
      'biasa', 'pembuka', 'satb', 'C', 3,
      'Ordinarium Misa bagian Kyrie yang tenang dan kontemplatif untuk perayaan Ekaristi hari Minggu.', 20000, 0, 'published', 'preview/misa-lauda-sion-kyrie-cover.webp', 'preview/misa-lauda-sion-kyrie-locked.webp',
      'master/misa-lauda-sion-kyrie-master.pdf', 'Aransemen © 2026 Partiatur', 'Lisensi Koor Paroki.'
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
      license_terms = excluded.license_terms;
INSERT INTO scores (
      slug, title, title_normalized, composer, composer_normalized, arranger,
      liturgical_season, song_category, notation_format, key_signature, page_count,
      description, price, is_free, status, cover_image_path, preview_locked_image_path,
      master_pdf_path, copyright_notice, license_terms
    ) VALUES (
      'kudus-sanctus-misa-biasa', 'Kudus (Sanctus - Misa Perayaan)', 'kudus (sanctus - misa perayaan)', 'Tradisi Liturgi Katolik', 'tradisi liturgi katolik', 'Unisono Umat',
      'biasa', 'komuni', 'not_angka', 'G', 1,
      'Bagian Kudus melodi pokok not angka mudah diikuti seluruh umat.', 0, 1, 'published', 'preview/sanctus-cover.webp', 'preview/sanctus-locked.webp',
      'master/sanctus-master.pdf', 'Domain Publik', 'Bebas dicetak untuk lembar panduan umat.'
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
      license_terms = excluded.license_terms;