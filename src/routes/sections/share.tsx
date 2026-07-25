import type { RouteObject } from 'react-router';

import i18next from 'i18next';
import { Outlet } from 'react-router';
import { lazy, Suspense, useState, useEffect } from 'react';

import { isShareUnlocked } from 'src/module/report/features/share-report/constant';
import { ShareGate } from 'src/module/report/features/share-report/components/share-gate';
import {
  ShareReportRouteSkeleton,
  type ShareReportSkeletonVariant,
} from 'src/module/report/features/share-report/components/share-report-skeleton';

import { usePathname } from '../hooks';

// ----------------------------------------------------------------------
// Public share reports — opened by warga from a shared link (no auth).
// Access is authorized by the `token` query param, validated by the BE.

const ShareLaporanKeuanganPage = lazy(
  () => import('src/module/report/features/share-report/pages/laporan-keuangan')
);
const ShareLaporanTunggakanPage = lazy(
  () => import('src/module/report/features/share-report/pages/laporan-tunggakan-iuran')
);
const ShareWargaPage = lazy(() => import('src/module/report/features/share-report/pages/warga'));
const ShareHomePage = lazy(() => import('src/module/report/features/share-report/pages'));

// ----------------------------------------------------------------------

function SuspenseOutlet() {
  const pathname = usePathname();
  const skeletonVariant: ShareReportSkeletonVariant = pathname.endsWith('/laporan-keuangan')
    ? 'financial'
    : pathname.endsWith('/laporan-tunggakan-iuran')
      ? 'dues'
      : 'home';

  // Password gate di depan semua halaman share (per sesi tab). Kata sandi
  // belum di-set — submit apa pun lolos, lihat ShareGate.
  const [unlocked, setUnlocked] = useState(isShareUnlocked);

  // Share reports are consumed by warga and have no language switcher, so they
  // always render in Bahasa Indonesia. (The i18n detector caches the app
  // fallback to localStorage on init, so a "not set yet" check is impossible.)
  useEffect(() => {
    if (i18next.resolvedLanguage !== 'id') {
      i18next.changeLanguage('id');
    }
  }, []);

  if (!unlocked) {
    return <ShareGate onUnlock={() => setUnlocked(true)} />;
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
    ],
  },
];
