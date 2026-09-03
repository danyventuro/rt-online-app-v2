// Paket RT — modul murni, hariIni selalu param biar test deterministik
// Adaptasi dari plan 2026-08-29-fitur-pembelian-paket.md §2 & §8

export const PAKET_HARGA = {
  auto_payment: 5000,
  chatbot_wa: 10000,
} as const;

export type PaketKey = keyof typeof PAKET_HARGA;

export const DURASI = {
  '1': { label: '1 bulan', diskon: 0, hemat: null },
  '6': { label: '6 bulan', diskon: 0.1, hemat: 'Hemat 10%' },
  '12': { label: '12 bulan', diskon: 0.2, hemat: 'Hemat 20%' },
} as const;

export type DurasiKey = keyof typeof DURASI;
export type Mode = 'tambah' | 'perpanjang';

/**
 * Durasi dinamis dari backend (opsi "masa aktif"). Dipakai bila profile
 * mengirim `durasiOptions`; bila tidak, fallback ke DURASI default di bawah.
 * Format: { [bulan]: { label, diskon, hemat } }
 */
export type DurasiOption = { label: string; diskon: number; hemat?: string | null };
export type DurasiOptions = Record<string, DurasiOption>;

export function durasiKeyToNum(durasi: DurasiKey | string): number {
  return Number(durasi);
}

/** Ambil opsi durasi satu per satu dari kamus dinamis atau default. */
export function getDurasiOption(
  bulan: DurasiKey | string,
  durasiOptions?: DurasiOptions
): DurasiOption {
  const key = String(bulan);
  if (durasiOptions && durasiOptions[key]) return durasiOptions[key];
  const fallback = DURASI[key as DurasiKey];
  if (fallback) return { label: fallback.label, diskon: fallback.diskon, hemat: fallback.hemat };
  return { label: `${key} bulan`, diskon: 0, hemat: null };
}

// ------------------------------------------------------------------
// Date helpers — §2 Aturan tanggal
// ------------------------------------------------------------------

/** Parse YYYY-MM-DD sebagai tanggal lokal (bukan UTC). Return null jika invalid/rusak. */
export function parseLocalDate(s: string | null | undefined): Date | null {
  if (!s || typeof s !== 'string') return null;
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (y < 2000 || y > 2100) return null;
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return dt;
}

/** Tambah N bulan, clamp ke hari terakhir bulan tujuan (31 Jan +1 = 28 Feb). */
export function tambahBulan(date: Date, n: number): Date {
  const y = date.getFullYear();
  const m = date.getMonth();
  const d = date.getDate();
  const targetMonth = m + n;
  const lastDay = new Date(y, targetMonth + 1, 0).getDate();
  const clampedDay = Math.min(d, lastDay);
  return new Date(y, targetMonth, clampedDay);
}

