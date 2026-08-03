import dayjs from 'dayjs';
import { useSearchParams } from 'react-router';

import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { LOCAL_KEUANGAN_MONTHS } from '../data/local';
import { LaporanKeuanganView } from '../views/laporan-keuangan-view';

// ----------------------------------------------------------------------

const MONTH_RE = /^\d{4}-\d{2}$/;

// Under local demo data the pager is bounded to the generated months; with a
// real BE it stays open-ended (undefined).
const earliestMonth = CONFIG.useLocalData ? LOCAL_KEUANGAN_MONTHS[0] : undefined;
const availableMonths = CONFIG.useLocalData ? LOCAL_KEUANGAN_MONTHS : undefined;

export default function Page() {
  const { t } = useTranslate('share-report');
  const [searchParams] = useSearchParams();

  const token = searchParams.get('token') ?? (CONFIG.useLocalData ? 'local' : null);
  const rawMonth = searchParams.get('start_month');
  const startMonth = rawMonth && MONTH_RE.test(rawMonth) ? rawMonth : dayjs().format('YYYY-MM');

  return (
    <>
      <title>{`${t('keuangan.title')} - ${CONFIG.appName}`}</title>
      <LaporanKeuanganView
        token={token}
        startMonth={startMonth}
        earliestMonth={earliestMonth}
        availableMonths={availableMonths}
      />
    </>
  );
}
