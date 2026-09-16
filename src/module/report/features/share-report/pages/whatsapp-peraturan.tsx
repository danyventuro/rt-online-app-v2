import { useParams, useSearchParams } from 'src/routes/hooks';

import { CONFIG } from 'src/shared/config';
import { useTranslate } from 'src/locales';

import { useSharePeraturan } from '../hooks/use-share-peraturan';
import { ShareReportMessage } from '../components/share-report-shell';
import { PeraturanPageSkeleton } from '../components/share-report-skeleton';
import { PeraturanViewer, PeraturanPageShell } from '../components/peraturan-viewer';

// Halaman khusus tautan WhatsApp: peraturan bersifat publik, jadi cukup scope
// slug untuk mengambil dokumen RT yang benar tanpa melewati gate PIN warga.
export default function WhatsAppPeraturanPage() {
  const { t } = useTranslate('share-report');
  const { id: peraturanRef } = useParams();
  const searchParams = useSearchParams();
  const slug = searchParams.get('slug');
  const { data, loading, error, refresh } = useSharePeraturan(slug ? 'whatsapp' : null, slug);
  const peraturan = data.find((item) => item.slug === peraturanRef || item.id === peraturanRef) ?? null;

  return (
    <>
      <title>{`${peraturan?.title ?? t('peraturan.title')} - ${CONFIG.appName}`}</title>

      {!slug ? (
        <PeraturanPageShell backHref="/">
          <ShareReportMessage icon="danger" color="error" title={t('peraturan.notFound')} detail={t('peraturan.notFoundDetail')} />
        </PeraturanPageShell>
      ) : loading ? (
        <PeraturanPageSkeleton />
      ) : error ? (
        <PeraturanPageShell backHref="/">
          <ShareReportMessage icon="danger" color="error" title={t('shell.loadFailed')} detail={error} onRetry={refresh} />
        </PeraturanPageShell>
      ) : !peraturan ? (
        <PeraturanPageShell backHref="/">
          <ShareReportMessage icon="danger" color="error" title={t('peraturan.notFound')} detail={t('peraturan.notFoundDetail')} />
        </PeraturanPageShell>
      ) : (
        <PeraturanViewer peraturan={peraturan} backHref="/" />
      )}
    </>
  );
}
