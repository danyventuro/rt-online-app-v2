import { CONFIG } from 'src/shared/config';
import axios, { endpoints } from 'src/shared/lib/axios';
import { getAdminToken } from 'src/module/admin/features/auth/hooks/use-admin-auth';

function authHeaders(): Record<string, string> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getAdminToken();
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

function baseUrl(): string {
  return (CONFIG.reportServerUrl || '').replace(/\/$/, '');
}

// POST /api/payment/generate-qr — §5.1
export type GenerateQrPayload = {
  paket: string;
  bulan: number;
  mode: 'tambah' | 'perpanjang';
};

export type GenerateQrResponse = {
  qr_url: string;
  trx_id: string;
  nominal: number;
};

export async function generateQr(payload: GenerateQrPayload): Promise<GenerateQrResponse> {
  const base = baseUrl();
  if (!base || CONFIG.useLocalData) throw new Error('Server belum dikonfigurasi');
  const res = await axios.post<GenerateQrResponse>(endpoints.paket.generateQr, payload, {
    baseURL: base,
    headers: authHeaders(),
  });
  return res.data;
}

// GET /api/payment/status/:trx_id — §5.3
export type PaketStatus = {
  status: 'pending' | 'success' | 'expired' | 'canceled';
  nominal: number;
  paket: { type: 'addon'; keys: string[]; bulan: number; mode: string } | string;
  tanggalTagihan: string | null;
  /** Disertakan oleh BE saat status = 'success' supaya FE tidak perlu fetch terpisah. */
  profile?: AccountProfile;
};

export async function getStatus(trxId: string): Promise<PaketStatus> {
  const base = baseUrl();
  if (!base || CONFIG.useLocalData) throw new Error('Server belum dikonfigurasi');
  const res = await axios.get<PaketStatus>(endpoints.paket.status(trxId), {
    baseURL: base,
    headers: authHeaders(),
  });
  return res.data;
}

// DELETE /api/payment/pending/:trx_id — §5.4
export async function cancelPending(trxId: string): Promise<void> {
  const base = baseUrl();
  if (!base || CONFIG.useLocalData) throw new Error('Server belum dikonfigurasi');
  await axios.delete(endpoints.paket.cancel(trxId), {
    baseURL: base,
    headers: authHeaders(),
  });
}

// GET /api/payment/qris-image?trx_id= — §5.2 — returns blob
export async function getQrisImageBlob(trxId: string): Promise<string> {
  const base = baseUrl();
  if (!base || CONFIG.useLocalData) throw new Error('Server belum dikonfigurasi');
  const res = await axios.get(endpoints.paket.qrisImage, {
    baseURL: base,
    headers: authHeaders(),
    params: { trx_id: trxId },
    responseType: 'blob',
  });
  return URL.createObjectURL(res.data as Blob);
}

// GET /api/account/profile — §5.6
export type AccountProfile = {
  paket: string;
  langganan: {
    aktifSampai: string | null;
    addon: string[];
    harga: Record<string, number>;
    durasiOptions?: Record<string, { label: string; diskon: number; hemat?: string | null }>;
  };
};

export async function getAccountProfile(): Promise<AccountProfile> {
  const base = baseUrl();
  if (!base || CONFIG.useLocalData) {
    return { paket: 'free', langganan: { aktifSampai: null, addon: [], harga: {} } };
  }
  const res = await axios.get<{ success: boolean; entry: AccountProfile }>(endpoints.paket.profile, {
    baseURL: base,
    headers: authHeaders(),
  });
  return res.data.entry;
}
