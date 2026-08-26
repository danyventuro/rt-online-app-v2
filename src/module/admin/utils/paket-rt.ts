// Paket RT — modul murni, hariIni selalu param biar test deterministik
export const PAKET_HARGA = {
  auto_payment: 5000,
  chatbot_wa: 15000,
} as const;

export type PaketKey = keyof typeof PAKET_HARGA;

export const DURASI = {
  '1': { label: '1 bulan', diskon: 0 },
  '6': { label: '6 bulan', diskon: 0.1, hemat: 'Hemat 10%' },
  '12': { label: '12 bulan', diskon: 0.2, hemat: 'Hemat 20%' },
} as const;

export type DurasiKey = keyof typeof DURASI;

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

// Untuk CTA WA
export function buildPaketRingkasan(paket: PaketKey[], durasi: DurasiKey, total: number): string {
  const names = paket.map((k) => (k === 'auto_payment' ? 'Auto Payment' : 'Chatbot WA')).join(' + ') || '-';
  const dur = DURASI[durasi]?.label ?? `${durasi} bulan`;
  return `Halo RT, saya ingin pesan paket ${names} durasi ${dur} total ${formatRupiah(total)}. Mohon konfirmasi.`;
}
