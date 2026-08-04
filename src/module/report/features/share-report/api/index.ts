import type {
  ShareRt,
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
// The response shapes below were reverse-engineered from the legacy RT Online
// share pages; the BE contract is not frozen yet. All key lookups are therefore
// tolerant (several candidate names per field) and isolated in this file —
// when the real contract lands, this is the only file that needs adjusting.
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

function pick(obj: Record<string, unknown>, keys: string[]): unknown {
  const key = keys.find((k) => obj[k] !== undefined && obj[k] !== null);
  return key === undefined ? undefined : obj[key];
}

function pickArray(obj: Record<string, unknown>, keys: string[]): unknown[] {
  const value = pick(obj, keys);
  return Array.isArray(value) ? value : [];
}

/** Unwraps `{ data: ... }` envelopes (possibly nested once) down to the payload. */
function unwrapRoot(raw: unknown): unknown {
  let current = raw;
  for (let i = 0; i < 2; i += 1) {
    if (isObj(current) && current.data !== undefined && current.data !== null) {
      current = current.data;
    }
  }
  return current;
}

function mapRt(raw: unknown): ShareRt | null {
  if (!isObj(raw)) return null;
  const housingName = toStr(
    pick(raw, ['nama_perumahan', 'perumahan', 'housing_name', 'residential_name', 'cluster_name'])
  );
  const address = toStr(pick(raw, ['alamat_rt', 'alamat', 'address', 'rt_address', 'rt_rw']));
  const name =
    toStr(pick(raw, ['nama', 'name', 'rt_name', 'label'])) ??
    [address, housingName].filter(Boolean).join(' - ');
  if (!name) return null;
  const logo = toStr(pick(raw, ['logo', 'logo_url', 'image', 'foto']));
  return { name, logoUrl: logo, housingName, address };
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

/** Parses "2026-06", "2026-06-15", "Jun 2026", "Des 2025" → "YYYY-MM". */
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
// Laporan Keuangan

function mapKeuanganLine(raw: unknown): KeuanganLine | null {
  if (!isObj(raw)) return null;
  const label = toStr(pick(raw, ['nama', 'name', 'label', 'title', 'kategori']));
  if (!label) return null;
  const amount = toNumber(pick(raw, ['jumlah', 'amount', 'total', 'nominal', 'value', 'saldo']));
  const children = pickArray(raw, ['children', 'detail', 'details', 'items', 'list'])
    .map(mapKeuanganLine)
    .filter((line): line is KeuanganLine => line !== null);
  return { label, amount, children };
}

function mapKeuanganSection(raw: unknown): KeuanganSection {
  let linesRaw: unknown[] = [];
  let total: number | null = null;

  if (Array.isArray(raw)) {
    linesRaw = raw;
  } else if (isObj(raw)) {
    linesRaw = pickArray(raw, ['items', 'list', 'data', 'detail', 'details', 'children']);
    const totalRaw = pick(raw, ['total', 'jumlah', 'grand_total', 'nominal']);
    if (totalRaw !== undefined) total = toNumber(totalRaw);
  }

  const lines = linesRaw.map(mapKeuanganLine).filter((line): line is KeuanganLine => line !== null);

  return {
    lines,
    total: total ?? lines.reduce((sum, line) => sum + line.amount, 0),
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
  const res = await axios.get<unknown>(
    endpoints.report.share.laporanKeuangan,
    withoutAuthRefresh({
      baseURL: CONFIG.reportServerUrl,
      params: { share_token: params.token, start_month: params.startMonth },
    })
  );
  const root = unwrapRoot(res.data);
  const rootObj = isObj(root) ? root : {};

  return {
    rt: mapRt(pick(rootObj, ['rt', 'data_rt', 'profile'])),
    period: parseMonth(toStr(pick(rootObj, ['periode', 'period', 'bulan', 'month']))),
    saldoAwal: mapKeuanganSection(
      pick(rootObj, ['saldo_awal', 'saldo_awal_kas', 'saldoAwal', 'opening_balance'])
    ),
    penerimaan: mapKeuanganSection(pick(rootObj, ['penerimaan', 'pemasukan', 'income'])),
    pengeluaran: mapKeuanganSection(pick(rootObj, ['pengeluaran', 'expense', 'biaya'])),
    saldoAkhir: mapKeuanganSection(
      pick(rootObj, ['saldo_akhir', 'saldo_akhir_kas', 'saldoAkhir', 'closing_balance'])
    ),
  };
}

// ----------------------------------------------------------------------
// Laporan Tunggakan Iuran

function mapTunggakanDetail(raw: unknown): TunggakanDetail | null {
  if (isObj(raw)) {
    const amount = toNumber(pick(raw, ['jumlah', 'amount', 'total', 'nominal', 'value']));
    const yearRaw = pick(raw, ['tahun', 'year']);
    const year = yearRaw === undefined ? null : Math.trunc(toNumber(yearRaw)) || null;
    const label = toStr(pick(raw, ['label', 'nama', 'name', 'bulan', 'keterangan']));
    if (amount === 0 && year === null && label === null) return null;
    return { year, label, amount };
  }
  return null;
}

/** A dues bucket can arrive as a plain number, `{ total, detail[] }`, or a detail array. */
function mapDuesBucket(raw: unknown): { amount: number; details: TunggakanDetail[] } {
  if (typeof raw === 'number' || typeof raw === 'string') {
    return { amount: toNumber(raw), details: [] };
  }
  if (Array.isArray(raw)) {
    const details = raw
      .map(mapTunggakanDetail)
      .filter((detail): detail is TunggakanDetail => detail !== null);
    return { amount: details.reduce((sum, detail) => sum + detail.amount, 0), details };
  }
  if (isObj(raw)) {
    const details = pickArray(raw, ['detail', 'details', 'items', 'list'])
      .map(mapTunggakanDetail)
      .filter((detail): detail is TunggakanDetail => detail !== null);
    const totalRaw = pick(raw, ['total', 'jumlah', 'amount', 'nominal']);
    const amount =
      totalRaw !== undefined
        ? toNumber(totalRaw)
        : details.reduce((sum, detail) => sum + detail.amount, 0);
    return { amount, details };
  }
  return { amount: 0, details: [] };
}

function isBrokenImage(url: string | null): boolean {
  return !!url && url.includes('broken-image');
}

function mapTunggakanWarga(raw: unknown, fallbackId: string): TunggakanWarga | null {
  if (!isObj(raw)) return null;
  const name = toStr(pick(raw, ['nama', 'name', 'warga', 'nama_warga']));
  if (!name) return null;

  const monthly = mapDuesBucket(pick(raw, ['iuran_bulanan', 'bulanan', 'monthly']));
  const incidental = mapDuesBucket(
    pick(raw, ['iuran_isidentil', 'iuran_insidentil', 'isidentil', 'insidentil', 'incidental'])
  );
  const totalRaw = pick(raw, ['total', 'grand_total', 'jumlah']);
  const total = totalRaw !== undefined ? toNumber(totalRaw) : monthly.amount + incidental.amount;

  const photo = toStr(pick(raw, ['foto', 'photo', 'photo_url', 'avatar', 'image']));
  const lastPaymentLabel = toStr(
    pick(raw, ['pembayaran_terakhir', 'last_payment', 'terakhir_bayar', 'last_paid'])
  );

  return {
    id: toStr(pick(raw, ['id', 'warga_id', 'user_id'])) ?? fallbackId,
    name,
    houseCode: toStr(pick(raw, ['kode', 'kode_rumah', 'no_rumah', 'house_code', 'code'])),
    photoUrl: isBrokenImage(photo) ? null : photo,
    lastPaymentMonth: parseMonth(lastPaymentLabel),
    lastPaymentLabel,
    monthlyAmount: monthly.amount,
    monthlyDetails: monthly.details,
    incidentalAmount: incidental.amount,
    incidentalDetails: incidental.details,
    totalAmount: total,
  };
}

function mapTunggakanBlok(raw: unknown, index: number): TunggakanBlok | null {
  if (!isObj(raw)) return null;
  const code = toStr(pick(raw, ['blok', 'block', 'kode', 'code', 'nama', 'name', 'label']));
  if (!code) return null;

  const items = pickArray(raw, ['warga', 'items', 'list', 'data', 'residents'])
    .map((item, i) => mapTunggakanWarga(item, `${code}-${index}-${i}`))
    .filter((item): item is TunggakanWarga => item !== null);

  const countRaw = pick(raw, ['jumlah_warga', 'warga_count', 'count', 'total_warga']);

  return {
    code,
    wargaCount: countRaw !== undefined ? Math.trunc(toNumber(countRaw)) : items.length,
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
  const rootObj = isObj(root) ? root : {};

  const bloksRaw = Array.isArray(root)
    ? root
    : pickArray(rootObj, ['items', 'bloks', 'blocks', 'list', 'data']);

  return {
    rt: mapRt(pick(rootObj, ['rt', 'data_rt', 'profile'])),
    period: parseMonth(toStr(pick(rootObj, ['periode', 'period', 'bulan', 'month']))),
    bloks: bloksRaw
      .map((blok, index) => mapTunggakanBlok(blok, index))
      .filter((blok): blok is TunggakanBlok => blok !== null),
  };
}
