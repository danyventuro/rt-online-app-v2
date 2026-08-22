import type { Peraturan } from '../data/beranda';

import dayjs from 'dayjs';
import { m } from 'framer-motion';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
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
import { shareReportMotionItemVariants } from '../components/share-report-motion';
import {
  SHARE_CARD_PAD,
  ShareReportShell,
  ShareReportMessage,
} from '../components/share-report-shell';

// ----------------------------------------------------------------------
// Halaman baca satu peraturan, dibuka dari kartu di beranda. Isinya rich text
// statis milik sendiri (lihat Peraturan.body), jadi dirender langsung.

type Props = {
  peraturan: Peraturan | null;
};

export function PeraturanDetailView({ peraturan }: Props) {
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

  if (!peraturan) {
    return (
      <ShareReportShell
        title={t('peraturan.title')}
        rtName={berandaSummary.rtName}
        hero={<SharePhotoHeader title={t('peraturan.title')} leadingAction={backButton} />}
      >
        <ShareReportMessage
          icon="danger"
          color="error"
          title={t('peraturan.notFound')}
          detail={t('peraturan.notFoundDetail')}
        />
      </ShareReportShell>
    );
  }

  // Banner pakai foto peraturannya sendiri — warga langsung tahu kartu mana yang dibuka.
  const hero = (
    <SharePhotoHeader
      image={peraturan.image}
      title={peraturan.title}
      subtitle={
        <Typography variant="body2" sx={{ mt: 0.5, opacity: 0.9 }}>
          {t('beranda.peraturan.berlaku', { date: dayjs(peraturan.date).format('DD MMMM YYYY') })}
        </Typography>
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
          <RichText html={peraturan.body} />
        </Stack>
      </Card>
    </ShareReportShell>
  );
}

// ----------------------------------------------------------------------

// Rich text: HTML statis dari data lokal (bukan input warga/BE) — aman dirender
// apa adanya. Gaya diikat ke theme di sini supaya isinya tidak perlu bawa style.
function RichText({ html }: { html: string }) {
  return (
    <Box
      sx={{
        color: 'text.secondary',
        typography: 'body1',
        '& h3': {
          typography: 'h6',
          color: 'text.primary',
          mt: 4,
          mb: 1.5,
          '&:first-of-type': { mt: 0 },
        },
        '& p': { my: 1.5 },
        '& ul, & ol': { my: 1.5, pl: 3 },
        '& li': { mb: 1 },
        '& strong': { color: 'text.primary', fontWeight: 'fontWeightSemiBold' },
        '& em': { color: 'text.disabled' },
        '& > *:first-of-type': { mt: 0 },
        '& > *:last-child': { mb: 0 },
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
