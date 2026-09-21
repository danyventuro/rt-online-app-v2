import type {
  ShareRt,
  Peraturan,
  RtProfile,
  KeuanganLine,
  TunggakanBlok,
  TunggakanWarga,
  TunggakanDetail,
  KeuanganSection,
  BuktiPembayaran,
  KeuanganTrendPoint,
  LaporanKeuanganData,
  LaporanTunggakanData,
  LaporanKeuanganParams,
  LaporanTunggakanParams,
  LaporanKeuanganTrendParams,
} from '../types';

import { CONFIG } from 'src/shared/config';
import axios, { endpoints, withoutAuthRefresh } from 'src/shared/lib/axios';

import { berandaSummary, shareRtFallback } from '../data/beranda';
import {
  localLaporanKeuangan,
  localLaporanTunggakan,
  LOCAL_KEUANGAN_MONTHS,
  localLaporanKeuanganByMonth,
} from '../data/local';

// ----------------------------------------------------------------------
// The share endpoints are consumed by anonymous visitors via a share token,
// so every request goes out with `withoutAuthRefresh` (a 401 here must never
// trigger the JWT refresh loop).
//
// The BE contract is frozen and documented in RTOnline-Express/INTEGRASI-FE-BE.md
// §2 — the field names below mirror it 1:1. Do not add "just in case" aliases:
// a name that stops matching must fail loudly in review, not silently map to
// 0/null. Change the contract doc first, then both sides.
//
// Fields the BE does not send yet (contract § 2.2, gaps G4/G5) are read here
// anyway so they light up without an FE change once the BE ships them:
// `iuran_isidentil`, `foto`, `pembayaran_terakhir`, `rt.bannerUrl`.
// ----------------------------------------------------------------------

// A share page falls back to the bundled demo data whenever there is no report
// BE configured, or the visitor has no real share token (the pages substitute
// `'local'` in demo mode). Only a real token + a configured BE hits the network,
// so the default build keeps working entirely on local data.
export function isLocalReport(token: string | null): boolean {
  return !CONFIG.reportServerUrl || !token || token === 'local';
}

// Laporan keuangan & tunggakan dijaga di server (middleware/share-auth di
// rtonline-api-v2): tenant-nya diturunkan dari JWT hasil gate password.
// Kredensialnya SELALU JWT sesi, dikirim sebagai Bearer — jalur `share_token`
// di query sudah dihapus seluruhnya. Dulu jalur itu menukar sheetId jadi data
// tanpa password sama sekali, dan sheetId-nya sendiri dibagikan publik lewat
// by-slug; sekarang tidak ada kredensial lain yang diterima.
function shareRequestConfig(token: string, params: Record<string, unknown> = {}) {
  return withoutAuthRefresh({
    baseURL: CONFIG.reportServerUrl,
    params,
    headers: { Authorization: `Bearer ${token}` },
  });
}

