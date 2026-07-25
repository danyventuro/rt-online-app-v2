// Canonical Indonesian number/currency formatters — the single source of truth
// for Rupiah formatting across the app. NEVER hand-concat `'Rp ' + n` or spin up
// a local formatter; import fRupiah / fRupiahCompact from here.
// House style: symbol hugs the number, no space — `Rp37.350.000`; negatives put
// the minus in front — `-Rp500.000`.

export function fNumberID(value: number): string {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(value);
}

/** Full-precision IDR, symbol hugging the number, e.g. `Rp1.250.000` / `-Rp500.000`. */
export function fRupiah(value: number): string {
  const sign = value < 0 ? '-' : '';
  return `${sign}Rp${fNumberID(Math.abs(value))}`;
}

/** Signed full-precision IDR, e.g. `+Rp1.250.000` / `-Rp500.000`. */
export function fRupiahSigned(value: number, sign: '+' | '-'): string {
  return `${sign === '+' ? '+' : '−'}${fRupiah(Math.abs(value))}`;
}

/** Compact IDR for at-a-glance display, e.g. `Rp37,4 jt` / `Rp850 rb`. */
export function fRupiahCompact(value: number): string {
  const sign = value < 0 ? '-' : '';
  const compact = new Intl.NumberFormat('id-ID', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Math.abs(value));
  return `${sign}Rp${compact}`;
}
