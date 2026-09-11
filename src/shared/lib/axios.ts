import type { AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';

import axios from 'axios';

import { CONFIG } from 'src/shared/config';

declare module 'axios' {
  export interface AxiosRequestConfig {
    _retry?: boolean;
    _skipAuthRefresh?: boolean;
  }
}

type RetriableConfig = InternalAxiosRequestConfig;

type RefreshHandler = (
  refreshToken: string
) => Promise<{ access_token: string; refresh_token: string }>;
type UnauthorizedHandler = () => void;
type RefreshTokens = { access_token: string; refresh_token: string };

const axiosInstance = axios.create({
  baseURL: CONFIG.serverUrl,
  headers: { 'Content-Type': 'application/json' },
});

let getAccessTokenFn: () => string | null = () => null;
let getRefreshTokenFn: () => string | null = () => null;
let refreshHandler: RefreshHandler | null = null;
let onUnauthorized: UnauthorizedHandler | null = null;

let refreshPromise: Promise<RefreshTokens> | null = null;

// Satu-satunya jalur refresh token. Interceptor 401 DAN checkUserSession
// wajib lewat sini — kalau keduanya memanggil endpoint refresh paralel dan
// BE memakai rotasi refresh token one-time-use, panggilan kedua kena 401 dan
// sesi dianggap mati (auto-logout saat refresh halaman / StrictMode double
// mount). Dedup di sini menjamin cuma satu request jalan pada satu waktu.
export function refreshTokensDeduped(): Promise<RefreshTokens> {
  if (!refreshPromise) {
    const refreshToken = getRefreshTokenFn();
    if (!refreshToken || !refreshHandler) {
      return Promise.reject(new Error('No refresh token available'));
    }
    refreshPromise = refreshHandler(refreshToken).finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export function configureAxiosAuth(opts: {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  onRefresh: RefreshHandler;
  onUnauthorized: UnauthorizedHandler;
}) {
  getAccessTokenFn = opts.getAccessToken;
  getRefreshTokenFn = opts.getRefreshToken;
  refreshHandler = opts.onRefresh;
  onUnauthorized = opts.onUnauthorized;
  // refreshPromise SENGAJA tidak di-reset di sini: `.finally()` pada
  // refreshTokensDeduped() sudah menjamin promise selalu dibersihkan setelah
  // settle, dan me-reset saat in-flight (StrictMode memanggil efek ini dua
  // kali) justru memicu dua POST refresh dengan token one-time-use yang sama.
}

// Origin yang berhak menerima JWT sesi ini. `serverUrl` kosong (build tanpa BE
// dashboard) -> origin aplikasi sendiri, supaya URL relatif tetap dapat token
// seperti sebelumnya.
function originTepercaya(): string {
  try {
    return new URL(CONFIG.serverUrl || window.location.origin, window.location.origin).origin;
  } catch {
    return window.location.origin;
  }
}

function originTujuan(config: InternalAxiosRequestConfig): string | null {
  try {
    const base = config.baseURL || CONFIG.serverUrl || window.location.origin;
    return new URL(config.url ?? '', new URL(base, window.location.origin)).origin;
  } catch {
    return null;
  }
}

axiosInstance.interceptors.request.use((config) => {
  const token = getAccessTokenFn();
  // JWT ini milik backend dashboard (CONFIG.serverUrl). Instance yang sama juga
  // dipakai endpoint share publik dengan `baseURL: CONFIG.reportServerUrl` —
  // host BERBEDA. Tanpa penjagaan origin di sini, kredensial sesi pengurus ikut
  // terkirim ke host itu setiap kali warga yang kebetulan login membuka halaman
  // share, dan Authorization (header non-simple) juga memaksa preflight CORS
  // yang tidak perlu. Header yang sudah diisi pemanggil TIDAK disentuh.
  if (token && !config.headers.Authorization && originTujuan(config) === originTepercaya()) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    const status = error.response?.status;

    if (status === 401 && original && !original._retry && !original._skipAuthRefresh) {
      const refreshToken = getRefreshTokenFn();
      if (!refreshToken || !refreshHandler) {
        onUnauthorized?.();
        return Promise.reject(normalizeError(error));
      }

      original._retry = true;

      try {
        const tokens = await refreshTokensDeduped();
        if (!original.headers) {
          original.headers = {} as InternalAxiosRequestConfig['headers'];
        }
        original.headers.Authorization = `Bearer ${tokens.access_token}`;
        return axiosInstance(original);
      } catch (refreshError) {
        onUnauthorized?.();
        return Promise.reject(normalizeError(refreshError));
      }
    }

    return Promise.reject(normalizeError(error));
  }
);

function normalizeError(error: unknown): Error {
    if (axios.isAxiosError(error)) {
      const payload = error.response?.data as Record<string, unknown> | undefined;
      const detail =
        (payload?.error as string) ||
        (payload?.message as string) ||
        error.message ||
        'Something went wrong!';
      const wrapped = new Error(detail);
      (wrapped as Error & { status?: number }).status = error.response?.status;
      if (payload?.trx_id) {
        (wrapped as Error & { trx_id?: string }).trx_id = payload.trx_id as string;
      }
      return wrapped;
  }
  if (error instanceof Error) return error;
  return new Error('Something went wrong!');
}

export default axiosInstance;

export const fetcher = async <T = unknown>(
  args: string | [string, AxiosRequestConfig]
): Promise<T> => {
  const [url, config] = Array.isArray(args) ? args : [args, {}];
  const res = await axiosInstance.get<T>(url, config);
  return res.data;
};

export function withoutAuthRefresh(config: AxiosRequestConfig = {}): AxiosRequestConfig {
  return { ...config, _skipAuthRefresh: true };
}

export const endpoints = {
  auth: {
    signIn: '/core/v1/auth/signin',
    signUp: '/core/v1/auth/signup',
    google: '/core/v1/auth/google',
    refresh: '/core/v1/auth/refresh',
    logout: '/core/v1/auth/logout',
    logoutAll: '/core/v1/auth/logout-all',
    switchCompany: '/core/v1/auth/switch-company',
    me: '/core/v1/auth/me',
    companies: '/core/v1/auth/companies',
  },
  core: {
    companies: {
      list: '/core/v1/companies',
      byId: (id: string) => `/core/v1/companies/${id}`,
    },
    branches: {
      list: '/core/v1/branches',
      byCompanies: '/core/v1/branches/by-companies',
      byId: (id: string) => `/core/v1/branches/${id}`,
    },
    roles: {
      list: '/core/v1/roles',
      byId: (id: string) => `/core/v1/roles/${id}`,
      permissions: (id: string) => `/core/v1/roles/${id}/permissions`,
    },
    users: {
      list: '/core/v1/users',
      byId: (id: string) => `/core/v1/users/${id}`,
      branches: (id: string) => `/core/v1/users/${id}/branches`,
      companies: (id: string) => `/core/v1/users/${id}/companies`,
    },
    auditLogs: {
      root: '/core/v1/audit-logs',
    },
    translationOverrides: {
      base: (clientId: string) => `/core/v1/admin/clients/${clientId}/translation-overrides`,
      byKey: (clientId: string, key: string) =>
        `/core/v1/admin/clients/${clientId}/translation-overrides/${encodeURIComponent(key)}`,
      public: '/core/v1/translation-overrides',
    },
  },
  report: {
    // Public share reports on RTOnline-Express (base URL `CONFIG.reportServerUrl`,
    // not `serverUrl`). No JWT; the `share_token` query param marks a live report
    // instead of demo data. Contract: RTOnline-Express/INTEGRASI-FE-BE.md §2.
    share: {
      laporanKeuangan: '/laporan-keuangan',
      laporanKeuanganTrend: '/laporan-keuangan/trend',
      laporanTunggakanIuran: '/laporan-tunggakan-iuran',
    },
    // /:slug/beranda deep link + share-gate login — same host as `share`
    // above, but under /api (RTOnline-Express/routes/api.js), public.
    rtProfile: {
      bySlug: '/api/rt-profile/by-slug',
      login: '/api/rt-profile/login',
    },
    // Peraturan warga — publik (tanpa JWT), host yang sama dengan `rtProfile`.
    // Daftar peraturan + link PDF-nya. BE men-scope hasilnya per RT lewat
    // `?share_token=<sheetId>`; tanpa itu ia jatuh ke RT utama (id=1) dan
    // menampilkan peraturan RT lain. Token dikirim di getPeraturan().
    peraturan: '/api/peraturan',
    // Bukti pembayaran iuran — publik (tanpa JWT), host yang sama dengan
    // `peraturan`. Kode ref-nya (mis. "PI/004/09/2026") memang mengandung garis
    // miring dan dikirim APA ADANYA: BE mencocokkan string utuh itu, dan URL
    // yang dibagikan ke warga lewat Google Sheet juga tidak ter-encode. JANGAN
    // encodeURIComponent di sini.
    //
    // `slug` menentukan RT-nya. Sejak kode ref dipendekkan (slug RT dikeluarkan
    // dari kodenya), "PI/004/09/2026" bisa dimiliki setiap RT — BE menolak
    // mencarinya tanpa slug daripada berisiko menyajikan bukti RT lain. Slug-nya
    // sendiri ada di URL halaman (/:slug/bukti/*), jadi meneruskannya gratis.
    // Kode format LAMA (yang masih memuat slug) tetap dilayani tanpa param ini.
    bukti: (kodeRef: string, slug?: string) =>
      `/api/bukti/${kodeRef}${slug ? `?slug=${encodeURIComponent(slug)}` : ''}`,
    whatsapp: {
      laporanKeuangan: '/api/whatsapp-report/laporan-keuangan',
    },
  },
  paket: {
    generateQr: '/api/payment/generate-qr',
    qrisImage: '/api/payment/qris-image',
    status: (trxId: string) => `/api/payment/status/${trxId}`,
    cancel: (trxId: string) => `/api/payment/pending/${trxId}`,
    profile: '/api/account/profile',
  },
} as const;
