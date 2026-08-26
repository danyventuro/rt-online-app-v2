import { CONFIG } from 'src/shared/config';

export type Peraturan = {
  id: number;
  judul: string;
  file_url: string;
  kategori?: string;
  rt_id: number;
  created_at: string;
};

const ADMIN_KEY = 'rtonline_admin';

function baseUrl(): string {
  return (CONFIG.reportServerUrl || '').replace(/\/$/, '');
}

function authHeaders(): Record<string, string> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const raw = localStorage.getItem(ADMIN_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { password?: string; entry?: { password?: string } };
      const pwd = (parsed as { password?: string }).password || '';
      if (pwd) h['X-Webhook-Secret'] = pwd;
    }
  } catch {
    void 0;
  }
  return h;
}

function ensureBase(): string {
  const base = baseUrl();
  if (!base || CONFIG.useLocalData) throw new Error('Server belum dikonfigurasi');
  return base;
}

export async function listPeraturan(rtId?: number | null): Promise<Peraturan[]> {
  const base = baseUrl();
  if (!base || CONFIG.useLocalData) return [];
  const url = `${base}/api/peraturan${rtId ? `?rtId=${rtId}` : ''}`;
  const res = await fetch(url);
  const json = (await res.json().catch(() => null)) as { data?: Peraturan[] } | null;
  if (!res.ok) throw new Error(json ? (json as { message?: string }).message || 'Gagal memuat peraturan' : `Gagal ${res.status}`);
  return json?.data ?? [];
}

export async function createPeraturan(payload: { judul: string; file_url: string; kategori?: string; rtId?: number | null }): Promise<Peraturan> {
  const base = ensureBase();
  const url = `${base}/api/peraturan${payload.rtId ? `?rtId=${payload.rtId}` : ''}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ judul: payload.judul, file_url: payload.file_url, kategori: payload.kategori }),
  });
  const json = (await res.json().catch(() => null)) as { data?: Peraturan; message?: string } | null;
  if (!res.ok) throw new Error(json?.message || `Gagal buat ${res.status}`);
  return json?.data as Peraturan;
}

export async function updatePeraturan(id: number, payload: { judul?: string; file_url?: string; kategori?: string }): Promise<Peraturan> {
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

export async function uploadPeraturanFile(file: File, rtId?: number | null): Promise<string> {
  const base = baseUrl();
  if (!base || CONFIG.useLocalData) return URL.createObjectURL(file);
  const fd = new FormData();
  fd.append('file', file);
  // pakai password admin yang tersimpan di rtonline_admin (per-admin), bukan shared secret global
  const h: Record<string, string> = {};
  try {
    const raw = localStorage.getItem(ADMIN_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { password?: string };
      if (parsed.password) h['X-Webhook-Secret'] = parsed.password;
    }
  } catch {
    void 0;
  }
  const url = `${base}/api/files${rtId ? `?rtId=${rtId}` : ''}`;
  const res = await fetch(url, { method: 'POST', headers: h, body: fd });
  const json = (await res.json().catch(() => null)) as { data?: { id: string }; fileUrl?: string; url?: string; message?: string } | null;
  if (!res.ok) throw new Error(json?.message || `Upload gagal ${res.status}`);
  const fileId = json?.data?.id;
  if (fileId) return `${base}/api/files/${fileId}`;
  return json?.fileUrl || json?.url || '';
}
