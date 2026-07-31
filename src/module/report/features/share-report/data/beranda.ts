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

/** Satu-satunya sumber link "Halo RT" — bottom nav dan CTA di dialog tunggakan. */
export const waPakRtUrl = `https://wa.me/${berandaSummary.waPakRt}`;

/** Tahun berjalan — jadi label mode kedua pada chart arus kas. */
export const CASH_YEAR = 2026;

/** Jumlah bulan pada mode "3 Bulan". */
export const CASH_RECENT_MONTHS = 3;

export type CashMonth = {
  /** YYYY-MM */
  period: string;
  pemasukan: number; // iuran + operasional
  pengeluaran: number;
};

// Januari–Juli 2026 saja: Juli adalah periode laporan berjalan, jadi tidak ada
// bulan setelahnya. Angka Juli sama persis dengan laporan keuangan
// (pemasukan 27.800.000 = 19.500.000 iuran + 8.300.000 operasional,
// pengeluaran 20.200.000). Bulan lain variasi yang masuk akal — tidak ada
// laporan keuangan yang ditampilkan untuk bulan tersebut.
export const monthlyCash: CashMonth[] = [
  { period: '2026-01', pemasukan: 24_900_000, pengeluaran: 18_600_000 },
  { period: '2026-02', pemasukan: 25_600_000, pengeluaran: 19_100_000 },
  { period: '2026-03', pemasukan: 23_800_000, pengeluaran: 20_400_000 },
  { period: '2026-04', pemasukan: 26_400_000, pengeluaran: 19_500_000 },
  { period: '2026-05', pemasukan: 26_900_000, pengeluaran: 19_800_000 },
  // Juni — bulan tanpa pemasukan operasional sama sekali; pengeluaran melampaui
  // pemasukan, jadi kedua garis menyilang (berguna untuk cek tampilan).
  { period: '2026-06', pemasukan: 19_700_000, pengeluaran: 20_200_000 },
  { period: '2026-07', pemasukan: 27_800_000, pengeluaran: 20_200_000 },
];

export type Peraturan = {
  /** Dipakai apa adanya sebagai segmen URL halaman detail. */
  id: string;
  title: string;
  /** Berlaku sejak — ISO date */
  date: string;
  excerpt: string;
  /** Foto sampul kartu — dummy dari Pexels (bebas pakai, tanpa atribusi). */
  image: string;
  /** Isi lengkap sebagai rich text. HTML statis milik sendiri (bukan input warga
   *  atau BE), jadi dirender apa adanya tanpa sanitizer. Kalau kelak datang dari
   *  API, sanitasi dulu sebelum masuk ke sini. */
  body: string;
};

// w=800 sudah cukup: kartu terlebar ~360px @2x, ambil lebih besar cuma bikin
// warga (mayoritas mobile data) unduh piksel yang tidak pernah terlihat.
const pexels = (path: string) =>
  `https://images.pexels.com/photos/${path}?auto=compress&cs=tinysrgb&w=800`;

