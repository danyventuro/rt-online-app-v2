import type { RouteObject } from 'react-router';

import { lazy, Suspense } from 'react';

import { AdminGuard } from 'src/module/admin/features/auth/guard/admin-guard';

const AdminLoginPage = lazy(() => import('src/module/admin/features/auth/pages/admin-login-page'));
const AdminHomePage = lazy(() => import('src/module/admin/features/home/pages/admin-home-page'));
const AdminProfilPage = lazy(() => import('src/module/admin/features/profile/pages/admin-profil-page'));
const AdminWhatsappPage = lazy(() => import('src/module/admin/features/whatsapp/pages/admin-whatsapp-page'));
const AdminPaketPage = lazy(() => import('src/module/admin/features/paket/pages/admin-paket-page'));
const AdminPaketQrisPage = lazy(() => import('src/module/admin/features/paket/pages/admin-paket-qris-page'));
const AdminPeraturanPage = lazy(() => import('src/module/admin/features/peraturan/pages/admin-peraturan-page'));
const AdminPeraturanDetailPage = lazy(() => import('src/module/admin/features/peraturan/pages/admin-peraturan-detail-page'));
const AdminInfoWargaPage = lazy(() => import('src/module/admin/features/info-warga/pages/admin-info-warga-page'));

export const adminRoutes: RouteObject[] = [
  // Login: public, generic (without slug) - for "Masuk Pengurus" from footer
  {
    path: 'admin/login',
    element: (
      <Suspense fallback={null}>
        <AdminLoginPage />
      </Suspense>
    ),
  },
  // Login: public, per slug
  {
    path: ':slug/admin/login',
    element: (
      <Suspense fallback={null}>
        <AdminLoginPage />
      </Suspense>
    ),
  },
  // Protected admin subtree
  {
    path: ':slug/admin',
    element: <AdminGuard />,
    children: [
      { index: true, element: <AdminHomePage /> },
      { path: 'profil', element: <AdminProfilPage /> },
      { path: 'whatsapp', element: <AdminWhatsappPage /> },
      { path: 'paket', element: <AdminPaketPage /> },
      { path: 'paket/qris', element: <AdminPaketQrisPage /> },
      { path: 'peraturan', element: <AdminPeraturanPage /> },
      { path: 'peraturan/:id', element: <AdminPeraturanDetailPage /> },
      { path: 'info-warga', element: <AdminInfoWargaPage /> },
    ],
  },
];
