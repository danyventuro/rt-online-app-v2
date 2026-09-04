import { useParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { useSharePeraturan } from '../hooks/use-share-peraturan';
import { PeraturanDetailView } from '../views/peraturan-detail-view';
import { useShareSessionToken } from '../hooks/use-share-session-token';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate('share-report');
  const { id } = useParams();
  // BE belum punya endpoint per-id: daftarnya pendek, jadi peraturan yang
  // dibuka dicari dari daftar yang sama dengan kartu di beranda.
  //
  // Slug-aware lewat useShareSessionToken(), sama seperti halaman share lain
  // (warga, laporan-keuangan, laporan-tunggakan-iuran). useShareToken() TIDAK
  // cukup: ia tidak melihat :slug sama sekali, padahal rute ':slug/peraturan/:id'
  // bisa dibuka langsung dari link WA/bookmark/tab baru tanpa lewat beranda —
  // pada kasus itu tokennya jatuh ke sesi RT lain atau CONFIG.reportToken (RT
  // utama), dan warga membaca daftar peraturan RT yang salah.
  const { token, slug, resolving } = useShareSessionToken();
  const { data, loading, error, refresh } = useSharePeraturan(token, slug);
  const peraturan = data.find((item) => item.id === id) ?? null;

  return (
    <>
      <title>{`${peraturan?.title ?? t('peraturan.title')} - ${CONFIG.appName}`}</title>
      <PeraturanDetailView
        peraturan={peraturan}
        // `resolving` ikut dihitung loading: selama slug belum di-resolve,
        // daftar peraturannya belum diambil, jadi "tidak ditemukan" masih palsu.
        loading={loading || resolving}
        error={error}
        onRetry={refresh}
      />
    </>
  );
}
