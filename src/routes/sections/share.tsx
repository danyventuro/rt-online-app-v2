import type { RouteObject } from 'react-router';

import i18next from 'i18next';
import { Outlet, Navigate } from 'react-router';
import { lazy, Suspense, useState, useEffect } from 'react';

import { paths } from 'src/routes/paths';

import { CONFIG } from 'src/shared/config';
import { getActiveRt } from 'src/module/report/features/share-report/hooks/use-active-rt';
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

// All five point at the SAME dynamic import specifier on purpose — see
// pages/lazy-bundle.tsx. That collapses them into one chunk, fetched once,
// so switching between beranda/keuangan/iuran/warga/peraturan after the
// first share page load never triggers another network fetch.
const shareBundle = () => import('src/module/report/features/share-report/pages/lazy-bundle');
const ShareLaporanKeuanganPage = lazy(() =>
  shareBundle().then((m) => ({ default: m.ShareLaporanKeuanganPage }))
);
const ShareLaporanTunggakanPage = lazy(() =>
  shareBundle().then((m) => ({ default: m.ShareLaporanTunggakanPage }))
);
const ShareWargaPage = lazy(() => shareBundle().then((m) => ({ default: m.ShareWargaPage })));
const SharePeraturanPage = lazy(() =>
  shareBundle().then((m) => ({ default: m.SharePeraturanPage }))
);
const ShareHomePage = lazy(() => shareBundle().then((m) => ({ default: m.ShareHomePage })));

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
  // buat konten apa pun. State tersimpan di sessionStorage (via getActiveRt)
  // supaya refresh halaman atau navigasi antar tab share tidak logout.
  const [revealed, setRevealed] = useState(() => Boolean(getActiveRt()));
  const isLoginPath = pathname === paths.share.login;
  // /:slug/beranda is a direct, intentionally shareable link — the slug isn't
  // a secret (unlike the RT password), so it skips the gate entirely.
  const isSlugBerandaPath = /^\/[^/]+\/beranda$/.test(pathname) && pathname !== paths.share.root;

  // Sync revealed state if an active RT is saved/changed during this tab session
  useEffect(() => {
    const handleRtChange = () => {
      if (getActiveRt()) {
        setRevealed(true);
      }
    };
    window.addEventListener('rtonline:active-rt-changed', handleRtChange);
    window.addEventListener('storage', handleRtChange);
    return () => {
      window.removeEventListener('rtonline:active-rt-changed', handleRtChange);
      window.removeEventListener('storage', handleRtChange);
    };
  }, []);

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
          // Gate kelar buat login RT manapun — tanpa ini, RT ke-bounce balik
          // ke /login begitu buka /laporan-keuangan dkk (gate di baris 70 gak
          // tahu bedanya "belum pernah login" vs "sudah login RT lain"),
          // kelihatan kayak logout tiba-tiba padahal bukan.
          setRevealed(true);
          // Data laporan/tunggakan/warga sekarang beneran per RT (lewat
          // activeRt.sheetId, useActiveRt sudah nyimpen profile ini) — jadi
          // `next` (deep link ke laporan-keuangan dst dari share sebelumnya)
          // dihormati buat RT manapun, bukan cuma RT utama lagi. Tanpa `next`,
          // default ke /:slug/beranda RT itu sendiri supaya header-nya benar.
          const next = searchParams.get('next');
          if (next) {
            router.replace(next);
            return;
          }
          router.replace(
            profile.slug ? paths.share.bySlug.beranda(profile.slug) : paths.share.root
          );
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
