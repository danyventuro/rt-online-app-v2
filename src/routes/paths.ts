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
