export interface FaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

export const faqs: readonly FaqItem[] = [
  {
    id: 'minimum-order',
    question: 'Berapa minimum order untuk pembelian B2B?',
    answer:
      'Pembelian B2B mulai dari 5 kg dan bisa terdiri dari beberapa origin. Untuk kebutuhan di bawah 5 kg, Anda tetap bisa memesan melalui katalog retail kami.',
  },
  {
    id: 'sampel',
    question: 'Apakah bisa meminta sampel sebelum order?',
    answer:
      'Bisa. Kami menyediakan sample pack berisi empat varian 100 g. Biaya sampel dan pengiriman akan dikonfirmasi melalui WhatsApp sebelum dikirim.',
  },
  {
    id: 'pengiriman',
    question: 'Kapan kopi dikirim setelah dipanggang?',
    answer:
      'Kami memanggang sesuai pesanan. Kopi biasanya dikirim maksimal 48 jam setelah tanggal roast, Senin sampai Sabtu, dengan kurir yang bisa dilacak.',
  },
  {
    id: 'konsistensi',
    question: 'Bagaimana konsistensi rasa antar batch dijaga?',
    answer:
      'Setiap batch melewati QC cupping dan pencatatan profil roast. Jika ada penyimpangan rasa, batch tersebut tidak dikirim ke mitra.',
  },
  {
    id: 'white-label',
    question: 'Apakah tersedia layanan white-label?',
    answer:
      'Ya, mulai paket 20 kg. Anda bisa memakai label dan kemasan brand sendiri. Tim kami membantu proses desain label dan uji coba kemasan.',
  },
  {
    id: 'pembayaran',
    question: 'Metode pembayaran apa saja yang diterima?',
    answer:
      'Transfer bank dan QRIS untuk semua pesanan. Mitra B2B yang sudah terdaftar dapat menggunakan termin pembayaran sesuai kesepakatan.',
  },
];
