import { useParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { BuktiView } from '../views/bukti-view';
import { useShareBukti } from '../hooks/use-share-bukti';
import { useShareSessionToken } from '../hooks/use-share-session-token';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate('share-report');
  const params = useParams() as { slug?: string; '*'?: string };

  // Kode ref MENGANDUNG garis miring ("PI/rt-02-rw-01/004/09/2026"), jadi ia
  // menempati beberapa segmen URL dan rutenya splat (':slug/bukti/*'). Nilainya
  // dibaca dari params['*'] — param bernama (':kodeRef') cuma pernah cocok
  // dengan satu segmen dan tidak akan pernah kena rute ini.
  //
  // React Router sudah men-decode splat-nya; JANGAN encode ulang. Kode ref
  // dikirim ke BE apa adanya (lihat getBukti()) supaya cocok dengan string yang
  // sama persis dengan hyperlink yang ditulis BE ke Google Sheet.
  const kodeRef = params['*'] ?? '';

  // :slug ikut dikirim ke BE. Sejak kode ref dipendekkan ("PI/004/09/2026"),
  // kode itu cuma unik per RT — slug di URL inilah yang memberitahu BE bukti
  // milik RT mana yang diminta.
  const { data, loading, error, notFound, refresh } = useShareBukti(kodeRef, params.slug);

  // Dipanggil demi efek sampingnya: me-resolve profil RT dari :slug dan
  // menyimpannya sebagai RT aktif sesi (setActiveRt). Tanpa ini, warga yang
  // mendarat langsung di link bukti dari WhatsApp belum punya RT aktif, dan
  // seluruh bottom nav menunjuk ke path tanpa slug — yang berujung ke gate
  // password, bukan ke RT yang buktinya barusan ia buka.
  useShareSessionToken();

  return (
    <>
      <title>{`${t('bukti.title')} - ${CONFIG.appName}`}</title>
      <BuktiView
        kodeRef={kodeRef}
        data={data}
        loading={loading}
        error={error}
        notFound={notFound}
        onRetry={refresh}
        slug={params.slug}
      />
    </>
  );
}
