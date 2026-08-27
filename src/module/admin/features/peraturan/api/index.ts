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

export async function createPeraturan(payload: { judul: string; file_url?: string; fileUrl?: string; image_url?: string; imageUrl?: string; ringkasan?: string; kategori?: string; berlaku_sejak?: string; berlakuSejak?: string; rtId?: number | null }): Promise<Peraturan> {
  const base = ensureBase();
  const url = `${base}/api/peraturan${payload.rtId ? `?rtId=${payload.rtId}` : ''}`;
  const fileUrl = payload.fileUrl ?? payload.file_url ?? '';
  const imageUrl = payload.imageUrl ?? payload.image_url;
  const berlakuSejak = payload.berlakuSejak ?? payload.berlaku_sejak;
  const body: Record<string, unknown> = { judul: payload.judul, fileUrl, imageUrl, ringkasan: payload.ringkasan, kategori: payload.kategori, berlakuSejak };
  // kirim alias snake untuk kompatibilitas BE lama
  (body as Record<string, unknown>).file_url = fileUrl;
  (body as Record<string, unknown>).image_url = imageUrl;
  (body as Record<string, unknown>).berlaku_sejak = berlakuSejak;
  const res = await fetch(url, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => null)) as { data?: Peraturan; message?: string } | null;
  if (!res.ok) throw new Error(json?.message || `Gagal buat ${res.status}`);
  return json?.data as Peraturan;
}

export async function updatePeraturan(id: number, payload: { judul?: string; file_url?: string; fileUrl?: string; image_url?: string; imageUrl?: string; ringkasan?: string; kategori?: string; berlaku_sejak?: string; berlakuSejak?: string }): Promise<Peraturan> {
  const base = ensureBase();
  const url = `${base}/api/peraturan/${id}`;
  const body: Record<string, unknown> = {};
  if (payload.judul !== undefined) body.judul = payload.judul;
  if (payload.file_url !== undefined || payload.fileUrl !== undefined) {
    const v = payload.fileUrl ?? payload.file_url;
    body.fileUrl = v;
    body.file_url = v;
  }
  if (payload.image_url !== undefined || payload.imageUrl !== undefined) {
    const v = payload.imageUrl ?? payload.image_url;
    body.imageUrl = v;
    body.image_url = v;
  }
  if (payload.ringkasan !== undefined) body.ringkasan = payload.ringkasan;
  if (payload.kategori !== undefined) body.kategori = payload.kategori;
  if (payload.berlaku_sejak !== undefined || payload.berlakuSejak !== undefined) {
    const v = payload.berlakuSejak ?? payload.berlaku_sejak;
    body.berlakuSejak = v;
    body.berlaku_sejak = v;
  }
  const res = await fetch(url, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(body),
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