// Tiga peraturan yang berlaku di RT ini. Nominal & istilahnya sengaja sama
// dengan dua laporan (iuran Rp 35.000/bulan sejak Feb 2026, iuran insidentil
// HUT RI & Kas Kematian) supaya warga tidak menemukan dua angka berbeda.
export const peraturan: Peraturan[] = [
  {
    id: 'keamanan-lingkungan',
    title: 'Peraturan Keamanan Lingkungan',
    date: '2026-02-01',
    excerpt:
      'Ronda malam, tamu menginap, dan penggunaan portal perumahan. Berlaku untuk seluruh kepala keluarga di RT 004/08.',
    image: pexels('14698884/pexels-photo-14698884.jpeg'),
    body: `
      <h3>1. Ronda Malam</h3>
      <p>Setiap kepala keluarga wajib mengikuti jadwal ronda yang disusun pengurus RT per blok.</p>
      <ul>
        <li>Ronda dilaksanakan pukul <strong>22.00 - 03.00 WIB</strong>, dua orang per giliran.</li>
        <li>Giliran yang berhalangan wajib mencari pengganti dari blok yang sama, bukan membatalkan.</li>
        <li>Warga yang tiga kali berturut-turut tidak hadir tanpa pengganti dikenakan iuran pengganti ronda <strong>Rp 50.000</strong> per giliran, masuk ke pos Keamanan Lingkungan.</li>
      </ul>

      <h3>2. Tamu dan Penghuni Baru</h3>
      <p>Tamu yang menginap lebih dari <strong>1x24 jam</strong> wajib dilaporkan ke Ketua RT oleh warga yang menerima tamu.</p>
      <ul>
        <li>Penghuni baru (pemilik maupun kontrak) melapor paling lambat <strong>7 hari</strong> setelah menempati rumah, dengan menyerahkan fotokopi KTP.</li>
        <li>Pemilik rumah bertanggung jawab atas penghuni yang menyewa rumahnya, termasuk kewajiban iuran bulanan.</li>
      </ul>

      <h3>3. Portal dan Akses Kendaraan</h3>
      <ul>
        <li>Portal ditutup pukul <strong>23.00 WIB</strong> dan dibuka kembali pukul <strong>05.00 WIB</strong>.</li>
        <li>Kendaraan pengangkut barang di atas 4 ton hanya boleh masuk pukul 08.00 - 16.00 dengan izin pengurus.</li>
        <li>Kendaraan warga diparkir di halaman rumah masing-masing; badan jalan harus tetap bisa dilalui mobil pemadam.</li>
      </ul>

      <p><em>Peraturan ini merupakan hasil rapat warga dan berlaku sampai ada perubahan yang disepakati pada rapat berikutnya.</em></p>
    `,
  },
  {
    id: 'kebersihan-lingkungan',
    title: 'Peraturan Kebersihan Lingkungan',
    date: '2026-02-01',
    excerpt:
      'Pengelolaan sampah rumah tangga, kerja bakti bulanan, dan perawatan saluran air di lingkungan RT.',
    image: pexels(
      '37595624/pexels-photo-37595624/free-photo-of-community-cleanup-effort-in-jawa-barat.jpeg'
    ),
    body: `
      <h3>1. Sampah Rumah Tangga</h3>
      <ul>
        <li>Sampah dikeluarkan ke depan rumah paling lambat pukul <strong>06.00 WIB</strong> pada hari pengangkutan: <strong>Senin, Rabu, dan Jumat</strong>.</li>
        <li>Sampah wajib terbungkus rapat. Sampah basah dan kering dipisah untuk memudahkan petugas.</li>
        <li><strong>Dilarang</strong> membakar sampah dan membuang sampah ke saluran air atau lahan kosong.</li>
        <li>Biaya pengangkutan sudah termasuk dalam iuran kebersihan yang tercatat pada laporan keuangan RT.</li>
      </ul>

      <h3>2. Kerja Bakti</h3>
      <p>Kerja bakti dilaksanakan setiap <strong>Minggu pertama</strong> tiap bulan, pukul 07.00 WIB, diwakili minimal satu orang per rumah.</p>
      <ul>
        <li>Fokus kegiatan: pembersihan saluran air, pemangkasan tanaman, dan perawatan fasilitas bersama.</li>
        <li>Peralatan disediakan pengurus; warga cukup membawa alat pribadi bila punya.</li>
      </ul>

      <h3>3. Halaman dan Saluran Air</h3>
      <ul>
        <li>Setiap warga merawat kebersihan halaman dan saluran air di depan rumahnya masing-masing.</li>
        <li>Renovasi rumah wajib memastikan puing dan material tidak menutup saluran air maupun badan jalan.</li>
        <li>Kerusakan fasilitas umum akibat kegiatan pribadi menjadi tanggung jawab warga yang bersangkutan.</li>
      </ul>
    `,
  },
  {
    id: 'iuran-warga',
    title: 'Peraturan Iuran Warga',
    date: '2026-02-01',
    excerpt:
      'Besaran iuran bulanan, cara pembayaran, iuran insidentil, dan ketentuan bagi warga yang menunggak.',
    image: pexels(
      '31679218/pexels-photo-31679218/free-photo-of-hand-holding-indonesian-rupiah-banknotes.jpeg'
    ),
    body: `
      <h3>1. Iuran Bulanan</h3>
      <ul>
        <li>Iuran warga sebesar <strong>Rp 35.000 per bulan</strong> per rumah, berlaku sejak Februari 2026 (sebelumnya Rp 30.000) sesuai keputusan rapat warga.</li>
        <li>Iuran dibayarkan paling lambat <strong>tanggal 10</strong> setiap bulan.</li>
        <li>Iuran digunakan untuk keamanan lingkungan, kebersihan dan pengangkutan sampah, serta perawatan fasilitas bersama.</li>
      </ul>

      <h3>2. Cara Pembayaran</h3>
      <ul>
        <li>Tunai kepada Bendahara RT, atau transfer ke rekening kas RT (BCA) dan QRIS resmi RT.</li>
        <li>Setiap pembayaran dicatat dan dapat dicek warga melalui menu <strong>Laporan Iuran</strong>.</li>
        <li>Rekapitulasi pemasukan dan pengeluaran dirilis setiap bulan pada menu <strong>Laporan Keuangan</strong>.</li>
      </ul>

      <h3>3. Iuran Insidentil</h3>
      <p>Iuran di luar iuran bulanan hanya dipungut atas hasil rapat warga, misalnya:</p>
      <ul>
        <li><strong>Kas Kematian</strong> — dihimpun saat ada warga yang meninggal dunia.</li>
        <li><strong>Iuran HUT RI</strong> — Rp 25.000 per KK menjelang 17 Agustus.</li>
      </ul>

      <h3>4. Tunggakan</h3>
      <ul>
        <li>Pengurus menyampaikan pengingat kepada warga yang menunggak lebih dari <strong>3 bulan</strong>.</li>
        <li>Warga yang mengalami kesulitan pembayaran dapat mengajukan keringanan atau cicilan kepada Ketua RT — tidak ada sanksi bagi yang berterus terang.</li>
        <li>Data tunggakan bersifat terbuka bagi warga RT dan hanya digunakan untuk keperluan administrasi RT.</li>
      </ul>
    `,
  },
];

export const findPeraturan = (id: string | undefined) => peraturan.find((p) => p.id === id) ?? null;
