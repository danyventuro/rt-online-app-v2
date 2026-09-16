// View-model types for the public share reports (laporan keuangan & tunggakan iuran).
// These are FE-owned shapes; the API layer maps whatever the BE returns into them.

export type ShareRt = {
  /** e.g. "RT 02 RW 01" */
  name: string;
  logoUrl: string | null;
  bannerUrl?: string | null;
  /** e.g. "RT VENTURO" */
  housingName?: string | null;
  /** e.g. "Jl. Melati No. 123, Kota Malang" */
  address?: string | null;
};

// ----------------------------------------------------------------------
// Laporan Keuangan

export type KeuanganLine = {
  label: string;
  amount: number;
  /** Nested breakdown, e.g. "Iuran Warga" split per blok. */
  children: KeuanganLine[];
};

export type KeuanganSection = {
  lines: KeuanganLine[];
  total: number;
};

export type LaporanKeuanganData = {
  rt: ShareRt | null;
  /** Report period (YYYY-MM) when the BE provides it; drives the header label in BE mode. */
  period?: string | null;
  /** Opening balance per storage (Kas, bank, QRIS, ...). */
  saldoAwal: KeuanganSection;
  /** Money in, by category. */
  penerimaan: KeuanganSection;
  /** Money out, by category. */
  pengeluaran: KeuanganSection;
  /** Closing balance per storage. */
  saldoAkhir: KeuanganSection;
};

export type LaporanKeuanganParams = {
  token: string;
  /** YYYY-MM — kosong = ambil bulan paling akhir / periode sheet saat ini. */
  startMonth?: string;
  isStandalone?: boolean;
};

/** Satu titik grafik tren: total Pemasukan & Pengeluaran sebuah bulan (Rp). */
export type KeuanganTrendPoint = {
  /** YYYY-MM */
  periode: string;
  pemasukan: number;
  pengeluaran: number;
};

/** Satu panggilan endpoint `/laporan-keuangan/trend` (baca Postgres, bukan flip sheet). */
export type LaporanKeuanganTrendParams = {
  token: string;
  /** Jumlah bulan terakhir (3 atau 12). */
  bulan: number;
};

// ----------------------------------------------------------------------
// Laporan Tunggakan Iuran

export type TunggakanDetail = {
  /** e.g. 2026 — null when the BE only sends a label. */
  year: number | null;
  label: string | null;
  amount: number;
};

export type TunggakanWarga = {
  id: string;
  name: string;
  /** House code, e.g. "BER-A-113". */
  houseCode: string | null;
  photoUrl: string | null;
  /** YYYY-MM-DD of the last payment, when parseable. */
  lastPaymentDate?: string | null;
  /** YYYY-MM of the last payment, when parseable. */
  lastPaymentMonth: string | null;
  /** Raw BE label for display fallback, e.g. "Des 2025". */
  lastPaymentLabel: string | null;
  monthlyAmount: number;
  monthlyDetails: TunggakanDetail[];
  incidentalAmount: number;
  incidentalDetails: TunggakanDetail[];
  totalAmount: number;
};

export type TunggakanBlok = {
  /** e.g. "BER-A" */
  code: string;
  wargaCount: number;
  totalAmount: number;
  monthlyAmount: number;
  incidentalAmount: number;
  items: TunggakanWarga[];
};

export type LaporanTunggakanData = {
  rt: ShareRt | null;
  /** Report period (YYYY-MM) when the BE provides it. */
  period: string | null;
  bloks: TunggakanBlok[];
};

export type LaporanTunggakanParams = {
  token: string;
};

// ----------------------------------------------------------------------
// Peraturan Warga — GET /api/peraturan (publik, tanpa share token). Isinya
// dokumen PDF milik RT; FE cuma menampilkannya, tidak pernah merender HTML BE.

export type Peraturan = {
  /** ID internal, hanya dipakai untuk kompatibilitas URL lama. */
  id: string;
  /** Segmen URL publik yang dibuat dari judul peraturan. */
  slug: string;
  title: string;
  /** Ringkasan singkat — teks biasa, bukan HTML. */
  summary: string | null;
  /** PDF peraturan; selalu ada (kontrak BE). */
  fileUrl: string;
  /** Banner halaman detail. Null = RT belum unggah, header pakai empty state. */
  imageUrl: string | null;
  /** Berlaku sejak — ISO date (YYYY-MM-DD). */
  effectiveFrom: string | null;
};

// ----------------------------------------------------------------------
// Info Warga — GET /api/info-warga (publik, tanpa share token).
// ----------------------------------------------------------------------

export type InfoWarga = {
  id: string;
  title: string;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
};

// ----------------------------------------------------------------------
// Bukti Pembayaran — GET /api/bukti/{kodeRef} (publik, tanpa token). Kode ref
// dicetak BE ke Google Sheet sebagai hyperlink bukti yang dibagikan ke warga,
// jadi halaman ini dibuka orang yang belum pernah login gate RT.

/** Satu bulan iuran yang dilunasi pembayaran ini. */
export type BuktiAlokasi = {
  /** Label bulan siap tampil dari BE, mis. "April 2026". */
  bulan: string;
  bayar: number;
};

export type BuktiPembayaran = {
  /** Nomor bukti; sama dengan segmen URL-nya, mis. "PI/rt-02-rw-01/004/09/2026". */
  kodeRef: string;
  /** Tanggal siap tampil dari BE, mis. "Selasa, 01 Sep 2026". FE tidak memformat ulang. */
  tanggalTampil: string | null;
  /** "YYYY-MM-DD HH:mm:ss" — jam transaksi, pelengkap tanggalTampil. */
  waktu: string | null;
  /** Kode rumah + nama, mis. "D-16A PARNYOTO". */
  wargaLabel: string | null;
  perihal: string | null;
  kegiatan: string | null;
  total: number;
  /** Nominal sebelum kode unik. Sama dengan `total` kalau `sufiks` null. */
  base: number;
  /** Kode unik penanda transfer; null kalau pembayarannya tunai. */
  sufiks: number | null;
  status: string | null;
  rt: {
    slug: string | null;
    namaRt: string | null;
    /** Bisa null (RT belum mengisi) — bisa berupa URL gambar atau teks. */
    profilRt: string | null;
    profilRw: string | null;
  } | null;
  /** Bisa kosong: pembayaran yang tidak dipecah per bulan. */
  alokasi: BuktiAlokasi[];
};

// ----------------------------------------------------------------------
// RT Profile — resolved via /:slug/beranda public link (GET /api/rt-profile/by-slug).
// `hasSheet` says this RT is wired to a real Google Sheet and therefore has
// financial/warga data at all; false = profile-only (created via the mobile
// admin app, never connected to a sheet), so financial pages have nothing to
// show for it. The sheet id ITSELF is deliberately not exposed here: it used to
// be, and since the slug is meant to be shared freely, anyone could trade a
// slug for the sheet id and read that RT's finances without the password.

export type RtProfile = {
  id: number;
  nama: string;
  alamat: string | null;
  bannerUrl: string | null;
  waAdmin: string | null;
  /** Nomor WA yang tersambung ke chatbot Hubung.id (rt_state.no_hubung) — target "Halo RT". */
  noHubung: string | null;
  slug: string | null;
  hasSheet: boolean;
};
