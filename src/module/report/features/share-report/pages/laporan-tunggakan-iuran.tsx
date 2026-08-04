import { useSearchParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { LaporanTunggakanView } from '../views/laporan-tunggakan-view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate('share-report');
  const searchParams = useSearchParams();

  return (
    <>
      <title>{`${t('tunggakan.title')} - ${CONFIG.appName}`}</title>
      <LaporanTunggakanView
        token={
          searchParams.get('token') ??
          (CONFIG.reportToken || (CONFIG.useLocalData ? 'local' : null))
        }
      />
    </>
  );
}
