import { todayLocal, parseLocalDate, formatLocalDate } from './paket-rt';

export type PackageStatus = 'free' | 'active' | 'expired' | 'unknown';

export type AccountProfileLike = {
  paket?: string | null;
  langganan?: {
    aktifSampai?: string | null;
    addon?: string[] | null;
    harga?: Record<string, number> | null;
  } | null;
};

export type SubscriptionStatus = {
  /** Normalized: is subscription considered active (paket aktif ATAU ada addon aktif, dan belum lewat tanggal). */
  isActive: boolean;
  packageStatus: PackageStatus;
  activeUntil: string | null;
  addons: string[];
  prices: Record<string, number>;
  /** Raw `paket` value from backend, normalized to lowercase. */
  rawPaket: string;
};

/**
 * Normalize backend `paket` value into canonical status.
 * Backend may send: 'aktif', 'active', 'free', 'expired', or a tier name.
 */
export function normalizePackageStatus(value: string | null | undefined): PackageStatus {
  const s = String(value || '').trim().toLowerCase();
  if (!s || s === 'free' || s === 'freebie' || s === 'trial') return 'free';
  if (s === 'aktif' || s === 'active' || s === 'active_subscription' || s === 'aktif_subscription') return 'active';
  if (s === 'expired' || s === 'kadaluarsa' || s === 'nonaktif' || s === 'inactive') return 'expired';
  // Tier names (premium, basic, etc.) that are not "free" imply active.
  return 'active';
}

/**
 * Single source of truth for subscription status, derived from the profile
 * response (backend) — never from localStorage.
 */
export function toSubscriptionStatus(input: AccountProfileLike | null | undefined, today?: Date): SubscriptionStatus {
  const day = today ?? todayLocal();
  const langganan = input?.langganan;
  const rawPaket = String(input?.paket || '').trim().toLowerCase();
  const addons = Array.isArray(langganan?.addon) ? langganan.addon.filter(Boolean) : [];
  const prices = langganan?.harga && typeof langganan.harga === 'object' ? langganan.harga : {};
  const activeUntilRaw = langganan?.aktifSampai || null;
  const activeUntil = normalizeActiveUntil(activeUntilRaw);

  let activeByFlag = normalizePackageStatus(rawPaket) !== 'free';
  let packageStatus: PackageStatus = normalizePackageStatus(rawPaket);

  // Business rule: an active addon ALSO implies the subscription is active,
  // even if backend `paket` lagged behind or is ambiguous.
  if (addons.length > 0) {
    activeByFlag = true;
    if (packageStatus === 'free' || packageStatus === 'unknown') packageStatus = 'active';
  }

  // Expiry check: if we have a valid activeUntil that's in the past, mark expired.
  let expired = false;
  if (activeUntil) {
    const d = parseLocalDate(activeUntil);
    if (d && d.getTime() < day.getTime()) expired = true;
  }

  const isActive = activeByFlag && !expired;
  if (expired && packageStatus === 'active') packageStatus = 'expired';
  if (!isActive && packageStatus === 'unknown') packageStatus = 'free';

  return { isActive, packageStatus, activeUntil, addons, prices, rawPaket };
}

/**
 * Normalize aktivSampai to 'YYYY-MM-DD'. Accepts 'YYYY-MM-DD', Date, or a
 * date-like string. Returns null if unparseable/older than 2000.
 */
export function normalizeActiveUntil(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return formatLocalDate(value);
  const s = String(value).trim();
  // Standard ISO date
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const d = parseLocalDate(iso[0]);
    return d ? formatLocalDate(d) : null;
  }
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime()) && parsed.getFullYear() >= 2000) return formatLocalDate(parsed);
  return null;
}

export function isAddonActive(addons: string[] | undefined | null, key: string): boolean {
  return Array.isArray(addons) && addons.includes(key);
}

export function formatAktifSampaiId(activeUntil: string | null | undefined): string {
  const d = parseLocalDate(activeUntil || null);
  if (!d) return '';
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

export const ADDON_LABEL: Record<string, string> = {
  auto_payment: 'Auto Payment',
  chatbot_wa: 'Chatbot WhatsApp',
};

export function addonLabel(key: string): string {
  return ADDON_LABEL[key] ?? key;
}