function isObj(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The BE sends some amounts as formatted strings ("1.500.000"), so parse both. */
function toNumber(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value.replace(/\./g, '').replace(',', '.'));
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function toStr(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

function toArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function isPresent<T>(value: T | null): value is T {
  return value !== null;
}

/** Both endpoints answer `{ data: <payload> }`. */
function unwrapRoot(raw: unknown): Record<string, unknown> {
  const payload = isObj(raw) && isObj(raw.data) ? raw.data : raw;
  return isObj(payload) ? payload : {};
}

function mapRt(raw: unknown): ShareRt | null {
  if (!isObj(raw)) return null;
  const housingName = toStr(raw.perumahan);
  const address = toStr(raw.alamat);
  const name = toStr(raw.nama) ?? [address, housingName].filter(Boolean).join(' - ');
  if (!name) return null;
  // BE's RT has exactly one photo (rt_state.profil_banner_url) — same field
  // beranda already shows via RtProfile.bannerUrl. bannerUrl carries it here so
  // laporan-keuangan/tunggakan/warga show the same banner without polluting logoUrl.
  const bannerUrl = toStr(raw.bannerUrl) ?? toStr(raw.banner_url) ?? toStr(raw.profil_banner_url);
  return { name, logoUrl: null, bannerUrl, housingName, address };
}

const MONTH_ABBREV_ID: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  mei: 5,
  may: 5,
  jun: 6,
  jul: 7,
  agu: 8,
  ags: 8,
  aug: 8,
  sep: 9,
  okt: 10,
  oct: 10,
  nov: 11,
  des: 12,
  dec: 12,
};

/** Parses "2026-06", "2026-06-15", "Jun 2026", "Juni 2026" → "YYYY-MM". */
export function parseMonth(value: string | null): string | null {
  if (!value) return null;
  const iso = value.match(/^(\d{4})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}`;
  const label = value.match(/^([A-Za-z]{3})[a-z]*\.?\s+(\d{4})$/);
  if (label) {
    const month = MONTH_ABBREV_ID[label[1].toLowerCase()];
    if (month) return `${label[2]}-${String(month).padStart(2, '0')}`;
  }
  return null;
}

export function parseDate(value: string | null): string | null {
  if (!value) return null;
  const iso = value.match(/^(\d{4}-\d{2}-\d{2})/);
  if (iso) return iso[1];
  return null;
}

// ----------------------------------------------------------------------
// Laporan Keuangan — contract §2.1

function mapKeuanganLine(raw: unknown): KeuanganLine | null {
  if (!isObj(raw)) return null;
  const label = toStr(raw.nama);
  if (!label) return null;
  return {
    label,
    amount: toNumber(raw.jumlah),
    children: toArray(raw.children).map(mapKeuanganLine).filter(isPresent),
  };
}

function mapKeuanganSection(raw: unknown): KeuanganSection {
  const section = isObj(raw) ? raw : {};
  const lines = toArray(section.items).map(mapKeuanganLine).filter(isPresent);

  return {
    lines,
    total:
      section.total !== undefined
        ? toNumber(section.total)
        : lines.reduce((sum, line) => sum + line.amount, 0),
  };
}

export async function getLaporanKeuangan(
  params: LaporanKeuanganParams
): Promise<LaporanKeuanganData> {
  if (isLocalReport(params.token)) {
    // Clamp the requested month into the available demo range so the returned
    // statement always matches a real key (no month-label / data drift).
    const months = LOCAL_KEUANGAN_MONTHS;
    const first = months[0];
    const last = months[months.length - 1];
    const target = params.startMonth ?? last;
    const key = target < first ? first : target > last ? last : target;
    const result = structuredClone(localLaporanKeuanganByMonth[key] ?? localLaporanKeuangan);
    result.period = key;
    return result;
  }

  // `start_month` dihormati BE untuk SEMUA bulan, tak terkecuali bulan berjalan —
  // sejak RO-2005 respons tidak lagi mengikuti sel aktif `Laporan Keuangan!B4:C4`
  // di sheet (INTEGRASI-FE-BE.md §2.1). Bulan berjalan disajikan dari snapshot
  // Postgres bulan itu, bulan lain lewat flip sel periode yang deterministik.
  // Tanpa start_month, BE mengembalikan SALDO AKHIR BULAN PALING AKHIR (beranda).
  const queryParams = params.startMonth ? { start_month: params.startMonth } : {};
  const res = await axios.get<unknown>(
    endpoints.report.share.laporanKeuangan,
    shareRequestConfig(params.token, queryParams)
  );
  const root = unwrapRoot(res.data);

  return {
    rt: mapRt(root.rt),
    period: parseMonth(toStr(root.periode)),
    saldoAwal: mapKeuanganSection(root.saldo_awal),
    penerimaan: mapKeuanganSection(root.penerimaan),
    pengeluaran: mapKeuanganSection(root.pengeluaran),
    saldoAkhir: mapKeuanganSection(root.saldo_akhir),
  };
}

export async function getLaporanKeuanganWhatsapp(
  params: LaporanKeuanganParams
): Promise<LaporanKeuanganData> {
  const res = await axios.get<unknown>(
    endpoints.report.whatsapp.laporanKeuangan,
    shareRequestConfig(params.token, { start_month: params.startMonth })
  );
  const root = unwrapRoot(res.data);

  return {
    rt: mapRt(root.rt),
    period: parseMonth(toStr(root.periode)),
    saldoAwal: mapKeuanganSection(root.saldo_awal),
    penerimaan: mapKeuanganSection(root.penerimaan),
    pengeluaran: mapKeuanganSection(root.pengeluaran),
    saldoAkhir: mapKeuanganSection(root.saldo_akhir),
  };
}

// Graf tren beranda: SATU panggilan yang dibaca dari snapshot bulanan Postgres
// (worker/backfill yang mengisinya) — bukan N request per bulan yang bikin BE
// mem-flip sel periode sheet tiap bulan lampau (lambat, bisa 504). Mode demo
// memakai dataset bulanan yang sudah tersedia.
export async function getLaporanKeuanganTrend(
  params: LaporanKeuanganTrendParams
): Promise<KeuanganTrendPoint[]> {
  if (isLocalReport(params.token)) {
    const months = LOCAL_KEUANGAN_MONTHS.slice(-params.bulan);
    return months
      .map((month) => {
        const report = localLaporanKeuanganByMonth[month] ?? localLaporanKeuangan;
        return {
          periode: month,
          pemasukan: report.penerimaan.total,
          pengeluaran: report.pengeluaran.total,
        };
      })
      .filter((point) => point.pemasukan !== 0 || point.pengeluaran !== 0);
  }

  const res = await axios.get<unknown>(
    endpoints.report.share.laporanKeuanganTrend,
    shareRequestConfig(params.token, { bulan: params.bulan })
  );
  const root = unwrapRoot(res.data);
  const points = Array.isArray(root.points) ? root.points : [];

  return points
    .map((raw) => {
      if (!isObj(raw)) return null;
      const periode = toStr(raw.periode);
      if (!periode) return null;
      return {
        periode,
        pemasukan: toNumber(raw.pemasukan),
        pengeluaran: toNumber(raw.pengeluaran),
      };
    })
    .filter(isPresent);
}

// ----------------------------------------------------------------------
// Laporan Tunggakan Iuran — contract §2.2

function mapTunggakanDetail(raw: unknown): TunggakanDetail | null {
  if (!isObj(raw)) return null;
  const amount = toNumber(raw.jumlah);
  const year = raw.tahun === undefined ? null : Math.trunc(toNumber(raw.tahun)) || null;
  const label = toStr(raw.label);
  if (amount === 0 && year === null && label === null) return null;
  return { year, label, amount };
}

/** One dues bucket: `{ total, detail[] }` (`iuran_bulanan` / `iuran_isidentil`). */
function mapDuesBucket(raw: unknown): { amount: number; details: TunggakanDetail[] } {
  if (!isObj(raw)) return { amount: 0, details: [] };
  const details = toArray(raw.detail).map(mapTunggakanDetail).filter(isPresent);

  return {
    amount:
      raw.total !== undefined
        ? toNumber(raw.total)
        : details.reduce((sum, detail) => sum + detail.amount, 0),
    details,
  };
}

function mapTunggakanWarga(raw: unknown, fallbackId: string): TunggakanWarga | null {
  if (!isObj(raw)) return null;
  const name = toStr(raw.nama);
  if (!name) return null;

  const monthly = mapDuesBucket(raw.iuran_bulanan);
  const incidental = mapDuesBucket(raw.iuran_isidentil);
  const lastPaymentLabel = toStr(raw.pembayaran_terakhir);

  return {
    // The BE sends no per-warga id; position within the report is the identity.
    id: fallbackId,
    name,
    houseCode: toStr(raw.kode),
    photoUrl: toStr(raw.foto),
    lastPaymentMonth: parseMonth(lastPaymentLabel),
    lastPaymentDate: parseDate(lastPaymentLabel),
    lastPaymentLabel,
    monthlyAmount: monthly.amount,
    monthlyDetails: monthly.details,
    incidentalAmount: incidental.amount,
    incidentalDetails: incidental.details,
    totalAmount: raw.total !== undefined ? toNumber(raw.total) : monthly.amount + incidental.amount,
  };
}

function mapTunggakanBlok(raw: unknown, index: number): TunggakanBlok | null {
  if (!isObj(raw)) return null;
  const code = toStr(raw.blok);
  if (!code) return null;

  const items = toArray(raw.warga)
    .map((item, i) => mapTunggakanWarga(item, `${code}-${index}-${i}`))
    .filter(isPresent);

  return {
    code,
    wargaCount: items.length,
    totalAmount: items.reduce((sum, item) => sum + item.totalAmount, 0),
    monthlyAmount: items.reduce((sum, item) => sum + item.monthlyAmount, 0),
    incidentalAmount: items.reduce((sum, item) => sum + item.incidentalAmount, 0),
    items,
  };
}

export async function getLaporanTunggakan(
  params: LaporanTunggakanParams
): Promise<LaporanTunggakanData> {
  if (isLocalReport(params.token)) return structuredClone(localLaporanTunggakan);

  const res = await axios.get<unknown>(
    endpoints.report.share.laporanTunggakanIuran,
    shareRequestConfig(params.token)
  );
  const root = unwrapRoot(res.data);

  return {
    rt: mapRt(root.rt),
    period: parseMonth(toStr(root.periode)),
    bloks: toArray(root.items).map(mapTunggakanBlok).filter(isPresent),
  };
}

// ----------------------------------------------------------------------
// Peraturan Warga — GET /api/peraturan?slug=<slug> (publik, tanpa JWT).
// Payload `{ data: [...] }`, jadi tidak lewat unwrapRoot() yang cuma menerima
// objek. Peraturan tanpa judul atau tanpa PDF dibuang: kartunya akan mengarah
// ke halaman baca yang kosong.

function normalizeFileUrl(url: string): string {
  // Data lama (sebelum RO-1932) tersimpan http://…/api/files/xx, sedang FE https.
  // Origin check di getPeraturanFile() akan anggap beda origin → throw → viewer hilang.
  // Normalisasi di level mapping supaya PDF langsung ter-view tanpa migrasi DB manual.
  if (url.startsWith('http://')) return `https://${url.slice(7)}`;
  return url;
}

function mapPeraturan(raw: unknown): Peraturan | null {
  if (!isObj(raw)) return null;
  const id = typeof raw.id === 'number' ? String(raw.id) : toStr(raw.id);
  const slug = toStr(raw.slug) ?? id;
  const title = toStr(raw.judul) ?? toStr(raw.title);
  const rawFileUrl = toStr(raw.file_url) ?? toStr(raw.fileUrl);
  if (!id || !slug || !title || !rawFileUrl) return null;
  const fileUrl = normalizeFileUrl(rawFileUrl);

  return {
    id,
    slug,
    title,
    summary: toStr(raw.ringkasan) ?? toStr(raw.summary),
    fileUrl,
    imageUrl: toStr(raw.image_url) ?? toStr(raw.imageUrl),
    effectiveFrom: toStr(raw.berlaku_sejak) ?? toStr(raw.berlakuSejak),
  };
}

function baseUrl(): string {
  return CONFIG.reportServerUrl ?? '';
}

// ----------------------------------------------------------------------
// Info Warga — GET /api/info-warga?slug=<slug> (publik, tanpa JWT).
// ----------------------------------------------------------------------

export async function getInfoWarga(slug?: string | null): Promise<any[]> {
  const url = `${baseUrl()}/api/info-warga${slug ? `?slug=${slug}` : ''}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Gagal memuat info warga (${res.status})`);
  const json = (await res.json()) as { data?: any[] };
  return (json?.data ?? []).map((row) => ({
    id: String(row.id),
    title: String(row.judul || ''),
    description: row.deskripsi ? String(row.deskripsi) : null,
    startDate: row.tanggal_mulai ? String(row.tanggal_mulai) : null,
    endDate: row.tanggal_selesai ? String(row.tanggal_selesai) : null,
  }));
}

