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
  /** YYYY-MM */
  startMonth: string;
};

/** One month of the beranda arrears trend chart, aggregated from the dues report. */
export type TunggakanTrendPoint = {
  /** YYYY-MM */
  month: string;
  /** Total tunggakan iuran bulan itu (Rp). */
  amount: number;
  /** Jumlah warga yang masih menunggak di bulan itu. */
  warga: number;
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
// RT Profile — resolved via /:slug/beranda public link (GET /api/rt-profile/by-slug).
// `sheetId` is the RT's actual data token (== share_token used by
// /laporan-keuangan and /laporan-tunggakan-iuran): non-null means this RT is
// wired to a real Google Sheet and has real financial/warga data. Null means
// profile-only (created via the mobile admin app, never connected to a sheet) —
// financial pages have nothing to show for it.

export type RtProfile = {
  id: number;
  nama: string;
  alamat: string | null;
  bannerUrl: string | null;
  waAdmin: string | null;
  slug: string | null;
  sheetId: string | null;
};
