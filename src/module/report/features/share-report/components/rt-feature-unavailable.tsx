import { useTranslate } from 'src/locales';

import { ShareReportShell, ShareReportMessage } from './share-report-shell';

// ----------------------------------------------------------------------
// Ditampilkan gantiin laporan-keuangan/laporan-tunggakan-iuran/warga kalau RT
// aktif sesi ini bukan id=1 — datanya masih 1 dataset bersama (belum displit
// per RT, lihat RTOnline-Express/db/schema.sql), jadi jangan pernah nampilin
// punya RT id=1 di bawah sesi RT lain. Dipakai dari page wrapper, bukan view,
// supaya view yang berat (fetch, chart, dst) tidak ikut ke-mount sama sekali.

export function RtFeatureUnavailable({ title }: { title: string }) {
  const { t } = useTranslate('share-report');

  return (
    <ShareReportShell title={title}>
      <ShareReportMessage
        icon="info-circle"
        color="info"
        title={t('beranda.financialsUnavailable.title')}
        detail={t('beranda.financialsUnavailable.detail')}
      />
    </ShareReportShell>
  );
}
