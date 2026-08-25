import { useParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { useSharePeraturan } from '../hooks/use-share-peraturan';
import { PeraturanDetailView } from '../views/peraturan-detail-view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate('share-report');
  const { id } = useParams();
  // BE belum punya endpoint per-id: daftarnya pendek, jadi peraturan yang
  // dibuka dicari dari daftar yang sama dengan kartu di beranda.
  const { data, loading, error, refresh } = useSharePeraturan();
  const peraturan = data.find((item) => item.id === id) ?? null;

  return (
    <>
      <title>{`${peraturan?.title ?? t('peraturan.title')} - ${CONFIG.appName}`}</title>
      <PeraturanDetailView
        peraturan={peraturan}
        loading={loading}
        error={error}
        onRetry={refresh}
      />
    </>
  );
}
