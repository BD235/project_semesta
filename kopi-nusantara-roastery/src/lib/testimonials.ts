export interface Testimonial {
  readonly id: string;
  readonly quote: string;
  readonly name: string;
  readonly role: string;
  readonly location: string;
  readonly initials: string;
  readonly rating: number;
}

export const testimonials: readonly Testimonial[] = [
  {
    id: 'rani',
    quote:
      'Konsistensi roast-nya luar biasa. Batch pertama dan kelima rasanya tetap sama, jadi kami tidak perlu terus-menerus mengubah resep.',
    name: 'Rani Pramesti',
    role: 'Owner',
    location: 'Sudut Kopi, Bandung',
    initials: 'RP',
    rating: 5,
  },
  {
    id: 'dimas',
    quote:
      'MOQ-nya masuk akal untuk kafe kecil. Harga jelas, pengiriman tepat, dan timnya benar-benar paham kebutuhan operasional.',
    name: 'Dimas Anugrah',
    role: 'Purchasing',
    location: 'Kolektif Kafe, Jakarta',
    initials: 'DA',
    rating: 5,
  },
  {
    id: 'sarah',
    quote:
      'White-label-nya rapi. Pelanggan mengira kami punya roastery sendiri. Margin kami ikut naik tanpa menambah tim produksi.',
    name: 'Sarah Wijaya',
    role: 'Founder',
    location: 'Pagi Bakery, Surabaya',
    initials: 'SW',
    rating: 5,
  },
  {
    id: 'andre',
    quote:
      'Sample pack-nya bikin saya berhenti coba-coba brand lain. Gayo Aceh-nya jadi kopi rumahan favorit di akhir pekan.',
    name: 'Andre Kusuma',
    role: 'Home Brewer',
    location: 'Yogyakarta',
    initials: 'AK',
    rating: 5,
  },
  {
    id: 'bayu',
    quote:
      'Sesi kalibrasi dua jam benar-benar mengubah cara kami menyeduh. Espresso lebih stabil dan waste harian turun.',
    name: 'Bayu Pratama',
    role: 'Head Barista',
    location: 'Ruang Teduh, Bali',
    initials: 'BP',
    rating: 5,
  },
];
