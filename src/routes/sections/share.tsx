import type { RouteObject } from 'react-router';

import i18next from 'i18next';
import { Outlet, Navigate } from 'react-router';
import { lazy, Suspense, useState, useEffect } from 'react';

import { paths } from 'src/routes/paths';

import { CONFIG } from 'src/shared/config';
import { isShareUnlocked } from 'src/module/report/features/share-report/hooks/use-active-rt';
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

// All of them point at the SAME dynamic import specifier on purpose — see
// pages/lazy-bundle.tsx. That collapses them into one chunk, fetched once,
// so switching between beranda/keuangan/iuran/warga/peraturan/bukti after the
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
const ShareBuktiPage = lazy(() => shareBundle().then((m) => ({ default: m.ShareBuktiPage })));

// Segmen satu-kata yang merupakan rute statis, bukan slug RT. React Router
// sudah memberi ranking rute statis di atas ':slug' sehingga '/warga' dkk tetap
// menang saat matching; daftar ini dipakai gate di bawah, yang cuma punya
// pathname mentah dan kalau tidak dicek akan mengira '/warga' itu home ber-slug
// lalu melepas gate-nya.
const STATIC_ROOT_SEGMENTS = new Set([
  'login',
  'beranda',
  'home',
  'warga',
  'peraturan',
  'laporan-keuangan',
  'laporan-tunggakan-iuran',
  'auth',
  'faqs',
]);

// ----------------------------------------------------------------------

