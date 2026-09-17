const ROOTS = {
  AUTH: '/auth',
};

export const paths = {
  faqs: '/faqs',
  share: {
    root: '/',
    login: '/login',
    laporanKeuangan: '/laporan-keuangan',
    laporanTunggakanIuran: '/laporan-tunggakan-iuran',
    warga: '/warga',
    peraturan: '/peraturan',
    peraturanDetail: (peraturanSlug: string) => `/peraturan/${peraturanSlug}`,
    // Deep link identifying the RT by slug instead of a share token. Beranda
    // bypasses the password gate (slug isn't a secret); halaman lain tetap
    // ber-gate tapi URL-nya konsisten membawa slug RT aktif.
    //
    // Home duduk langsung di segmen identitas ('/:slug', root '/') supaya link
    // yang dibagikan sependek mungkin. Bentuk lama ('/:slug/beranda',
    // '/beranda') tetap dilayani rutenya — lihat routes/sections/share.tsx.
    bySlug: {
      beranda: (slug: string) => `/${slug}`,
      laporanKeuangan: (slug: string) => `/${slug}/laporan-keuangan`,
      laporanTunggakanIuran: (slug: string) => `/${slug}/laporan-tunggakan-iuran`,
      warga: (slug: string) => `/${slug}/warga`,
      peraturanDetail: (slug: string, peraturanSlug: string) => `/${slug}/peraturan/${peraturanSlug}`,
      // Kode ref bukti pembayaran mengandung garis miring ("PI/rt-02-rw-01/004/09/2026"),
      // jadi ia menempati BEBERAPA segmen URL — rutenya splat (':slug/bukti/*'),
      // dan kode ref-nya tidak di-encode supaya alamat yang dibagikan BE ke
      // Google Sheet sama persis dengan yang dibaca FE.
      bukti: (slug: string, kodeRef: string) => `/${slug}/bukti/${kodeRef}`,
    },
  },
  admin: {
    login: (slug?: string) => slug ? `/${slug}/admin/login` : '/admin/login',
    loginGeneric: () => '/admin/login',
    home: (slug: string) => `/${slug}/admin`,
    profil: (slug: string) => `/${slug}/admin/profil`,
    whatsapp: (slug: string) => `/${slug}/admin/whatsapp`,
    paket: (slug: string) => `/${slug}/admin/paket`,
    paketQris: (slug: string) => `/${slug}/admin/paket/qris`,
    peraturan: (slug: string) => `/${slug}/admin/peraturan`,
    peraturanDetail: (slug: string, id: string) => `/${slug}/admin/peraturan/${id}`,
    infoWarga: (slug: string) => `/${slug}/admin/info-warga`,
  },
  auth: {
    jwt: {
      signIn: `${ROOTS.AUTH}/jwt/sign-in`,
      signUp: `${ROOTS.AUTH}/jwt/sign-up`,
    },
  },
  dashboard: {
    root: '/home',
    dashboards: {
      finance: '/dashboards/finance',
      monitoring: '/dashboards/monitoring',
      sales: '/dashboards/sales',
    },
    settings: {
      branches: '/settings/branches',
      roles: '/settings/roles',
      users: '/settings/users',
      translationOverride: '/settings/translation-override',
    },
  },
};
