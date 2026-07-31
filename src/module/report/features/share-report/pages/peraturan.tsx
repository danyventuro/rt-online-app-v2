import { useParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { findPeraturan } from '../data/beranda';
import { PeraturanDetailView } from '../views/peraturan-detail-view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate('share-report');
  const { id } = useParams();
  const peraturan = findPeraturan(id);

  return (
    <>
      <title>{`${peraturan?.title ?? t('peraturan.title')} - ${CONFIG.appName}`}</title>
      <PeraturanDetailView peraturan={peraturan} />
    </>
  );
}
