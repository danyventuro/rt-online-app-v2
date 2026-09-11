import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';

import { CONFIG } from 'src/shared/config';
import { ShareReportRouteSkeleton } from '../components/share-report-skeleton';

// Resolve short URL dari link WA (domain FE: /s/<code>). Link panjang (dengan
// #access_token=JWT) disimpan di Redis BE — FE minta ke BE lewat ?json=1,
// lalu redirect ke halaman laporan tanpa user pernah lihat host API.
export default function ShortUrlRedirectPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) {
      setError('Kode tidak valid.');
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        if (!CONFIG.reportServerUrl) {
          setError('Laporan tidak tersedia.');
          return;
        }
        const res = await fetch(
          `${CONFIG.reportServerUrl}/s/${encodeURIComponent(code)}?json=1`,
          { credentials: 'omit' }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const url = data && typeof data.url === 'string' ? data.url : null;
        if (!url) throw new Error('URL kosong');
        if (!cancelled) window.location.replace(url);
      } catch (err) {
        if (!cancelled) setError(`Tautan laporan keuangan sudah kadaluarsa (berlaku 1 jam) atau tidak ditemukan.`);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [code, navigate]);

  if (error) {
    return (
      <div style={{ padding: '48px 24px', textAlign: 'center', fontFamily: 'sans-serif' }}>
        <p>{error}</p>
      </div>
    );
  }

  return <ShareReportRouteSkeleton variant="financial" />;
}