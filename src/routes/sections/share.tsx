import type { RouteObject } from 'react-router';

import i18next from 'i18next';
import { Outlet } from 'react-router';
import { lazy, Suspense, useState, useEffect } from 'react';

import { paths } from 'src/routes/paths';

import { CONFIG } from 'src/shared/config';
import { ShareAuthGate } from 'src/module/report/features/share-report/components/share-gate';
import {
  ShareReportRouteSkeleton,
  type ShareReportSkeletonVariant,
} from 'src/module/report/features/share-report/components/share-report-skeleton';

import { usePathname } from '../hooks';

// ----------------------------------------------------------------------
// Share reports — opened by warga from a shared link. Routes are public
// (no redirect), but the data needs a signed-in session; the report `token`
// query param is still what scopes the data on the BE.

const ShareLaporanKeuanganPage = lazy(
  () => import('src/module/report/features/share-report/pages/laporan-keuangan')
);
const ShareLaporanTunggakanPage = lazy(
  () => import('src/module/report/features/share-report/pages/laporan-tunggakan-iuran')
);
const ShareWargaPage = lazy(() => import('src/module/report/features/share-report/pages/warga'));
const SharePeraturanPage = lazy(
  () => import('src/module/report/features/share-report/pages/peraturan')
);
const ShareHomePage = lazy(() => import('src/module/report/features/share-report/pages'));

// ----------------------------------------------------------------------

function SuspenseOutlet() {
  const pathname = usePathname();
  const skeletonVariant: ShareReportSkeletonVariant = pathname.endsWith('/laporan-keuangan')
    ? 'financial'
    : pathname.endsWith('/laporan-tunggakan-iuran')
      ? 'dues'
      : pathname.startsWith(`${paths.share.peraturan}/`)
        ? 'peraturan'
        : 'home';

  // Route share publik, datanya tidak: isi halaman diganti ShareAuthGate (shell
  // tetap render), jadi tidak ada request data yang jalan sebelum dibuka.
  // State in-memory — pindah tab lewat bottom nav tetap terbuka, refresh menutup
  // lagi. Sengaja tidak bergantung `authenticated`: mode local data auto sign-in
  // (auth-provider), jadi gate berbasis auth tidak akan pernah kelihatan.
  const [revealed, setRevealed] = useState(false);

  // Share reports are consumed by warga and have no language switcher, so they
  // always render in Bahasa Indonesia. (The i18n detector caches the app
  // fallback to localStorage on init, so a "not set yet" check is impossible.)
  useEffect(() => {
    if (i18next.resolvedLanguage !== 'id') {
      i18next.changeLanguage('id');
    }
  }, []);

  if (!revealed && !CONFIG.auth.skip) {
    return <ShareAuthGate onEnter={() => setRevealed(true)} />;
  }

  return (
    <Suspense key={pathname} fallback={<ShareReportRouteSkeleton variant={skeletonVariant} />}>
      <Outlet />
    </Suspense>
  );
}

export const shareRoutes: RouteObject[] = [
  {
    element: <SuspenseOutlet />,
    children: [
      { path: 'beranda', element: <ShareHomePage /> },
      { path: 'laporan-keuangan', element: <ShareLaporanKeuanganPage /> },
      { path: 'laporan-tunggakan-iuran', element: <ShareLaporanTunggakanPage /> },
      { path: 'warga', element: <ShareWargaPage /> },
      { path: 'peraturan/:id', element: <SharePeraturanPage /> },
    ],
  },
];