export async function getPeraturan(
  token: string | null,
  slug: string | null
): Promise<Peraturan[]> {
  // Tanpa BE laporan (build demo) daftarnya kosong, BUKAN contoh bawaan —
  // peraturan karangan yang tampil seolah milik RT ini lebih berbahaya
  // daripada daftar kosong.
  //
  // Scope per-RT WAJIB ikut: tanpa itu BE jatuh ke RT utama (id=1), jadi RT
  // mana pun yang dibuka warga akan menampilkan peraturan milik RT lain.
  // Endpoint ini memang publik (peraturan dibaca warga & app mobile), jadi
  // scope-nya `slug` — sheetId tidak lagi ada di tangan klien, dan `token`
  // sesi di sini berupa JWT yang bukan pengenal RT bagi endpoint publik.
  if (!CONFIG.reportServerUrl) return [];
  if (!slug && isLocalReport(token)) return [];

  // Tanpa slug lebih baik kosong daripada menebak: BE jatuh ke RT utama (id=1)
  // bila scope-nya hilang, dan peraturan RT lain yang tampil sebagai milik RT
  // ini lebih berbahaya daripada daftar kosong.
  if (!slug) return [];

  const res = await axios.get<unknown>(
    endpoints.report.peraturan,
    withoutAuthRefresh({
      baseURL: CONFIG.reportServerUrl,
      params: { slug },
    })
  );
  const root = isObj(res.data) ? res.data.data : res.data;
  return toArray(root).map(mapPeraturan).filter(isPresent);
}

