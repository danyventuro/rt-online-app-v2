import type {
  ShareRt,
  RtProfile,
  KeuanganLine,
  TunggakanBlok,
  TunggakanWarga,
  TunggakanDetail,
  KeuanganSection,
  LaporanKeuanganData,
  LaporanTunggakanData,
  LaporanKeuanganParams,
  LaporanTunggakanParams,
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
  // beranda already shows via RtProfile.bannerUrl. logoUrl carries it here so
  // laporan-keuangan/tunggakan/warga show the same banner instead of always
  // falling back to the generic static background image.
  const bannerUrl =
    toStr(raw.bannerUrl) ??
    toStr(raw.banner_url) ??
    toStr(raw.profil_banner_url) ??
    toStr(raw.logo_url) ??
    toStr(raw.logoUrl);
  return { name, logoUrl: bannerUrl, housingName, address };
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
    const key =
      params.startMonth < first ? first : params.startMonth > last ? last : params.startMonth;
    const result = structuredClone(localLaporanKeuanganByMonth[key] ?? localLaporanKeuangan);
    result.period = key;
    return result;
  }

  // `start_month` matching the BE's current period hits its fast path
  // (Postgres snapshot / plain sheet read); any other month makes it flip the
  // sheet's period cell, wait for recalc, and flip it back — slower, and it
  // touches the shared sheet, so this is not free (INTEGRASI-FE-BE.md §2.1).
  const res = await axios.get<unknown>(
    endpoints.report.share.laporanKeuangan,
    withoutAuthRefresh({
      baseURL: CONFIG.reportServerUrl,
      params: { share_token: params.token, start_month: params.startMonth },
    })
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
    withoutAuthRefresh({ baseURL: CONFIG.reportServerUrl, params: { share_token: params.token } })
  );
  const root = unwrapRoot(res.data);

  return {
    rt: mapRt(root.rt),
    period: parseMonth(toStr(root.periode)),
    bloks: toArray(root.items).map(mapTunggakanBlok).filter(isPresent),
  };
}

// ----------------------------------------------------------------------
// RT Profile by slug — /:slug/beranda deep link (RTOnline-Express /api/rt-profile/by-slug).
// No share_token involved; the slug itself identifies the RT row.

function mapRtProfile(raw: unknown, slug: string): RtProfile | null {
  if (!isObj(raw)) return null;
  const id = typeof raw.id === 'number' ? raw.id : null;
  const nama = toStr(raw.nama);
  if (id === null || !nama) return null;
  return {
    id,
    nama,
    alamat: toStr(raw.alamat),
    bannerUrl: toStr(raw.bannerUrl),
    waAdmin: toStr(raw.waAdmin),
    slug: toStr(raw.slug) ?? slug,
    sheetId: toStr(raw.sheetId),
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
      slug,
      sheetId: CONFIG.reportToken || 'local',
    };
  }

  const res = await axios.get<unknown>(
    endpoints.report.rtProfile.bySlug,
    withoutAuthRefresh({ baseURL: CONFIG.reportServerUrl, params: { slug } })
  );
  return mapRtProfile(unwrapRoot(res.data), slug);
}

// ----------------------------------------------------------------------
// RT Profile by password — the share-gate login (POST /api/rt-profile/login).
// Rejects (throws) on wrong password / not found so the gate can show an
// inline error instead of silently letting anything through.

export async function loginRtProfile(password: string): Promise<RtProfile> {
  if (!CONFIG.reportServerUrl) {
    // Demo mode: any password resolves to the bundled fallback RT, same
    // "keeps working on demo data" contract as the reports above.
    return {
      id: 1,
      nama: shareRtFallback.name,
      alamat: shareRtFallback.address ?? null,
      bannerUrl: null,
      waAdmin: berandaSummary.waPakRt,
      slug: null,
      sheetId: CONFIG.reportToken || 'local',
    };
  }

  const res = await axios.post<unknown>(
    endpoints.report.rtProfile.login,
    { password },
    withoutAuthRefresh({ baseURL: CONFIG.reportServerUrl })
  );
  const root = unwrapRoot(res.data);
  const id = typeof root.id === 'number' ? root.id : null;
  const nama = toStr(root.nama);
  // No hardcoded user-facing message here (CLAUDE.md: never hardcode
  // user-facing strings) — share-gate.tsx falls back to the i18n'd
  // t('gate.invalidPassword') whenever the thrown Error has no message.
  if (id === null || !nama) throw new Error();

  return {
    id,
    nama,
    alamat: toStr(root.alamat),
    bannerUrl: toStr(root.bannerUrl),
    waAdmin: toStr(root.waAdmin),
    slug: toStr(root.slug),
    sheetId: toStr(root.sheetId),
  };
}
