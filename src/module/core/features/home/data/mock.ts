// Dummy data for the warga Beranda. Illustrative only — no real backend yet.

export const berandaSummary = {
  saldoKas: 19_696_500,
  hunian: 52,
  warga: 143,
  unitCode: 'A-28',
  rtName: 'RT 05 / RW 08 — Griya Venturo',
};

// Weekly buckets shown on the cash-flow chart (day-of-month ranges).
export const WEEK_LABELS = ['01–07', '08–14', '15–21', '22–28'];

export type CashMonth = {
  iuran: number[]; // Pemasukan iuran per week
  operasional: number[]; // Pemasukan operasional per week
  pengeluaran: number[]; // Pengeluaran per week
};

// Consecutive months, last entry = current month (index maps to a dayjs offset in the view).
export const monthlyCash: CashMonth[] = [
  {
    iuran: [980_000, 1_120_000, 860_000, 940_000],
    operasional: [260_000, 180_000, 320_000, 150_000],
    pengeluaran: [420_000, 510_000, 380_000, 610_000],
  },
  {
    iuran: [1_240_000, 900_000, 1_050_000, 720_000],
    operasional: [300_000, 240_000, 190_000, 280_000],
    pengeluaran: [560_000, 470_000, 620_000, 390_000],
  },
  {
    iuran: [1_100_000, 1_320_000, 780_000, 1_010_000],
    operasional: [210_000, 350_000, 260_000, 190_000],
    pengeluaran: [480_000, 540_000, 500_000, 460_000],
  },
  {
    iuran: [1_300_000, 900_000, 1_100_000, 780_000],
    operasional: [420_000, 300_000, 350_000, 210_000],
    pengeluaran: [520_000, 610_000, 480_000, 540_000],
  },
];

export type AnnouncementCategory = 'kegiatan' | 'keuangan' | 'keamanan' | 'umum';

export type Announcement = {
  id: string;
  title: string;
  date: string; // ISO date
  excerpt: string;
  category: AnnouncementCategory;
};

export const announcements: Announcement[] = [
  {
    id: 'a1',
    title: 'Kerja Bakti Lingkungan',
    date: '2026-07-19',
    excerpt:
      'Dalam rangka menjaga kebersihan lingkungan, kami mengundang seluruh warga untuk berpartisipasi pada hari Minggu pagi.',
    category: 'kegiatan',
  },
  {
    id: 'a2',
    title: 'Laporan Kas Bulan Juni',
    date: '2026-07-05',
    excerpt:
      'Rekapitulasi pemasukan iuran dan pengeluaran operasional bulan Juni telah tersedia. Silakan cek pada menu keuangan.',
    category: 'keuangan',
  },
  {
    id: 'a3',
    title: 'Jadwal Ronda Malam',
    date: '2026-07-02',
    excerpt:
      'Jadwal ronda periode Juli telah diperbarui. Mohon setiap kepala keluarga memeriksa giliran masing-masing.',
    category: 'keamanan',
  },
  {
    id: 'a4',
    title: 'Perbaikan Lampu Jalan Blok C',
    date: '2026-06-28',
    excerpt:
      'Perbaikan penerangan jalan umum di Blok C akan dilaksanakan pekan ini. Terima kasih atas pengertiannya.',
    category: 'umum',
  },
];

// Unread badge count shown next to the section title.
export const announcementCount = 13;