function SuspenseOutlet() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const skeletonVariant: ShareReportSkeletonVariant = pathname.endsWith('/laporan-keuangan')
    ? 'financial'
    : pathname.endsWith('/laporan-tunggakan-iuran')
      ? 'dues'
      : /\/peraturan\//.test(pathname)
        ? 'peraturan'
        : /\/bukti\//.test(pathname)
          ? 'bukti'
          : 'home';

  // Gate punya URL sendiri (/login) supaya alamat yang dibuka warga selalu
  // menunjukkan halaman yang benar-benar dibuka, bukan /beranda dipakai-ulang
  // buat konten apa pun. Flag buka-gate tersimpan di sessionStorage
  // (isShareUnlocked, terikat ke id RT yang login) supaya refresh tidak
  // mengunci ulang sesi yang sudah login password. Nilainya DINAMIS tiap
  // render: begitu activeRt pindah RT lain lewat link slug publik, unlock
  // batal dan halaman ber-gate mengunci lagi. `entered` cuma fallback in-memory
  // untuk private browsing yang menolak sessionStorage.
  // Slug RT yang barusan login di halaman ini — fallback in-memory untuk
  // private browsing yang menolak sessionStorage. `undefined` = belum pernah
  // login. Menyimpan SLUG, bukan boolean: boolean tetap true saat warga
  // pindah ke slug RT lain lewat navigasi SPA, jadi gate-nya ikut terbuka.
  const [sessionSlug, setSessionSlug] = useState<string | null | undefined>(undefined);
  // Slug RT yang SEDANG dibuka, dibaca langsung dari pathname: SuspenseOutlet
  // ini route induk tanpa path sendiri, jadi useParams() belum punya :slug.
  // Segmen pertama yang kebetulan rute statis ('/warga', '/laporan-keuangan')
  // bukan slug — di situ RT-nya memang ditentukan sesi, bukan URL.
  const firstSegment = /^\/([^/]+)/.exec(pathname)?.[1];
  const urlSlug =
    firstSegment && !STATIC_ROOT_SEGMENTS.has(firstSegment) ? firstSegment : null;
  const enteredHere = sessionSlug !== undefined && (!urlSlug || sessionSlug === urlSlug);
  const revealed = enteredHere || isShareUnlocked(urlSlug);
  const isLoginPath = pathname === paths.share.login;
  // /:slug (dan bentuk lamanya /:slug/beranda) is a direct, intentionally
  // shareable link — the slug isn't a secret (unlike the RT password), so it
  // skips the gate entirely. Segmen pertamanya wajib dicek terhadap rute statis:
  // '/warga' berbentuk sama persis dengan '/:slug' tapi ia halaman ber-gate.
  // '/' sendiri tidak cocok (tidak punya segmen), jadi root tetap ber-gate
  // seperti '/beranda' dulu.
  const slugHomeMatch = /^\/([^/]+)(?:\/beranda)?$/.exec(pathname);
  const isSlugBerandaPath = !!slugHomeMatch && !STATIC_ROOT_SEGMENTS.has(slugHomeMatch[1]);
  // /:slug/bukti/<kode ref> ikut melewati gate. Link ini ditulis BE ke Google
  // Sheet sebagai hyperlink bukti pembayaran dan diteruskan pengurus ke warga
  // lewat WhatsApp — penerimanya hampir tidak pernah tahu password RT. Yang
  // menjaga halaman ini bukan gate melainkan kode ref-nya sendiri: ia hanya
  // membuka SATU transaksi milik warga yang sudah menerima linknya, bukan
  // laporan se-RT seperti halaman ber-gate lain.
  const isBuktiPath = /^\/[^/]+\/bukti\/.+/.test(pathname);

  // Share reports are consumed by warga and have no language switcher, so they
  // always render in Bahasa Indonesia. (The i18n detector caches the app
  // fallback to localStorage on init, so a "not set yet" check is impossible.)
  useEffect(() => {
    if (i18next.resolvedLanguage !== 'id') {
      i18next.changeLanguage('id');
    }
  }, []);

  if (!isLoginPath && !isSlugBerandaPath && !isBuktiPath && !revealed && !CONFIG.auth.skip) {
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
          // Gate kelar buat RT yang barusan login. markShareUnlocked sudah
          // dipanggil gate; state ini fallback bila storage nonaktif.
          setSessionSlug(profile.slug);
          const home = profile.slug ? paths.share.bySlug.beranda(profile.slug) : paths.share.root;
          // `next` (deep link dari halaman ber-gate yang tadi dibuka) cuma
          // dihormati kalau slug-nya memang RT yang barusan login. Tanpa cek
          // ini, login password RT A dari halaman /rt-b/laporan-keuangan
          // langsung melempar balik ke halaman RT B — persis lubang yang
          // ditutup gate ber-slug di atas, cuma lewat pintu lain.
          //
          // `token` DIJATUHKAN dari `next`: RT ditentukan sesi yang baru login.
          // Kalau token lama dari link share ikut terbawa, useShareToken
          // memprioritaskannya dan header/data selamanya milik RT lama —
          // persis bug "login password lain, header tidak berubah". Param lain
          // (start_month dkk) tetap dipertahankan.
          const next = searchParams.get('next');
          if (next) {
            const [nextPath, nextQuery] = next.split('?');
            const nextSegment = /^\/([^/]+)/.exec(nextPath)?.[1];
            const nextSlug =
              nextSegment && !STATIC_ROOT_SEGMENTS.has(nextSegment) ? nextSegment : null;
            if (nextSlug && nextSlug !== profile.slug) {
              router.replace(home);
              return;
            }
            const nextParams = new URLSearchParams(nextQuery);
            nextParams.delete('token');
            const cleanQuery = nextParams.toString();
            router.replace(cleanQuery ? `${nextPath}?${cleanQuery}` : nextPath);
            return;
          }
          router.replace(home);
        }}
      />
    );
  }

  // Key ikutkan query string: setelah gate menjatuhkan `token=` dari URL,
  // halaman yang sama-path harus di-remount supaya hook fetch membaca ulang
  // token dari sesi (activeRt.sheetId), bukan mempertahankan data RT lama.
  const routeKey = `${pathname}${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;

  return (
    <Suspense key={routeKey} fallback={<ShareReportRouteSkeleton variant={skeletonVariant} />}>
      <Outlet />
    </Suspense>
  );
}

export const shareRoutes: RouteObject[] = [
  {
    element: <SuspenseOutlet />,
    children: [
      { path: 'login', element: null },
      // Home menempati segmen identitas itu sendiri: '/' dan '/:slug'.
      { index: true, element: <ShareHomePage /> },
      { path: ':slug', element: <ShareHomePage /> },
      // Bentuk lama dipertahankan selamanya: link '/:slug/beranda' sudah
      // terlanjur disebar ke warga lewat WhatsApp dan tidak boleh mati.
      { path: 'beranda', element: <ShareHomePage /> },
      { path: ':slug/beranda', element: <ShareHomePage /> },
      // Semua halaman punya varian :slug — identitas RT ada di URL, dan
      // datanya me-resolve fresh dari slug tersebut (useShareSessionToken).
      { path: 'laporan-keuangan', element: <ShareLaporanKeuanganPage /> },
      { path: ':slug/laporan-keuangan', element: <ShareLaporanKeuanganPage /> },
      { path: 'laporan-tunggakan-iuran', element: <ShareLaporanTunggakanPage /> },
      { path: ':slug/laporan-tunggakan-iuran', element: <ShareLaporanTunggakanPage /> },
      { path: 'warga', element: <ShareWargaPage /> },
      { path: ':slug/warga', element: <ShareWargaPage /> },
      { path: 'peraturan/:id', element: <SharePeraturanPage /> },
      { path: ':slug/peraturan/:id', element: <SharePeraturanPage /> },
      // Bukti pembayaran iuran. Kode ref-nya ("PI/rt-02-rw-01/004/09/2026")
      // memang mengandung garis miring, jadi ia menempati beberapa segmen dan
      // HARUS splat — ':slug/bukti/:kodeRef' cuma pernah cocok dengan satu
      // segmen dan tidak akan pernah kena. Kode ref dibaca dari params['*'].
      //
      // Ditaruh paling akhir supaya urutannya jelas dibaca manusia. React
      // Router v6+ memberi ranking rute statis di atas splat, jadi
      // ':slug/warga' dkk di atas tetap menang walau posisi ini digeser.
      { path: ':slug/bukti/*', element: <ShareBuktiPage /> },
    ],
  },
];
