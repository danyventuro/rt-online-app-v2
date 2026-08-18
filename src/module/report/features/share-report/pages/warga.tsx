import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { useShareToken } from '../hooks/use-share-token';
import { ShareWargaView } from '../views/share-warga-view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate('share-report');
  const token = useShareToken();

  return (
    <>
      <title>{`${t('warga.title')} - ${CONFIG.appName}`}</title>
      <ShareWargaView token={token} />
    </>
  );
}