// Berkas PDF-nya diambil sebagai blob, BUKAN dipasang langsung sebagai src
// <iframe>. Proxy di depan API mengirim `X-Frame-Options: SAMEORIGIN`, dan FE
// ada di origin lain (rtonline-v2 vs rtonline-api-v2), jadi framing langsung
// diblokir browser. Lewat blob: URL berkasnya jadi same-origin sehingga XFO
// tidak berlaku; yang mengizinkan pengambilannya adalah CORS, dan API sudah
// mengirim `Access-Control-Allow-Origin` untuk origin FE.
//
// SENGAJA `fetch` polos, BUKAN instance axios bersama. Interceptor request
// instance itu menempelkan `Authorization: Bearer <jwt>` ke SETIAP request tanpa
// melihat origin tujuan (shared/lib/axios.ts), dan withoutAuthRefresh() cuma
// mematikan retry 401 — header tidak disentuhnya. Dua akibatnya:
//   1. JWT sesi dashboard (milik CONFIG.serverUrl) ikut terkirim ke host lain,
//      yang alamatnya datang dari kolom `file_url` BE — bukan konstanta FE.
//   2. Authorization bukan header simple, jadi GET-nya berubah jadi preflight.
// `fetch` tanpa kredensial menghindari keduanya; berkasnya memang publik.
//
// Origin `fileUrl` dikunci ke allowlist: origin CONFIG.reportServerUrl (BE
// yang dikonfigurasi) + `FILE_URL_ALLOWED_ORIGINS` di bawah (host CDN BE
// production yang menyimpan PDF). mapPeraturan() tidak memvalidasi
// scheme/host, jadi tanpa penjaga ini payload BE yang salah (atau
// dikompromikan) bisa mengarahkan permintaan warga ke host mana pun.
export const FILE_URL_ALLOWED_ORIGINS = [
  // Production BE — file PDF peraturan di-serve dari host ini (lihat
  // RTOnline-Express/.env: FILES_HOST / server public URL).
  'https://api-rtonline.venturo.id',
  // API production saat ini masih mengembalikan URL file dari host v2.
  'https://rtonline-api-v2.venturo.pro',
];

