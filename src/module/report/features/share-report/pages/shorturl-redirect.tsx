import { useParams } from 'react-router';
import { useState, useEffect } from 'react';

import { CONFIG } from 'src/shared/config';

import { ShareReportRouteSkeleton } from '../components/share-report-skeleton';

// Resolve short URL dari link WA (domain FE: /s/<code> atau /s/<slug>/<code>).
// Kode laporan tersimpan di Redis, sedangkan pasangan slug dapat menunjuk ke
// peraturan; keduanya di-resolve BE lewat ?json=1 sebelum redirect.
export default function ShortUrlRedirectPage() {
  const { slug, code } = useParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (code) {
      (async () => {
        try {
          if (!CONFIG.reportServerUrl) {
            setError('Laporan tidak tersedia.');
            return;
          }
          const shortPath = slug
            ? `/s/${encodeURIComponent(slug)}/${encodeURIComponent(code)}`
            : `/s/${encodeURIComponent(code)}`;
          const res = await fetch(`${CONFIG.reportServerUrl}${shortPath}?json=1`, {
            credentials: 'omit',
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          const url = data && typeof data.url === 'string' ? data.url : null;
          if (!url) throw new Error('URL kosong');
          if (!cancelled) window.location.replace(url);
        } catch {
          if (!cancelled) setError('Tautan tidak ditemukan atau tidak valid.');
        }
      })();
    } else {
      setError('Kode tidak valid.');
    }

    return () => {
      cancelled = true;
    };
  }, [code, slug]);

  if (error) {
    return (
      <div style={{ padding: '48px 24px', textAlign: 'center', fontFamily: 'sans-serif' }}>
        <p>{error}</p>
      </div>
    );
  }

  return <ShareReportRouteSkeleton variant="financial" />;
}
