// Beranda data for the public share landing — one coherent story with the two
// reports: RT 004/08 - BERTAKWA, period Juli 2026.
// - saldoKas === laporan keuangan saldoAkhir.total (37.350.000)
// - current-month chart totals === laporan keuangan figures:
//     iuran 19.500.000 (Iuran Warga), operasional 8.300.000 (kebersihan+sewa+lainnya),
//     pengeluaran 20.200.000. (pemasukan 27.800.000 = penerimaan total)
// - announcementCount === announcements.length, and items reference the real reports.

export const berandaSummary = {
  saldoKas: 37_350_000, // = laporan keuangan saldoAkhir.total
  hunian: 143, // rumah: 11 blok (A..K), 8–18 KK per blok
  warga: 143, // total penghuni; 92 di antaranya menunggak (lihat laporan tunggakan)
  rtName: 'RT 004 / RW 08 — BERTAKWA',
  perumahan: 'Perumahan Bumi Bertakwa',
  alamat: 'RT 004/08',
  /** Ketua RT WhatsApp, international format without '+' (wa.me). */
  waPakRt: '6281234567890',
};

// Weekly buckets shown on the cash-flow chart (day-of-month ranges).
const FOUR_WEEK_LABELS = ['01–07', '08–14', '15–21', '22–28'];

export const DEFAULT_CASH_PERIOD = '2026-07';

export type CashMonth = {
  /** YYYY-MM */
  period: string;
  weekLabels: string[];
  iuran: number[]; // Pemasukan iuran per week
  operasional: number[]; // Pemasukan operasional per week
  pengeluaran: number[]; // Pengeluaran per week
};

// Consecutive months. Juli remains the initially selected report period and its
// per-series sums equal the laporan keuangan totals. Other months are plausible
// variations (no keuangan statement is shown for them).
export const monthlyCash: CashMonth[] = [
  {
    period: '2026-04',
    weekLabels: [...FOUR_WEEK_LABELS],
    iuran: [4_600_000, 4_900_000, 4_300_000, 4_800_000], // 18.600.000
    operasional: [2_600_000, 0, 2_600_000, 2_600_000], // 7.800.000 (pekan tanpa operasional)
    pengeluaran: [4_800_000, 5_100_000, 4_600_000, 5_000_000], // 19.500.000
  },
  {
    period: '2026-05',
    weekLabels: [...FOUR_WEEK_LABELS],
    iuran: [4_800_000, 4_500_000, 5_000_000, 4_600_000], // 18.900.000
    operasional: [2_000_000, 1_900_000, 2_100_000, 2_000_000], // 8.000.000
    pengeluaran: [5_000_000, 4_900_000, 5_200_000, 4_700_000], // 19.800.000
  },
  {
    // Juni 2026 — contoh bulan tanpa pemasukan operasional sama sekali (total Rp 0),
    // hanya iuran warga yang masuk. Berguna untuk mengecek tampilan garis nol.
    period: '2026-06',
    weekLabels: [...FOUR_WEEK_LABELS],
    iuran: [5_000_000, 4_700_000, 5_100_000, 4_900_000], // 19.700.000
    operasional: [0, 0, 0, 0], // 0 (sebulan penuh tanpa pemasukan operasional)
    pengeluaran: [5_100_000, 5_300_000, 4_800_000, 5_000_000], // 20.200.000
  },
  {
    // Juli 2026 (default) — totals match laporan keuangan.
    period: DEFAULT_CASH_PERIOD,
    weekLabels: [...FOUR_WEEK_LABELS],
    iuran: [5_200_000, 4_800_000, 4_900_000, 4_600_000], // 19.500.000
    operasional: [2_800_000, 0, 2_800_000, 2_700_000], // 8.300.000 (pekan tanpa operasional)
    pengeluaran: [5_000_000, 5_400_000, 4_600_000, 5_200_000], // 20.200.000
  },
  {
    // Agustus 2026 — the 29–31 bucket demonstrates a five-week month.
    period: '2026-08',
    weekLabels: [...FOUR_WEEK_LABELS, '29–31'],
    iuran: [5_100_000, 4_700_000, 4_900_000, 4_600_000, 1_300_000], // 20.600.000
    operasional: [2_100_000, 0, 2_200_000, 2_000_000, 2_200_000], // 8.500.000 (pekan tanpa operasional)
    pengeluaran: [5_200_000, 4_900_000, 4_700_000, 5_000_000, 1_600_000], // 21.400.000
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

// Ordered newest-first; content ties back to the two reports and the incidental
// dues (HUT RI, Kas Kematian) that appear in laporan tunggakan.
export const announcements: Announcement[] = [
  {
    id: 'a1',
    title: 'Iuran HUT RI ke-81',
    date: '2026-07-20',
    excerpt:
      'Menyambut HUT Kemerdekaan RI ke-81 pada 17 Agustus, iuran insidentil sebesar Rp 25.000 per KK mulai dihimpun. Rincian tercatat pada laporan tunggakan iuran.',
    category: 'kegiatan',
  },
  {
    id: 'a2',
    title: 'Laporan Keuangan Juli 2026 Tersedia',
    date: '2026-07-18',
    excerpt:
      'Rekapitulasi kas bulan Juli telah dirilis: saldo kas RT kini Rp 37.350.000. Silakan buka menu Laporan Keuangan untuk rincian pemasukan dan pengeluaran.',
    category: 'keuangan',
  },
  {
    id: 'a3',
    title: 'Pengingat Tunggakan Iuran',
    date: '2026-07-15',
    excerpt:
      'Bagi warga yang belum melunasi iuran bulanan, mohon segera menyelesaikannya. Status tunggakan per warga dapat dicek pada menu Laporan Tunggakan Iuran.',
    category: 'keuangan',
  },
  {
    id: 'a4',
    title: 'Kerja Bakti Lingkungan',
    date: '2026-07-12',
    excerpt:
      'Dalam rangka menjaga kebersihan lingkungan, kami mengundang seluruh warga untuk berpartisipasi pada hari Minggu pagi.',
    category: 'kegiatan',
  },
  {
    id: 'a5',
    title: 'Jadwal Ronda Malam',
    date: '2026-07-05',
    excerpt:
      'Jadwal ronda periode Juli telah diperbarui. Mohon setiap kepala keluarga memeriksa giliran masing-masing.',
    category: 'keamanan',
  },
];

// Unread badge count shown next to the section title (kept in sync with the list).
export const announcementCount = announcements.length;
