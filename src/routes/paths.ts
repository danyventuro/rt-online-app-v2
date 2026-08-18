const ROOTS = {
  AUTH: '/auth',
};

export const paths = {
  faqs: '/faqs',
  share: {
    root: '/beranda',
    login: '/login',
    laporanKeuangan: '/laporan-keuangan',
    laporanTunggakanIuran: '/laporan-tunggakan-iuran',
    warga: '/warga',
    peraturan: '/peraturan',
    peraturanDetail: (id: string) => `/peraturan/${id}`,
    // Deep link identifying the RT by slug instead of a share token — public,
    // bypasses the password gate (slug isn't a secret). Only `beranda` has a
    // slug variant; the other report routes stay unslugged (data isn't split
    // per RT yet — see RTOnline-Express/db/schema.sql).
    bySlug: {
      beranda: (slug: string) => `/${slug}/beranda`,
    },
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
