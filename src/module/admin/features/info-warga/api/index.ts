import { CONFIG } from 'src/shared/config';
import { getAdminToken } from 'src/module/admin/features/auth/hooks/use-admin-auth';

export type InfoWarga = {
  id: number;
  judul: string;
  deskripsi?: string;
  tanggal_mulai?: string;
  tanggal_selesai?: string;
  is_expired?: boolean;
  rt_id: number;
  created_at: string;
  updated_at?: string;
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
  if (!base || CONFIG.useLocalData) throw new Error('Server belum dikonfigurasi');
  return base;
}

export async function listInfoWarga(sheetId?: string | null): Promise<InfoWarga[]> {
  const base = baseUrl();
  if (!base || CONFIG.useLocalData) return [];
  const url = `${base}/api/admin/info-warga${sheetId ? `?sheetId=${sheetId}` : ''}`;
  const res = await fetch(url, { headers: authHeaders() });
  const json = (await res.json().catch(() => null)) as { data?: InfoWarga[] } | null;
  if (!res.ok) throw new Error(json ? (json as { message?: string }).message || 'Gagal memuat info warga' : `Gagal ${res.status}`);
  return json?.data ?? [];
}

export async function createInfoWarga(payload: { judul: string; deskripsi?: string; tanggalMulai?: string; tanggalSelesai?: string; rtId?: number | null }): Promise<InfoWarga> {
  const base = ensureBase();
  const url = `${base}/api/info-warga`;
  const res = await fetch(url, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const json = (await res.json().catch(() => null)) as { data?: InfoWarga; message?: string } | null;
  if (!res.ok) throw new Error(json?.message || `Gagal buat ${res.status}`);
  return json?.data as InfoWarga;
}

export async function updateInfoWarga(id: number, payload: { judul?: string; deskripsi?: string; tanggalMulai?: string; tanggalSelesai?: string }): Promise<InfoWarga> {
  const base = ensureBase();
  const url = `${base}/api/info-warga/${id}`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const json = (await res.json().catch(() => null)) as { data?: InfoWarga; message?: string } | null;
  if (!res.ok) throw new Error(json?.message || `Gagal update ${res.status}`);
  return json?.data as InfoWarga;
}

export async function deleteInfoWarga(id: number): Promise<void> {
  const base = ensureBase();
  const url = `${base}/api/info-warga/${id}`;
  const res = await fetch(url, { method: 'DELETE', headers: authHeaders() });
  const json = (await res.json().catch(() => null)) as { message?: string } | null;
  if (!res.ok) throw new Error(json?.message || `Gagal hapus ${res.status}`);
}
