import { useEffect } from 'react';

import { paths } from 'src/routes/paths';
import { useParams, useRouter, useSearchParams } from 'src/routes/hooks';

import { CONFIG } from 'src/shared/config';
import { useTranslate } from 'src/locales';

import { shareQueryString } from '../utils/share-query';
import { useActiveShareSlug } from '../hooks/use-active-rt';
import { useSharePeraturan } from '../hooks/use-share-peraturan';
import { ShareReportMessage } from '../components/share-report-shell';
import { useShareSessionToken } from '../hooks/use-share-session-token';
import { PeraturanPageSkeleton } from '../components/share-report-skeleton';
import { PeraturanViewer, PeraturanPageShell } from '../components/peraturan-viewer';

// ----------------------------------------------------------------------
// Halaman baca satu peraturan — READER PDF layar penuh, lihat PeraturanViewer.
// BE belum punya endpoint per-id: daftarnya pendek, jadi peraturan yang dibuka
// dicari dari daftar yang sama dengan kartu di beranda.
//
// Slug-aware lewat useShareSessionToken(), sama seperti halaman share lain.
// useShareToken() TIDAK cukup: ia tidak melihat :slug sama sekali, padahal
// rute ':slug/peraturan/:id' bisa dibuka langsung dari link WA/bookmark/tab
// baru tanpa lewat beranda — pada kasus itu tokennya jatuh ke sesi RT lain.

export default function Page() {
  const { t } = useTranslate('share-report');
  const { peraturanRef } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { token, slug, resolving } = useShareSessionToken();
  const { data, loading, error, refresh } = useSharePeraturan(token, slug);
  const peraturanDariSlug = data.find((item) => item.slug === peraturanRef) ?? null;
  const peraturanDariId = data.find((item) => item.id === peraturanRef) ?? null;
  const peraturan = peraturanDariSlug ?? peraturanDariId;

  const query = shareQueryString(searchParams);
  const activeSlug = useActiveShareSlug();
  const berandaHref = `${activeSlug ? paths.share.bySlug.beranda(activeSlug) : paths.share.root}${query ? `?${query}` : ''}`;

  // Bookmark URL lama memakai ID. Setelah dokumen ditemukan, ganti riwayat
  // browser ke URL slug agar salinan tautan berikutnya selalu kanonis.
  useEffect(() => {
    if (!peraturan || peraturanDariSlug || !peraturanRef) return;
    const href = activeSlug
      ? paths.share.bySlug.peraturanDetail(activeSlug, peraturan.slug)
      : paths.share.peraturanDetail(peraturan.slug);
    router.replace(`${href}${query ? `?${query}` : ''}`);
  }, [activeSlug, peraturan, peraturanDariSlug, peraturanRef, query, router]);

  return (
    <>
      <title>{`${peraturan?.title ?? t('peraturan.title')} - ${CONFIG.appName}`}</title>

      {loading || resolving ? (
        <PeraturanPageSkeleton />
      ) : error ? (
        <PeraturanPageShell backHref={berandaHref}>
          <ShareReportMessage
            icon="danger"
            color="error"
            title={t('shell.loadFailed')}
            detail={error}
            onRetry={refresh}
          />
        </PeraturanPageShell>
      ) : !peraturan ? (
        <PeraturanPageShell backHref={berandaHref}>
          <ShareReportMessage
            icon="danger"
            color="error"
            title={t('peraturan.notFound')}
            detail={t('peraturan.notFoundDetail')}
          />
        </PeraturanPageShell>
      ) : (
        <PeraturanViewer peraturan={peraturan} backHref={berandaHref} />
      )}
    </>
  );
}
