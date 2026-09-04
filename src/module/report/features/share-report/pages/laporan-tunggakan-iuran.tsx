import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { LaporanTunggakanView } from '../views/laporan-tunggakan-view';
import { useShareSessionToken } from '../hooks/use-share-session-token';
import { ShareReportRouteSkeleton } from '../components/share-report-skeleton';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate('share-report');

  // Slug-aware: URL :slug/... me-resolve profil fresh dari slug, jadi data &
  // header selalu mengikuti RT di URL (lihat use-share-session-token.ts).
  const { token, sheetId, resolving } = useShareSessionToken();

  if (resolving) return <ShareReportRouteSkeleton variant="dues" />;

  return (
    <>
      <title>{`${t('tunggakan.title')} - ${CONFIG.appName}`}</title>
      <LaporanTunggakanView token={token} sheetId={sheetId} />
    </>
  );
}
