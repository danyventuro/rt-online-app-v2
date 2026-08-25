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
import { useActiveShareSlug } from '../hooks/use-active-rt';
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
  const query = searchParams.toString();
  // Kembali ke beranda RT yang sama (slug aktif), bukan selalu beranda polos.
  const activeSlug = useActiveShareSlug();
  const berandaHref = `${activeSlug ? paths.share.bySlug.beranda(activeSlug) : paths.share.root}${query ? `?${query}` : ''}`;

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

          {/* Viewer PDF bawaan browser. BE mengirim Content-Type application/pdf
              + nosniff, jadi tampil inline. Tinggi pakai dvh biar di HP masih
              menyisakan ruang untuk header dan tautan cadangan di bawahnya. */}
          <Box
            component="iframe"
            src={peraturan.fileUrl}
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
