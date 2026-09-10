import dayjs from 'dayjs';
import { useState, useEffect } from 'react';
import { useLocation } from 'react-router';

import { useSearchParams } from 'src/routes/hooks';
import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { LaporanKeuanganView } from '../views/laporan-keuangan-view';
import { ShareReportRouteSkeleton } from '../components/share-report-skeleton';

const MONTH_RE = /^\d{4}-\d{2}$/;

export default function WhatsAppLaporanKeuanganPage() {
  const { t } = useTranslate('share-report');
  const searchParams = useSearchParams();
  const { hash, search } = useLocation();

  const [token, setToken] = useState<string | null>(null);
  const [resolving, setResolving] = useState(true);

  useEffect(() => {
    // Attempt to extract from hash #access_token=... first
    const hashParams = new URLSearchParams(hash.replace(/^#/, ''));
    let accessToken = hashParams.get('access_token');
    
    // Fallback to query param if needed (though requirement specified hash)
    if (!accessToken) {
      accessToken = searchParams.get('access_token');
    }

    if (accessToken) {
      setToken(accessToken);
    }
    setResolving(false);
  }, [hash, search, searchParams]);

  const rawMonth = searchParams.get('start_month');
  const startMonth = rawMonth && MONTH_RE.test(rawMonth) ? rawMonth : dayjs().format('YYYY-MM');

  if (resolving) return <ShareReportRouteSkeleton variant="financial" />;

  return (
    <>
      <title>{`${t('keuangan.title')} - ${CONFIG.appName}`}</title>
      <LaporanKeuanganView
        token={token}
        startMonth={startMonth}
        isStandalone={true}
      />
    </>
  );
}
