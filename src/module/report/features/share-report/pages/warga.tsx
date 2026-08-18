import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { useActiveRt } from '../hooks/use-active-rt';
import { useShareToken } from '../hooks/use-share-token';
import { ShareWargaView } from '../views/share-warga-view';
import { RtFeatureUnavailable } from '../components/rt-feature-unavailable';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate('share-report');
  const token = useShareToken();
  const activeRt = useActiveRt();

  if (activeRt && activeRt.id !== 1) {
    return (
      <>
        <title>{`${t('warga.title')} - ${CONFIG.appName}`}</title>
        <RtFeatureUnavailable title={t('warga.title')} />
      </>
    );
  }

  return (
    <>
      <title>{`${t('warga.title')} - ${CONFIG.appName}`}</title>
      <ShareWargaView token={token} />
    </>
  );
}
