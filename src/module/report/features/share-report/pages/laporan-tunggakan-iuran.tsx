import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { useActiveRt } from '../hooks/use-active-rt';
import { useShareToken } from '../hooks/use-share-token';
import { LaporanTunggakanView } from '../views/laporan-tunggakan-view';
import { RtFeatureUnavailable } from '../components/rt-feature-unavailable';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate('share-report');
  const token = useShareToken();
  const activeRt = useActiveRt();

  if (activeRt && activeRt.id !== 1) {
    return (
      <>
        <title>{`${t('tunggakan.title')} - ${CONFIG.appName}`}</title>
        <RtFeatureUnavailable title={t('tunggakan.title')} />
      </>
    );
  }

  return (
    <>
      <title>{`${t('tunggakan.title')} - ${CONFIG.appName}`}</title>
      <LaporanTunggakanView token={token} />
    </>
  );
}
