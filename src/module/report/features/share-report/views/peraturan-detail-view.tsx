import type { Peraturan } from '../types';

import dayjs from 'dayjs';
import { m } from 'framer-motion';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';
import { useSearchParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';

import { berandaSummary } from '../data/beranda';
import { shareQueryString } from '../utils/share-query';
import { useActiveShareSlug } from '../hooks/use-active-rt';
import { usePeraturanFile } from '../hooks/use-peraturan-file';
import { ShareReportIcon } from '../components/share-report-icon';
import { SharePhotoHeader } from '../components/share-photo-header';
import { PeraturanRouteSkeleton } from '../components/share-report-skeleton';
import { shareReportMotionItemVariants } from '../components/share-report-motion';
import {
  SHARE_CARD_PAD,
  ShareReportShell,
  ShareReportMessage,
} from '../components/share-report-shell';

// ----------------------------------------------------------------------
// Halaman baca satu peraturan, dibuka dari kartu di beranda. Isinya PDF milik
// RT yang di-serve BE — ditampilkan lewat viewer bawaan browser (<iframe>),
// tanpa library PDF apa pun. FE tidak pernah merender HTML dari BE.

type Props = {
  peraturan: Peraturan | null;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
};

export function PeraturanDetailView({ peraturan, loading = false, error, onRetry }: Props) {
  const { t } = useTranslate('share-report');
  const searchParams = useSearchParams();
  // Param yang cuma berlaku di halaman asal (`block`) dibuang agar link kembali
  // ke beranda tidak membawa ?block= yang sudah tidak relevan.
  const query = shareQueryString(searchParams);
  // Kembali ke beranda RT yang sama (slug aktif), bukan selalu beranda polos.
  const activeSlug = useActiveShareSlug();
  const berandaHref = `${activeSlug ? paths.share.bySlug.beranda(activeSlug) : paths.share.root}${query ? `?${query}` : ''}`;
  // Dipanggil sebelum early return di bawah — urutan hook tidak boleh berubah
  // antar render (peraturan null saat masih loading).
  const embedUrl = usePeraturanFile(peraturan?.fileUrl ?? null);

  const backButton = (
    <IconButton
      component={RouterLink}
      href={berandaHref}
      size="small"
      color="inherit"
      aria-label={t('peraturan.back')}
      sx={{
        width: 36,
        height: 36,
        borderRadius: 99,
        bgcolor: 'rgba(8,25,42,0.12)',
        border: '1px solid',
        borderColor: 'rgba(255,255,255,0.48)',
        '&:hover': { bgcolor: 'rgba(255,255,255,0.16)', borderColor: 'rgba(255,255,255,0.72)' },
        '@media print': { display: 'none' },
      }}
    >
      <ShareReportIcon name="alt-arrow-left" />
    </IconButton>
  );

  if (loading || !peraturan) {
    return (
      <ShareReportShell
        title={t('peraturan.title')}
        rtName={berandaSummary.rtName}
        hero={
          <SharePhotoHeader
            loading={loading}
            title={t('peraturan.title')}
            leadingAction={backButton}
          />
        }
      >
        {loading ? (
          <PeraturanRouteSkeleton />
        ) : (
          <ShareReportMessage
            icon="danger"
            color="error"
            title={error ? t('shell.loadFailed') : t('peraturan.notFound')}
            detail={error ?? t('peraturan.notFoundDetail')}
            onRetry={error ? onRetry : undefined}
          />
        )}
      </ShareReportShell>
    );
  }

  // Banner pakai foto peraturannya sendiri kalau ada — kalau tidak, empty state
  // banner yang sama dengan halaman share lain (SharePhotoHeader).
  const hero = (
    <SharePhotoHeader
      image={peraturan.imageUrl}
      title={peraturan.title}
      subtitle={
        peraturan.effectiveFrom ? (
          <Typography variant="body2" sx={{ mt: 0.5, opacity: 0.9 }}>
            {t('beranda.peraturan.berlaku', {
              date: dayjs(peraturan.effectiveFrom).format('DD MMMM YYYY'),
            })}
          </Typography>
        ) : undefined
      }
      leadingAction={backButton}
    />
  );

  return (
    <ShareReportShell title={peraturan.title} rtName={berandaSummary.rtName} hero={hero}>
      <Card
        component={m.div}
        data-share-report-motion="item"
        variants={shareReportMotionItemVariants}
        sx={{ mt: { xs: -8, sm: -9, md: -11 }, position: 'relative', zIndex: 1 }}
      >
        <Stack spacing={2} sx={{ px: SHARE_CARD_PAD, py: { xs: 3, sm: 4 } }}>
          {peraturan.summary ? (
            // Teks biasa — ringkasan dari BE TIDAK pernah dirender sebagai HTML.
            <Typography variant="body1" sx={{ color: 'text.secondary', whiteSpace: 'pre-line' }}>
              {peraturan.summary}
            </Typography>
          ) : null}

          {/* Viewer PDF bawaan browser. Sumbernya blob: URL, BUKAN fileUrl API —
              lihat usePeraturanFile(): proxy API mengirim X-Frame-Options
              SAMEORIGIN, jadi menyematkan URL-nya langsung diblokir browser.
              Selama blob belum siap (atau gagal diunduh) frame tidak dirender
              dan warga tetap punya tautan "buka file" di bawah. Tinggi pakai
              dvh biar di HP masih menyisakan ruang untuk header dan tautan. */}
          {embedUrl ? (
            <Box
              component="iframe"
              src={`${embedUrl}#toolbar=0&navpanes=0&view=FitH`}
              title={peraturan.title}
              sx={{
                width: 1,
                height: { xs: '60dvh', sm: '70dvh' },
                minHeight: 360,
                border: 0,
                borderRadius: 1,
                bgcolor: 'background.neutral',
                '@media print': { display: 'none' },
              }}
            />
          ) : null}

          {/* Sebagian browser HP menolak menampilkan PDF di dalam iframe —
              tautan ini satu-satunya jalan keluar warga, jadi selalu ada. */}
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t('peraturan.viewerHint')}{' '}
            <Link href={peraturan.fileUrl} target="_blank" rel="noopener noreferrer">
              {t('peraturan.openFile')}
            </Link>
          </Typography>
        </Stack>
      </Card>
    </ShareReportShell>
  );
}
