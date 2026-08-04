import dayjs from 'dayjs';
import { useSearchParams } from 'react-router';

import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { isLocalReport } from '../api';
import { LOCAL_KEUANGAN_MONTHS } from '../data/local';
import { LaporanKeuanganView } from '../views/laporan-keuangan-view';

// ----------------------------------------------------------------------

const MONTH_RE = /^\d{4}-\d{2}$/;

export default function Page() {
  const { t } = useTranslate('share-report');
  const [searchParams] = useSearchParams();

  const token =
    searchParams.get('token') ?? (CONFIG.reportToken || (CONFIG.useLocalData ? 'local' : null));
  const rawMonth = searchParams.get('start_month');
  const startMonth = rawMonth && MONTH_RE.test(rawMonth) ? rawMonth : dayjs().format('YYYY-MM');

  // Under local demo data the pager is bounded to the generated months; against
  // a real BE the sheet fixes a single period, so paging is disabled.
  const local = isLocalReport(token);
  const earliestMonth = local ? LOCAL_KEUANGAN_MONTHS[0] : undefined;
  const availableMonths = local ? LOCAL_KEUANGAN_MONTHS : undefined;

  return (
    <>
      <title>{`${t('keuangan.title')} - ${CONFIG.appName}`}</title>
      <LaporanKeuanganView
        token={token}
        paged={local}
        startMonth={startMonth}
        earliestMonth={earliestMonth}
        availableMonths={availableMonths}
      />
    </>
  );
}
