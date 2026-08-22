import { useEffect } from 'react';

import { useParams } from 'src/routes/hooks';

import { setActiveRt } from './use-active-rt';
import { useShareToken } from './use-share-token';
import { useShareRtProfile } from './use-share-rt-profile';

// ----------------------------------------------------------------------
// Resolusi token untuk SEMUA halaman share, slug-aware:
// - URL membawa :slug → profil di-resolve fresh dari slug itu (bukan percaya
//   activeRt basi dari sesi lama), token = sheetId RT tersebut, dan sesi
//   disinkronkan ke RT itu. Ini yang membuat URL seperti
//   /perum-bumi-palapa/laporan-keuangan selalu menampilkan RT yang benar dan
//   header ikut berubah saat login RT lain.
// - Tanpa :slug → jalur lama (useShareToken: ?token= eksplisit → sesi).
//
// `resolving` true berarti slug sedang di-fetch; halaman boleh menampilkan
// skeleton alih-alih pesan "link tidak valid" yang menyesatkan.
export function useShareSessionToken(): { token: string | null; resolving: boolean } {
  const { slug } = useParams();
  const { data, loading } = useShareRtProfile(slug ?? null);
  const sessionToken = useShareToken();

  // Landing langsung ke halaman slug (bookmark/link WA): catat RT-nya sebagai
  // RT aktif sesi — sama seperti yang beranda lakukan — supaya identitas,
  // unlock gate, dan link nav konsisten.
  useEffect(() => {
    if (data) setActiveRt(data);
  }, [data]);

  if (!slug) return { token: sessionToken, resolving: false };
  return { token: data?.sheetId ?? null, resolving: loading };
}
