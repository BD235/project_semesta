export const site = {
  name: 'Kopi Nusantara Roastery',
  shortName: 'Kopi Nusantara',
  tagline: 'Single-origin Nusantara, dipanggang dengan presisi.',
  description:
    'Biji kopi single-origin Nusantara yang dipanggang dalam batch kecil untuk kafe, distributor, dan penikmat kopi rumahan.',
  url: 'https://kopinusantara.id',
  // Nomor contoh. Ganti dengan nomor asli sebelum deploy produksi.
  whatsapp: '6281234567890',
  whatsappDisplay: '+62 812-3456-7890',
  email: 'hello@kopinusantara.id',
  address: {
    street: 'Jl. Kemang Raya No. 18',
    city: 'Jakarta Selatan',
    region: 'DKI Jakarta',
    postalCode: '12730',
    country: 'ID',
  },
  hours: 'Senin–Sabtu, 09.00–18.00 WIB',
  nav: [
    { label: 'Keunggulan', href: '#keunggulan' },
    { label: 'Katalog', href: '#katalog' },
    { label: 'Testimoni', href: '#testimoni' },
    { label: 'FAQ', href: '#faq' },
    { label: 'Kontak', href: '#kontak' },
  ],
  socials: [
    { label: 'Instagram', href: 'https://instagram.com/kopinusantara', icon: 'instagram' },
    { label: 'LinkedIn', href: 'https://linkedin.com/company/kopinusantara', icon: 'linkedin' },
    { label: 'YouTube', href: 'https://youtube.com/@kopinusantara', icon: 'youtube' },
  ],
} as const;