/** Format Date -> YYYY-MM-DD (lokal). */
export function formatLocalDate(d: Date): string {
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${mo}-${day}`;
}

/** Hari ini sebagai Date lokal tanpa jam (00:00). */
export function todayLocal(): Date {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}

/** Sisa hari dari hariIni sampai aktifSampai (inklusif? dihitung selisih hari biasa, 0 jika sudah lewat). */
export function hitungSisaHari(aktifSampaiStr: string | null | undefined, hariIni: Date): number {
  const aktif = parseLocalDate(aktifSampaiStr);
  if (!aktif) return 0;
  // Aktif sampai = hari terakhir masih aktif, jadi sisa = ceil((aktif - hariIni)/86400000) +1? 
  // Plan contoh: aktifSampai 20 Feb 2027, hariIni 27 Aug 2026 -> 176 hari lagi (inklusif).
  // Kita hitung selisih ms lalu ceil ke hari, tanpa +1 jika aktif==hariIni =1 hari.
  const diffMs = aktif.getTime() - hariIni.getTime();
  if (diffMs < 0) return 0;
  return Math.floor(diffMs / 86400000) + 1;
}

// ------------------------------------------------------------------
// Harga helpers
// ------------------------------------------------------------------

export function hargaBulanan(key: PaketKey, hargaMap?: Record<string, number>): number {
  if (hargaMap && typeof hargaMap[key] === 'number') return hargaMap[key]!;
  return PAKET_HARGA[key] ?? 0;
}

/** Bulatkan ke atas per Rp 100 (untuk pro-rata tambah). */
export function bulatKeAtas100(n: number): number {
  return Math.ceil(n / 100) * 100;
}

export type PesananLine = {
  key: PaketKey;
  label: string;
  hargaBulanan: number;
  harga: number; // untuk mode perpanjang: hargaBulanan*bulan; untuk tambah: pro-rata
  detail: string; // "6 bulan × Rp 15.000" atau "12 hari × Rp 500 (pro-rata)"
};

export type HitungPesananResult = {
  lines: PesananLine[];
  subtotal: number;
  diskon: number;
  total: number;
  mode: Mode;
  bulan: number;
  sisaHari: number;
};

/**
 * Hitung pesanan sesuai plan §2.
 * - mode tambah: hanya paket yang belum aktif, pro-rata sisaHari/30
 * - mode perpanjang: hanya paket yang dipilih user (pilihan), bukan otomatis addonAktif
 *   (addonAktif hanya untuk menentukan apakah paket sudah aktif, bukan untuk ditagih ulang)
 */
export function hitungPesanan(opts: {
  pilihan: PaketKey[];
  mode: Mode;
  durasi: DurasiKey;
  aktifSampai: string | null | undefined;
  hariIni: Date;
  hargaMap?: Record<string, number>;
  addonAktif?: PaketKey[];
  durasiOptions?: DurasiOptions;
}): HitungPesananResult {
  const { pilihan, mode, durasi, aktifSampai, hariIni, hargaMap, addonAktif = [], durasiOptions } = opts;
  const bulan = Number(durasi) as 1 | 6 | 12;
  const diskonRate = getDurasiOption(durasi, durasiOptions).diskon;
  const sisaHari = hitungSisaHari(aktifSampai, hariIni);

  // Tentukan paket yang ditagih
  let keys: PaketKey[];
  if (mode === 'perpanjang') {
    // Hanya paket yang DIPLIH user (pilihan), bukan otomatis addonAktif
    // addonAktif hanya untuk mengecek status "Sudah aktif" di UI
    keys = pilihan.filter((k) => k in PAKET_HARGA);
  } else {
    // tambah: hanya yang belum aktif
    const aktifSet = new Set(addonAktif);
    keys = pilihan.filter((k) => !aktifSet.has(k) && k in PAKET_HARGA);
  }

  // Filter hanya key yang valid (sudah difilter di atas, tapi double check)
  keys = keys.filter((k) => k in PAKET_HARGA);

  const lines: PesananLine[] = [];
  let subtotal = 0;

  for (const key of keys) {
    const hb = hargaBulanan(key, hargaMap);
    const label = key === 'auto_payment' ? 'Auto Payment' : 'Chatbot WA';
    if (mode === 'tambah') {
      const proRata = bulatKeAtas100((hb * sisaHari) / 30);
      lines.push({ key, label, hargaBulanan: hb, harga: proRata, detail: `${sisaHari} hari × ${formatRupiah(hb)} /30` });
      subtotal += proRata;
    } else {
      const harga = hb * bulan;
      lines.push({ key, label, hargaBulanan: hb, harga, detail: `${bulan} bulan × ${formatRupiah(hb)}` });
      subtotal += harga;
    }
  }

  const diskon = mode === 'perpanjang' ? Math.round(subtotal * diskonRate) : 0;
  const total = Math.max(0, subtotal - diskon);

  return { lines, subtotal, diskon, total, mode, bulan, sisaHari };
}

// Legacy helpers (dipakai view lama, tetap ada untuk kompatibilitas)
export function hitungTotal(paket: PaketKey[], durasi: DurasiKey): number {
  const perBulan = paket.reduce((sum, k) => sum + (PAKET_HARGA[k] || 0), 0);
  const bulan = Number(durasi);
  const diskon = DURASI[durasi]?.diskon ?? 0;
  return Math.round(perBulan * bulan * (1 - diskon));
}

export function hitungDiskon(paket: PaketKey[], durasi: DurasiKey): number {
  const perBulan = paket.reduce((sum, k) => sum + (PAKET_HARGA[k] || 0), 0);
  const bulan = Number(durasi);
  const diskon = DURASI[durasi]?.diskon ?? 0;
  return Math.round(perBulan * bulan * diskon);
}

export function formatRupiah(n: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);
}

// Untuk CTA WA (legacy, tetap dipakai fallback)
export function buildPaketRingkasan(paket: PaketKey[], durasi: DurasiKey, total: number): string {
  const names = paket.map((k) => (k === 'auto_payment' ? 'Auto Payment' : 'Chatbot WA')).join(' + ') || '-';
  const dur = DURASI[durasi]?.label ?? `${durasi} bulan`;
  return `Halo RT, saya ingin pesan paket ${names} durasi ${dur} total ${formatRupiah(total)}. Mohon konfirmasi.`;
}

// Validasi tenant: tahun 2000-2100, clamp aktifSampai
export function isValidAktifSampai(s: string | null | undefined): boolean {
  return parseLocalDate(s) !== null;
}
