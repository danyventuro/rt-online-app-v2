import dayjs from 'dayjs';

import { useSearchParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { isLocalReport } from '../api';
import { LOCAL_KEUANGAN_MONTHS } from '../data/local';
import { LaporanKeuanganView } from '../views/laporan-keuangan-view';
import { useShareSessionToken } from '../hooks/use-share-session-token';
import { ShareReportRouteSkeleton } from '../components/share-report-skeleton';

// ----------------------------------------------------------------------

const MONTH_RE = /^\d{4}-\d{2}$/;

export default function Page() {
  const { t } = useTranslate('share-report');
  const searchParams = useSearchParams();

  // Sudah RT-aware: kalau ada activeRt (login password/slug), token ikut
  // sheetId RT itu — null kalau RT itu belum disambungin sheet, dan view di
  // bawah sudah menampilkan pesan "link tidak valid" buat token null (lihat
  // use-share-token.ts). URL :slug/... me-resolve profil fresh dari slug,
  // jadi header & data selalu mengikuti RT di URL.
  const { token, sheetId, resolving } = useShareSessionToken();
  const rawMonth = searchParams.get('start_month');
  const startMonth = rawMonth && MONTH_RE.test(rawMonth) ? rawMonth : dayjs().format('YYYY-MM');

  // Local demo data bounds the pager to its generated months; against a real BE
  // it's open-ended (start_month is now honored — see INTEGRASI-FE-BE.md §2.1).
  const local = isLocalReport(token);
  const earliestMonth = local ? LOCAL_KEUANGAN_MONTHS[0] : undefined;
  const availableMonths = local ? LOCAL_KEUANGAN_MONTHS : undefined;

  // Slug sedang di-fetch — tampilkan skeleton, bukan sekilas "link tidak valid".
  if (resolving) return <ShareReportRouteSkeleton variant="financial" />;

  return (
    <>
      <title>{`${t('keuangan.title')} - ${CONFIG.appName}`}</title>
      <LaporanKeuanganView
        token={token}
        sheetId={sheetId}
        startMonth={startMonth}
        earliestMonth={earliestMonth}
        availableMonths={availableMonths}
      />
    </>
  );
}
