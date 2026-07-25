// Lightweight non-currency number formatters used across the demo dashboards.
// Rupiah formatting lives in the canonical src/shared/utils/format-number.ts —
// fCurrency below just re-exports fRupiahCompact so callers stay consistent.

import { fRupiahCompact } from 'src/shared/utils/format-number';

export function fNumber(value: number): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value);
}

export function fCompact(value: number): string {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

/** Compact IDR-style currency, e.g. `Rp37,4 jt`. Delegates to the canonical formatter. */
export const fCurrency = fRupiahCompact;

export function fPercent(value: number, fractionDigits = 1): string {
  return `${value.toFixed(fractionDigits)}%`;
}

/** Signed percent for deltas, e.g. `+4.2%` / `-1.8%`. */
export function fDelta(value: number, fractionDigits = 1): string {
  return `${value > 0 ? '+' : ''}${value.toFixed(fractionDigits)}%`;
}