export async function getPeraturanFile(fileUrl: string): Promise<Blob> {
  const base = CONFIG.reportServerUrl;
  const normalizedUrl = fileUrl.startsWith('http://') ? `https://${fileUrl.slice(7)}` : fileUrl;
  const allowed = [base && new URL(base).origin, ...FILE_URL_ALLOWED_ORIGINS].filter(Boolean);
  if (!allowed.length || !allowed.includes(new URL(normalizedUrl, base).origin)) {
    throw new Error(`file_url di luar origin API laporan: ${fileUrl}`);
  }

  const res = await fetch(normalizedUrl, { credentials: 'omit' });
  if (!res.ok) throw new Error(`Gagal mengunduh berkas peraturan (${res.status})`);
  return res.blob();
}

// ----------------------------------------------------------------------
// Bukti Pembayaran — GET /api/bukti/{kodeRef}?slug={slug} (publik, tanpa token).
// Kode ref dikirim APA ADANYA, garis miring dan semuanya: itu string yang
// dicocokkan BE dan yang tercetak di hyperlink Google Sheet. encodeURIComponent
// akan mengubahnya jadi %2F dan tidak pernah ketemu.
//
// `slug` menentukan RT-nya — kode ref format baru ("PI/004/09/2026") cuma unik
// per RT. Tanpa slug, BE menjawab 404 untuk kode format baru daripada berisiko
// menyajikan bukti RT lain.
//
// Kembalian `null` = bukti tidak ada (payload tanpa kode_ref). BE menjawab 404
// untuk kode ref yang tidak dikenal, dan itu keluar sebagai Error ber-`status`
// dari interceptor axios — useShareBukti() yang membedakannya dari error jaringan.

