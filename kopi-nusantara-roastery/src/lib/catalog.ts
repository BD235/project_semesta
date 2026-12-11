export const catalogFilters = [
  { id: 'semua', label: 'Semua' },
  { id: 'best-seller', label: 'Best Seller' },
  { id: 'single-origin', label: 'Single Origin' },
  { id: 'paket-bisnis', label: 'Paket Bisnis' },
] as const;

export type CatalogFilter = (typeof catalogFilters)[number]['id'];
export type ProductCategory = Exclude<CatalogFilter, 'semua'>;

export const productIds = [
  'gayo-aceh',
  'toraja-sapan',
  'kintamani-honey',
  'flores-bajawa',
  'cafe-starter',
  'bisnis-20kg',
] as const;

export type ProductId = (typeof productIds)[number];

export interface Product {
  readonly id: ProductId;
  readonly name: string;
  readonly origin: string;
  readonly roast: string;
  readonly description: string;
  readonly notes: readonly string[];
  readonly price: number;
  readonly unit: string;
  readonly categories: readonly ProductCategory[];
  readonly badge?: string;
  readonly imageAlt: string;
}

export const products: readonly Product[] = [
  {
    id: 'gayo-aceh',
    name: 'Gayo Aceh Wine Process',
    origin: 'Takengon, Aceh',
    roast: 'Medium',
    description:
      'Fermentasi wine process dengan body tebal, acidity cerah, dan aftertaste panjang yang bersih.',
    notes: ['Blackcurrant', 'Dark chocolate', 'Brown sugar'],
    price: 98000,
    unit: '250 g',
    categories: ['best-seller', 'single-origin'],
    badge: 'Best Seller',
    imageAlt: 'Biji kopi Gayo Aceh yang dipanggang dengan warna cokelat gelap.',
  },
  {
    id: 'toraja-sapan',
    name: 'Toraja Sapan Natural',
    origin: 'Sapan, Toraja Utara',
    roast: 'Medium-light',
    description:
      'Natural process khas Toraja dengan manis buah merah, cocoa lembut, dan rempah hangat di akhir.',
    notes: ['Red berry', 'Cocoa', 'Sweet spice'],
    price: 112000,
    unit: '250 g',
    categories: ['single-origin'],
    imageAlt: 'Bubuk kopi Toraja Sapan dalam wadah kaca di atas hamparan biji kopi.',
  },
  {
    id: 'kintamani-honey',
    name: 'Kintamani Honey',
    origin: 'Kintamani, Bali',
    roast: 'Light',
    description:
      'Honey process dengan karakter jeruk segar, manis madu, dan bunga yang ringan untuk seduhan filter.',
    notes: ['Orange', 'Honey', 'Floral'],
    price: 105000,
    unit: '250 g',
    categories: ['single-origin'],
    imageAlt: 'Latte art di atas hamparan biji kopi Kintamani.',
  },
  {
    id: 'flores-bajawa',
    name: 'Flores Bajawa Washed',
    origin: 'Bajawa, Flores',
    roast: 'Medium',
    description:
      'Washed process dengan body creamy, karamel, almond, dan sentuhan citrus yang seimbang.',
    notes: ['Caramel', 'Almond', 'Citrus'],
    price: 340000,
    unit: '1 kg',
    categories: ['single-origin'],
    imageAlt: 'Biji kopi Flores Bajawa di dalam mangkuk keramik.',
  },
  {
    id: 'cafe-starter',
    name: 'Paket Cafe Starter',
    origin: 'Kurasi tiga origin',
    roast: 'Custom',
    description:
      'Tiga single origin pilihan (3 × 1 kg) plus 2 kg house blend, profil roast siap espresso, dan sesi kalibrasi barista untuk tim Anda.',
    notes: ['3 × 1 kg single origin', '2 kg house blend', 'Kalibrasi 2 jam'],
    price: 1650000,
    unit: '5 kg',
    categories: ['paket-bisnis'],
    badge: 'Hemat 12%',
    imageAlt: 'Suasana bar dan area duduk kafe yang menjadi mitra Kopi Nusantara.',
  },
  {
    id: 'bisnis-20kg',
    name: 'Paket Bisnis 20 kg',
    origin: 'Kurasi multi-origin',
    roast: 'Custom',
    description:
      'Pasokan bulanan untuk kafe dan distributor, lengkap dengan white-label dan prioritas produksi.',
    notes: ['White-label', 'Prioritas produksi', 'Harga B2B'],
    price: 6200000,
    unit: '20 kg',
    categories: ['best-seller', 'paket-bisnis'],
    badge: 'MOQ 20 kg',
    imageAlt: 'Kantong kopi dan grinder di meja bar sebuah kafe.',
  },
];

export function filterProducts<T extends Product>(
  items: readonly T[],
  filter: CatalogFilter,
): T[] {
  if (filter === 'semua') {
    return [...items];
  }

  return items.filter((item) => item.categories.includes(filter));
}

export function getProductById(id: string): Product | undefined {
  return products.find((product) => product.id === id);
}

export function isProductId(value: string): value is ProductId {
  return (productIds as readonly string[]).includes(value);
}
