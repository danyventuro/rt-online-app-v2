import { CONFIG } from 'src/shared/config';
import { getAdminToken } from 'src/module/admin/features/auth/hooks/use-admin-auth';

export type Peraturan = {
  id: number;
  judul: string;
  file_url: string;
  image_url?: string;
  ringkasan?: string;
  kategori?: string;
  rt_id: number;
  created_at: string;
  updated_at?: string;
  berlaku_sejak?: string;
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

export async function listPeraturan(sheetId?: string | null): Promise<Peraturan[]> {
  const base = baseUrl();
  if (!base || CONFIG.useLocalData) return [];
  // Backend GET hanya terima share_token/sheetId untuk scope data ke RT yang tepat.
  const url = `${base}/api/peraturan${sheetId ? `?sheetId=${sheetId}` : ''}`;
  const res = await fetch(url);
  const json = (await res.json().catch(() => null)) as { data?: Peraturan[] } | null;
  if (!res.ok) throw new Error(json ? (json as { message?: string }).message || 'Gagal memuat peraturan' : `Gagal ${res.status}`);
  return json?.data ?? [];
}

export async function createPeraturan(payload: { judul: string; file_url: string; image_url?: string; ringkasan?: string; kategori?: string; berlaku_sejak?: string; rtId?: number | null }): Promise<Peraturan> {
  const base = ensureBase();
  const url = `${base}/api/peraturan${payload.rtId ? `?rtId=${payload.rtId}` : ''}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ judul: payload.judul, file_url: payload.file_url, image_url: payload.image_url, ringkasan: payload.ringkasan, kategori: payload.kategori, berlaku_sejak: payload.berlaku_sejak }),
  });
  const json = (await res.json().catch(() => null)) as { data?: Peraturan; message?: string } | null;
  if (!res.ok) throw new Error(json?.message || `Gagal buat ${res.status}`);
  return json?.data as Peraturan;
}

export async function updatePeraturan(id: number, payload: { judul?: string; file_url?: string; image_url?: string; ringkasan?: string; kategori?: string; berlaku_sejak?: string }): Promise<Peraturan> {
  const base = ensureBase();
  const url = `${base}/api/peraturan/${id}`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const json = (await res.json().catch(() => null)) as { data?: Peraturan; message?: string } | null;
  if (!res.ok) throw new Error(json?.message || `Gagal update ${res.status}`);
  return json?.data as Peraturan;
}

export async function deletePeraturan(id: number): Promise<void> {
  const base = ensureBase();
  const url = `${base}/api/peraturan/${id}`;
  const res = await fetch(url, { method: 'DELETE', headers: authHeaders() });
  const json = (await res.json().catch(() => null)) as { message?: string } | null;
  if (!res.ok) throw new Error(json?.message || `Gagal hapus ${res.status}`);
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function uploadPeraturanFile(file: File, rtId?: number | null): Promise<string> {
  const base = baseUrl();
  if (!base || CONFIG.useLocalData) return URL.createObjectURL(file);
  const dataBase64 = await fileToBase64(file);
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getAdminToken();
  if (token) h.Authorization = `Bearer ${token}`;
  const url = `${base}/api/files${rtId ? `?rtId=${rtId}` : ''}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({ mimeType: file.type, dataBase64 }),
  });
  const json = (await res.json().catch(() => null)) as { data?: { id: string; url: string }; message?: string } | null;
  if (!res.ok) throw new Error(json?.message || `Upload gagal ${res.status}`);
  return json?.data?.url || '';
}

export async function uploadPeraturanImage(file: File, rtId?: number | null): Promise<string> {
  return uploadPeraturanFile(file, rtId);
}
