import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { ShareHomeView } from '../views/share-home-view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate('share-report');

  return (
    <>
      <title>{`${t('home.title')} - ${CONFIG.appName}`}</title>
      <ShareHomeView />
    </>
  );
}
