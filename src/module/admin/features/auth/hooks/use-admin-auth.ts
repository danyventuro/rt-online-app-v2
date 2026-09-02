import { useCallback, useSyncExternalStore } from 'react';

import { CONFIG } from 'src/shared/config';

const STORAGE_KEY = 'rtonline_admin';

type AdminEntry = {
  id: number | null;
  nama: string;
  alamat: string;
  bannerUrl: string;
  waAdmin: string;
  noHubung: string;
  slug: string;
  sheetId: string | null;
};

type Stored = {
  slug: string;
  entry: AdminEntry;
  token: string;
  at: number;
};

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function normalizePhone(phone: string): string {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return digits;
}

function readStored(): Stored | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Stored;
    if (!parsed?.slug || !parsed?.entry) return null;
    // Expire setelah 7 hari (issue #100060) + paksa logout sesi lama tanpa token (issue #100061)
    if (!parsed.token || !parsed.at || Date.now() - parsed.at > TOKEN_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeStored(data: Stored | null) {
  if (!data) {
    localStorage.removeItem(STORAGE_KEY);
    cachedRaw = null;
    cachedParsed = null;
  } else {
    const raw = JSON.stringify(data);
    localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedParsed = data;
  }
}

const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  const handler = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) cb();
  };
  window.addEventListener('storage', handler);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', handler);
  };
}
function notify() {
  listeners.forEach((cb) => cb());
}
let cachedRaw: string | null = null;
let cachedParsed: Stored | null = null;
function getSnapshot(): Stored | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === cachedRaw) return cachedParsed;
  cachedRaw = raw;
  if (!raw) {
    cachedParsed = null;
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Stored;
    if (!parsed?.slug || !parsed?.entry || !parsed.token || !parsed.at || Date.now() - parsed.at > TOKEN_TTL_MS) {
      cachedParsed = null;
      return null;
    }
    cachedParsed = parsed;
    return parsed;
  } catch {
    cachedParsed = null;
    return null;
  }
}

export function useAdminAuth(slug?: string) {
  const stored = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const isLoggedIn = !!stored && (!slug || stored.slug === slug);

  const login = useCallback(
    async (phone: string, password: string): Promise<{ ok: boolean; message?: string; entry?: AdminEntry }> => {
      if (!phone?.trim() || !password?.trim()) return { ok: false, message: 'No. HP dan Password wajib diisi.' };
      const normPhone = normalizePhone(phone);
      if (!CONFIG.reportServerUrl || CONFIG.useLocalData) {
        const demo: AdminEntry = {
          id: 1,
          nama: 'RT Demo',
          alamat: 'Jl. Demo No. 1',
          bannerUrl: '',
          waAdmin: normPhone,
          noHubung: '',
          slug: slug || 'demo',
          sheetId: CONFIG.reportToken || 'demo-sheet',
        };
        const data: Stored = { slug: slug || 'demo', entry: demo, token: `demo-${Date.now()}`, at: Date.now() };
        writeStored(data);
        notify();
        return { ok: true, entry: demo };
      }
      try {
        const base = CONFIG.reportServerUrl.replace(/\/$/, '');
        const res = await fetch(`${base}/api/rt-profile/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: normPhone, password }),
        });
        const json = (await res.json().catch(() => null)) as { data?: AdminEntry; token?: string; message?: string; success?: boolean } | null;
        if (!res.ok) {
          const msg = json?.message || `Gagal login (${res.status})`;
          return { ok: false, message: msg };
        }
        const entry = json?.data as AdminEntry | undefined;
        const token = json?.token as string | undefined;
        if (!entry) return { ok: false, message: 'Respons login tidak lengkap.' };
        if (!token) return { ok: false, message: 'Token tidak ada di respons login.' };
        const finalSlug = entry.slug || slug || '';
        const data: Stored = { slug: finalSlug, entry, token, at: Date.now() };
        writeStored(data);
        notify();
        return { ok: true, entry };
      } catch (err) {
        return { ok: false, message: (err as Error).message || 'Gagal menghubungi server.' };
      }
    },
    [slug]
  );

  const logout = useCallback(() => {
    writeStored(null);
    notify();
  }, []);

  const setEntry = useCallback((entry: AdminEntry) => {
    const cur = readStored();
    if (!cur) return;
    if (JSON.stringify(cur.entry) === JSON.stringify(entry)) return;
    writeStored({ ...cur, entry, at: cur.at });
    notify();
  }, []);

  const getToken = useCallback((): string | null => {
    const cur = readStored();
    return cur?.token ?? null;
  }, []);

  return {
    isLoggedIn,
    entry: stored?.entry ?? null,
    slug: stored?.slug ?? null,
    login,
    logout,
    setEntry,
    getToken,
  };
}

export function getAdminToken(): string | null {
  const data = readStored();
  return data?.token ?? null;
}
