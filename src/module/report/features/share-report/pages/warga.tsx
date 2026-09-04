import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { ShareWargaView } from '../views/share-warga-view';
import { useShareSessionToken } from '../hooks/use-share-session-token';
import { ShareReportRouteSkeleton } from '../components/share-report-skeleton';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate('share-report');

  // Slug-aware: URL :slug/... me-resolve profil fresh dari slug, jadi data &
  // header selalu mengikuti RT di URL (lihat use-share-session-token.ts).
  const { token, sheetId, resolving } = useShareSessionToken();

  if (resolving) return <ShareReportRouteSkeleton variant="home" />;

  return (
    <>
      <title>{`${t('warga.title')} - ${CONFIG.appName}`}</title>
      <ShareWargaView token={token} sheetId={sheetId} />
    </>
  );
}
