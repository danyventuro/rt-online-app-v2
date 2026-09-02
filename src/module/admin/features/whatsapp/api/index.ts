import { CONFIG } from 'src/shared/config';
import { getAdminToken } from 'src/module/admin/features/auth/hooks/use-admin-auth';

export type HubungErrorCode =
  | 'channel-gone'
  | 'qr-unavailable'
  | 'pairing-unavailable'
  | 'timeout'
  | 'transport'
  | 'http_5xx'
  | 'http_429'
  | 'http_4xx';

export type ChannelStatusValue = 'connecting' | 'connected' | 'error';

export type CreateChannelResult = {
  channelId: string;
  alreadyExists: boolean;
  status?: string;
};

export type ChannelStatus = {
  status: ChannelStatusValue;
  wahaStatus: string | null;
  identifier: string | null;
  displayName: string | null;
};

export type PairingMethod = 'sms' | 'voice';

/** Error dengan `code` dari envelope BE supaya caller bisa branch (mis. 'channel-gone' / 404 belum dibuat). */
export class HubungError extends Error {
  status: number;

  code: HubungErrorCode | string | null;

  retryAfterSeconds: number | null;

  constructor(message: string, status: number, code: HubungErrorCode | string | null = null, retryAfterSeconds: number | null = null) {
    super(message);
    this.name = 'HubungError';
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

type ErrorEnvelope = {
  success?: boolean;
  code?: string;
  message?: string;
  retry_after_seconds?: number;
};

function baseUrl(): string {
  return (CONFIG.reportServerUrl || '').replace(/\/$/, '');
}

function authHeaders(): Record<string, string> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getAdminToken();
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

function ensureBase(): string {
  const base = baseUrl();
  if (!base || CONFIG.useLocalData) throw new HubungError('Server belum dikonfigurasi', 0, 'transport');
  return base;
}

function toHubungError(json: ErrorEnvelope | null, res: Response, fallback: string): HubungError {
  return new HubungError(json?.message || `${fallback} ${res.status}`, res.status, json?.code ?? null, json?.retry_after_seconds ?? null);
}

async function request<T>(path: string, init: RequestInit, fallback: string): Promise<T> {
  const base = ensureBase();
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, { ...init, headers: authHeaders() });
  } catch (err) {
    throw new HubungError((err as Error).message || 'Gagal menghubungi server.', 0, 'transport');
  }
  const json = (await res.json().catch(() => null)) as (ErrorEnvelope & { data?: T }) | null;
  if (!res.ok) throw toHubungError(json, res, fallback);
  return json?.data as T;
}

export async function createChannel(): Promise<CreateChannelResult> {
  return request<CreateChannelResult>('/api/hubung/channel', { method: 'POST' }, 'Gagal membuat channel');
}

/**
 * Ambil QR sebagai PNG mentah. Object URL sengaja tidak dibuat di sini —
 * lifecycle-nya milik view. Query `t` untuk cache-busting polling 10 detik.
 */
export async function getQr(): Promise<Blob> {
  const base = ensureBase();
  let res: Response;
  try {
    res = await fetch(`${base}/api/hubung/channel/qr?t=${Date.now()}`, { headers: authHeaders() });
  } catch (err) {
    throw new HubungError((err as Error).message || 'Gagal menghubungi server.', 0, 'transport');
  }
  if (res.ok && (res.headers.get('content-type') || '').includes('image')) return res.blob();
  const json = (await res.json().catch(() => null)) as ErrorEnvelope | null;
  throw toHubungError(json, res, 'Gagal memuat QR');
}

export async function requestPairingCode(phone: string, method: PairingMethod): Promise<string> {
  const data = await request<{ code: string }>(
    '/api/hubung/channel/pairing-code',
    { method: 'POST', body: JSON.stringify({ phone, method }) },
    'Gagal meminta kode pairing'
  );
  return data?.code ?? '';
}

export async function getChannelStatus(): Promise<ChannelStatus> {
  return request<ChannelStatus>('/api/hubung/channel/status', { method: 'GET' }, 'Gagal memuat status');
}

export async function restartChannel(): Promise<void> {
  await request<{ restarted: true }>('/api/hubung/channel/restart', { method: 'POST' }, 'Gagal restart channel');
}

export async function deleteChannel(): Promise<boolean> {
  const data = await request<{ deleted: boolean }>('/api/hubung/channel', { method: 'DELETE' }, 'Gagal hapus channel');
  return data?.deleted ?? false;
}

export const MIN_LOCAL_PHONE_DIGITS = 8;

/** `81234567890` / `081234567890` / `6281234567890` -> `+6281234567890`. */
export function normalizeWaPhone(local: string): string {
  const digits = String(local || '').replace(/\D/g, '');
  if (!digits) return '';
  const stripped = digits.startsWith('0') ? digits.slice(1) : digits.replace(/^62/, '');
  return `+62${stripped}`;
}

/**
 * Nilai raw WAHA (`wahaStatus`) yang berarti sesi WhatsApp sudah tertaut/hidup.
 * Terverifikasi live 2026-09-02: channel connected → `status:'connected'`,
 * `wahaStatus:'WORKING'`. `SYNCING`/`CONNECTED` ditambahkan untuk jendela
 * transisi scan → siap pakai, supaya device yang sudah tertaut tidak pernah
 * memunculkan QR lagi hanya karena field `status` belum bertransisi.
 */
const LINKED_WAHA_STATUS = new Set(['WORKING', 'CONNECTED', 'SYNCING', 'SYNC']);

/** True bila channel dianggap sudah terhubung — status eksplisit ATAU sesi WAHA hidup. */
export function isConnected(status: Pick<ChannelStatus, 'status' | 'wahaStatus'>): boolean {
  return status.status === 'connected' || (!!status.wahaStatus && LINKED_WAHA_STATUS.has(status.wahaStatus));
}
