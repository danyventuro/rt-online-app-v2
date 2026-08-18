import type { RouteObject } from 'react-router';

import i18next from 'i18next';
import { Outlet, Navigate } from 'react-router';
import { lazy, Suspense, useState, useEffect } from 'react';

import { paths } from 'src/routes/paths';

import { CONFIG } from 'src/shared/config';
import { ShareAuthGate } from 'src/module/report/features/share-report/components/share-gate';
import {
  ShareReportRouteSkeleton,
  type ShareReportSkeletonVariant,
} from 'src/module/report/features/share-report/components/share-report-skeleton';

import { useRouter, usePathname, useSearchParams } from '../hooks';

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
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const skeletonVariant: ShareReportSkeletonVariant = pathname.endsWith('/laporan-keuangan')
    ? 'financial'
    : pathname.endsWith('/laporan-tunggakan-iuran')
      ? 'dues'
      : pathname.startsWith(`${paths.share.peraturan}/`)
        ? 'peraturan'
        : 'home';

  // Gate punya URL sendiri (/login) supaya alamat yang dibuka warga selalu
  // menunjukkan halaman yang benar-benar dibuka, bukan /beranda dipakai-ulang
  // buat konten apa pun. State in-memory — pindah tab lewat bottom nav tetap
  // terbuka, refresh menutup lagi. Sengaja tidak bergantung `authenticated`:
  // mode local data auto sign-in (auth-provider), jadi gate berbasis auth
  // tidak akan pernah kelihatan.
  const [revealed, setRevealed] = useState(false);
  const isLoginPath = pathname === paths.share.login;
  // /:slug/beranda is a direct, intentionally shareable link — the slug isn't
  // a secret (unlike the RT password), so it skips the gate entirely.
  const isSlugBerandaPath = /^\/[^/]+\/beranda$/.test(pathname) && pathname !== paths.share.root;

  // Share reports are consumed by warga and have no language switcher, so they
  // always render in Bahasa Indonesia. (The i18n detector caches the app
  // fallback to localStorage on init, so a "not set yet" check is impossible.)
  useEffect(() => {
    if (i18next.resolvedLanguage !== 'id') {
      i18next.changeLanguage('id');
    }
  }, []);

  if (!isLoginPath && !isSlugBerandaPath && !revealed && !CONFIG.auth.skip) {
    const token = searchParams.get('token');
    const next = `${pathname}${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    const loginParams = new URLSearchParams();
    if (token) loginParams.set('token', token);
    if (pathname !== paths.share.root) loginParams.set('next', next);
    const query = loginParams.toString();
    return <Navigate to={query ? `${paths.share.login}?${query}` : paths.share.login} replace />;
  }

  if (isLoginPath) {
    return (
      <ShareAuthGate
        onEnter={(profile) => {
          // Gate kelar buat login RT manapun — tanpa ini, RT selain id=1
          // ke-bounce balik ke /login begitu buka /laporan-keuangan dkk (gate
          // di baris 70 gak tahu bedanya "belum pernah login" vs "sudah login
          // RT lain"), kelihatan kayak logout tiba-tiba padahal bukan.
          setRevealed(true);
          // RT utama (id=1): datanya penuh lewat jalur token lama, jadi tetap
          // hormati `next` (deep link ke laporan-keuangan dst). RT lain cuma
          // punya profil (belum ada laporan/tunggakan per RT), jadi diarahkan
          // ke /:slug/beranda-nya sendiri — halaman itu sudah tahu cara
          // nampilin placeholder buat bagian yang belum tersedia.
          if (profile.id === 1) {
            router.replace(searchParams.get('next') || paths.share.root);
            return;
          }
          router.replace(profile.slug ? paths.share.bySlug.beranda(profile.slug) : paths.share.root);
        }}
      />
    );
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
      { path: 'login', element: null },
      { path: 'beranda', element: <ShareHomePage /> },
      { path: ':slug/beranda', element: <ShareHomePage /> },
      { path: 'laporan-keuangan', element: <ShareLaporanKeuanganPage /> },
      { path: 'laporan-tunggakan-iuran', element: <ShareLaporanTunggakanPage /> },
      { path: 'warga', element: <ShareWargaPage /> },
      { path: 'peraturan/:id', element: <SharePeraturanPage /> },
    ],
  },
];
