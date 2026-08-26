import type { RouteObject } from 'react-router';

import { Outlet } from 'react-router';
import { lazy, Suspense } from 'react';

import { AdminGuard } from 'src/module/admin/features/auth/guard/admin-guard';

const AdminLoginPage = lazy(() => import('src/module/admin/features/auth/pages/admin-login-page'));
const AdminHomePage = lazy(() => import('src/module/admin/features/home/pages/admin-home-page'));
const AdminProfilPage = lazy(() => import('src/module/admin/features/profile/pages/admin-profil-page'));
const AdminWhatsappPage = lazy(() => import('src/module/admin/features/whatsapp/pages/admin-whatsapp-page'));
const AdminPaketPage = lazy(() => import('src/module/admin/features/paket/pages/admin-paket-page'));
const AdminPeraturanPage = lazy(() => import('src/module/admin/features/peraturan/pages/admin-peraturan-page'));

function SuspenseOutlet() {
  return (
    <Suspense fallback={null}>
      <Outlet />
    </Suspense>
  );
}

export const adminRoutes: RouteObject[] = [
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
      {
        element: <SuspenseOutlet />,
        children: [
          { index: true, element: <Suspense fallback={null}><AdminHomePage /></Suspense> },
          { path: 'profil', element: <Suspense fallback={null}><AdminProfilPage /></Suspense> },
          { path: 'whatsapp', element: <Suspense fallback={null}><AdminWhatsappPage /></Suspense> },
          { path: 'paket', element: <Suspense fallback={null}><AdminPaketPage /></Suspense> },
          { path: 'peraturan', element: <Suspense fallback={null}><AdminPeraturanPage /></Suspense> },
        ],
      },
    ],
  },
];