function mapBukti(raw: unknown): BuktiPembayaran | null {
  if (!isObj(raw)) return null;
  const kodeRef = toStr(raw.kode_ref);
  if (!kodeRef) return null;

  const rt = isObj(raw.rt) ? raw.rt : null;
  const base = raw.base !== undefined ? toNumber(raw.base) : toNumber(raw.total);
  // sufiks boleh null (tunai). 0 juga bukan kode unik, jadi tidak perlu dipajang.
  const sufiks =
    raw.sufiks === null || raw.sufiks === undefined ? null : toNumber(raw.sufiks) || null;

  return {
    kodeRef,
    tanggalTampil: toStr(raw.tanggal_tampil),
    waktu: toStr(raw.waktu),
    wargaLabel: toStr(raw.warga_label),
    perihal: toStr(raw.perihal),
    kegiatan: toStr(raw.kegiatan),
    total: toNumber(raw.total),
    base,
    sufiks,
    status: toStr(raw.status),
    rt: rt
      ? {
          slug: toStr(rt.slug),
          namaRt: toStr(rt.nama_rt),
          profilRt: toStr(rt.profil_rt),
          profilRw: toStr(rt.profil_rw),
        }
      : null,
    // `alokasi` boleh kosong — pembayaran yang tidak dipecah per bulan tetap
    // punya total yang sah, jadi daftar kosong bukan alasan menolak buktinya.
    alokasi: toArray(raw.alokasi)
      .map((item) => {
        if (!isObj(item)) return null;
        const bulan = toStr(item.bulan);
        return bulan ? { bulan, bayar: toNumber(item.bayar) } : null;
      })
      .filter(isPresent),
  };
}

export async function getBukti(kodeRef: string, slug?: string): Promise<BuktiPembayaran | null> {
  // Tanpa BE laporan (build demo) tidak ada bukti yang bisa diverifikasi.
  // Struk karangan lebih berbahaya daripada "tidak ditemukan" — sama dengan
  // alasan getPeraturan() menolak contoh bawaan.
  if (!CONFIG.reportServerUrl || !kodeRef) return null;

  const res = await axios.get<unknown>(
    endpoints.report.bukti(kodeRef, slug),
    withoutAuthRefresh({ baseURL: CONFIG.reportServerUrl })
  );
  return mapBukti(unwrapRoot(res.data));
}

// ----------------------------------------------------------------------
// RT Profile by slug — /:slug/beranda deep link (RTOnline-Express /api/rt-profile/by-slug).
// No share_token involved; the slug itself identifies the RT row.

