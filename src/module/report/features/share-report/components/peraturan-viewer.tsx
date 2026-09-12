import type { ReactNode } from 'react';
import type { Peraturan } from '../types';

import dayjs from 'dayjs';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Container from '@mui/material/Container';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { RouterLink } from 'src/routes/components';

import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { ShareBottomNav } from './share-bottom-nav';
import { ShareReportIcon } from './share-report-icon';
import { ShareReportSkeleton } from './share-report-skeleton';
import { usePeraturanFile } from '../hooks/use-peraturan-file';

// ----------------------------------------------------------------------
// Halaman baca satu peraturan — READER PDF layar penuh. Bar atas memakai
// bahasa visual yang sama dengan shell share lain (biru brand + logo
// invert), supaya halaman ini terasa satu aplikasi — bukan halaman asing.
// PDF tetap dominan: satu bar ramping, sisanya iframe blob (lihat
// usePeraturanFile: proxy API kirim X-Frame-Options SAMEORIGIN, jadi embed
// langsung diblokir browser). FE tidak pernah merender HTML dari BE.

const BAR_H = 56;

function barTitle(title: string, effectiveFrom?: string | null) {
  return (
    <Box sx={{ minWidth: 0, flexGrow: 1 }}>
      <Typography noWrap variant="subtitle2" sx={{ lineHeight: 1.4 }}>
        {title}
      </Typography>
      {effectiveFrom ? (
        <Typography
          noWrap
          variant="caption"
          sx={{ color: 'rgba(255,255,255,0.78)', lineHeight: 1.4, display: 'block' }}
        >
          {dayjs(effectiveFrom).format('DD MMMM YYYY')}
        </Typography>
      ) : null}
    </Box>
  );
}

type PeraturanBarProps = {
  backHref: string;
  /** Ada → render judul + tanggal berlaku. Tanpa ini bar hanya berisi back. */
  title?: string;
  effectiveFrom?: string | null;
  /** Ada → render tombol "Buka file PDF" (navigasi tab baru, lolos XFO). */
  fileUrl?: string;
};

export function PeraturanBar({ backHref, title, effectiveFrom, fileUrl }: PeraturanBarProps) {
  const { t } = useTranslate('share-report');

  return (
    <Box
      component="header"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 10,
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        borderBottom: '1px solid',
        borderColor: 'divider',
        '@media print': { display: 'none' },
      }}
    >
      <Container maxWidth="lg">
        <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center', minHeight: BAR_H }}>
          <IconButton
            component={RouterLink}
            href={backHref}
            size="small"
            color="inherit"
            aria-label={t('peraturan.back')}
            sx={{ flexShrink: 0, border: '1px solid', borderColor: 'rgba(255,255,255,0.35)' }}
          >
            <ShareReportIcon name="alt-arrow-left" />
          </IconButton>

          <Box
            component="img"
            alt="RT Online"
            src={`${CONFIG.assetsDir}/logo/rtonline-logo.png`}
            sx={{
              flexShrink: 0,
              height: 18,
              filter: 'brightness(0) invert(1)',
            }}
          />

          {title ? barTitle(title, effectiveFrom) : <Box sx={{ flexGrow: 1 }} />}

          {fileUrl ? (
            <Button
              component="a"
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              size="small"
              variant="outlined"
              color="inherit"
              startIcon={<ShareReportIcon name="download" />}
              sx={{ flexShrink: 0, borderRadius: 99, px: 1.5, borderColor: 'rgba(255,255,255,0.35)' }}
            >
              {t('peraturan.openFile')}
            </Button>
          ) : null}
        </Stack>
      </Container>
    </Box>
  );
}

// ----------------------------------------------------------------------

const PDF_VIEWER_HASH = '#toolbar=0&navpanes=0&view=FitH';

export function PeraturanViewer({ peraturan, backHref }: { peraturan: Peraturan; backHref: string }) {
  const { t } = useTranslate('share-report');
  const { url, loading, failed } = usePeraturanFile(peraturan.fileUrl);

  return (
    <Box
      data-peraturan-viewer
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100dvh',
        pb: 'calc(76px + env(safe-area-inset-bottom))',
        bgcolor: 'background.neutral',
      }}
    >
      <PeraturanBar
        backHref={backHref}
        title={peraturan.title}
        effectiveFrom={peraturan.effectiveFrom}
        fileUrl={peraturan.fileUrl}
      />
      {/* Area PDF setinggi satu layar (di bawah bar) — footer muncul saat scroll,
          sama seperti halaman share lain, nav fixed tidak menutupi konten. */}
      <Box sx={{ position: 'relative', height: 'calc(100dvh - 56px)', minHeight: 480 }}>
        <PeraturanContent peraturan={peraturan} url={url} loading={loading} failed={failed} />
      </Box>

      <Stack component="footer" sx={{ mt: 3, pb: 2, px: 2, mb: 4, alignItems: 'center' }}>
        <Divider flexItem sx={{ mb: 2 }} />
        <Box
          component="img"
          alt="RT Online"
          src={`${CONFIG.assetsDir}/logo/rtonline-logo.png`}
          sx={{ height: 28, mb: 1 }}
        />
        <Typography variant="caption" sx={{ color: 'text.secondary', textAlign: 'center' }}>
          {t('shell.sharedVia')}
        </Typography>
      </Stack>

      <ShareBottomNav />
    </Box>
  );
}

function PeraturanContent({
  peraturan,
  url,
  loading,
  failed,
}: {
  peraturan: Peraturan;
  url: string | null;
  loading: boolean;
  failed: boolean;
}) {
  const { t } = useTranslate('share-report');

  if (loading) {
    return (
      <Box sx={{ p: { xs: 2, sm: 3 } }}>
        <ShareReportSkeleton variant="rounded" sx={{ width: 1, height: '100%', minHeight: 480 }} />
      </Box>
    );
  }

  if (url) {
    return (
      <iframe
        src={`${url}${PDF_VIEWER_HASH}`}
        title={peraturan.title}
        style={{ width: '100%', height: '100%', display: 'block', border: 0 }}
      />
    );
  }

  if (failed) {
    return (
      <Stack
        sx={{
          height: '100%',
          p: 3,
          gap: 2,
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
        }}
      >
        <ShareReportIcon name="danger" width={40} sx={{ color: 'error.main' }} />
        <Typography variant="subtitle1">{t('peraturan.loadFailedTitle')}</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', maxWidth: 420 }}>
          {t('peraturan.loadFailedDetail')}
        </Typography>
        <Button
          component="a"
          href={peraturan.fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          variant="contained"
          startIcon={<ShareReportIcon name="download" />}
        >
          {t('peraturan.openFile')}
        </Button>
      </Stack>
    );
  }

  return null;
}

// ----------------------------------------------------------------------
// Frame untuk pesan error/not-found: bar back saja + pesan di tengah area.

export function PeraturanPageShell({ backHref, children }: { backHref: string; children: ReactNode }) {
  return (
    <Box
      component="main"
      data-peraturan-root
      sx={{ minHeight: '100dvh', pb: 'calc(76px + env(safe-area-inset-bottom))', bgcolor: 'background.neutral' }}
    >
      <PeraturanBar backHref={backHref} />
      <Container maxWidth="lg" sx={{ py: { xs: 3, sm: 5 } }}>
        {children}
      </Container>
      <ShareBottomNav />
    </Box>
  );
}
