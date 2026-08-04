import { useSearchParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { ShareWargaView } from '../views/share-warga-view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate('share-report');
  const searchParams = useSearchParams();

  return (
    <>
      <title>{`${t('warga.title')} - ${CONFIG.appName}`}</title>
      <ShareWargaView
        token={
          searchParams.get('token') ??
          (CONFIG.reportToken || (CONFIG.useLocalData ? 'local' : null))
        }
      />
    </>
  );
}
