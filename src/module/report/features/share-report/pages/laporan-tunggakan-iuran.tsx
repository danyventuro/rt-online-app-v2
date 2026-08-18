import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { useShareToken } from '../hooks/use-share-token';
import { LaporanTunggakanView } from '../views/laporan-tunggakan-view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate('share-report');
  const token = useShareToken();

  return (
    <>
      <title>{`${t('tunggakan.title')} - ${CONFIG.appName}`}</title>
      <LaporanTunggakanView token={token} />
    </>
  );
}