const EMPTY_RT_PROFILE_NAME = 'Bug App';

function mapRtProfile(raw: unknown, slug: string): RtProfile | null {
  if (!isObj(raw)) return null;
  const id = typeof raw.id === 'number' ? raw.id : null;
  const nama = toStr(raw.nama);
  if (id === null) return null;
  return {
    id,
    nama: nama ?? EMPTY_RT_PROFILE_NAME,
    alamat: toStr(raw.alamat),
    bannerUrl: toStr(raw.bannerUrl),
    waAdmin: toStr(raw.waAdmin),
    noHubung: toStr(raw.noHubung),
    slug: toStr(raw.slug) ?? slug,
    hasSheet: raw.hasSheet === true || !!raw.sheetId,
  };
}

export async function getRtProfileBySlug(slug: string): Promise<RtProfile | null> {
  if (!CONFIG.reportServerUrl) {
    // Same "keeps working on demo data" contract as the reports above.
    return {
      id: 1,
      nama: shareRtFallback.name,
      alamat: shareRtFallback.address ?? null,
      bannerUrl: null,
      waAdmin: berandaSummary.waPakRt,
      noHubung: null,
      slug,
      hasSheet: true,
    };
  }

  const res = await axios.get<unknown>(
    endpoints.report.rtProfile.bySlug,
    withoutAuthRefresh({ baseURL: CONFIG.reportServerUrl, params: { slug } })
  );
  return mapRtProfile(unwrapRoot(res.data), slug);
}

// ----------------------------------------------------------------------
// RT Profile by PIN — the share-gate login (POST /api/rt-profile/login).
// Warga masuk dengan PIN 4 digit (RO-1979); admin TETAP password+phone.
// Rejects (throws) on wrong PIN / not found so the gate can show an
// inline error instead of silently letting anything through.
//
// The JWT that comes back is the session credential for every gated report
// call (see shareRequestConfig) — dropping it, as this used to, is what left
// the gate purely decorative while the BE handed the data to anyone.

export async function loginRtProfile(
  pin: string
): Promise<{ profile: RtProfile; token: string }> {
  if (!CONFIG.reportServerUrl) {
    // Demo mode: any PIN resolves to the bundled fallback RT, same
    // "keeps working on demo data" contract as the reports above.
    return {
      profile: {
        id: 1,
        nama: shareRtFallback.name,
        alamat: shareRtFallback.address ?? null,
        bannerUrl: null,
        waAdmin: berandaSummary.waPakRt,
        noHubung: null,
        slug: null,
        hasSheet: true,
      },
      token: 'local',
    };
  }

  const res = await axios.post<unknown>(
    endpoints.report.rtProfile.login,
    { pin },
    withoutAuthRefresh({ baseURL: CONFIG.reportServerUrl })
  );
  const root = unwrapRoot(res.data);
  const id = typeof root.id === 'number' ? root.id : null;
  const nama = toStr(root.nama);
  // `token` duduk di luar `data`, jadi dibaca dari envelope mentahnya.
  const token = isObj(res.data) ? toStr(res.data.token) : null;
  // Non-user-facing diagnostic message for error logs; share-gate.tsx presents
  // the localized t('gate.invalidPin') to visitors on login failure.
  if (id === null) throw new Error('rt-profile login: invalid response payload');
  // Tanpa token, tiap halaman ber-gate akan dijawab 401 oleh BE — lebih baik
  // gagal di sini (warga lihat error login) daripada gate terbuka ke halaman
  // yang isinya pasti error.
  if (!token) throw new Error('rt-profile login: response tanpa token');

  return {
    profile: {
      id,
      nama: nama ?? EMPTY_RT_PROFILE_NAME,
      alamat: toStr(root.alamat),
      bannerUrl: toStr(root.bannerUrl),
      waAdmin: toStr(root.waAdmin),
      noHubung: toStr(root.noHubung),
      slug: toStr(root.slug),
      hasSheet: root.hasSheet === true || !!root.sheetId,
    },
    token,
  };
}
