import type { ReactNode } from 'react';
import type { Peraturan } from '../types';

import dayjs from 'dayjs';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { RouterLink } from 'src/routes/components';

import { useTranslate } from 'src/locales';

import { ShareReportIcon } from './share-report-icon';
import { ShareReportSkeleton } from './share-report-skeleton';
import { usePeraturanFile } from '../hooks/use-peraturan-file';

// ----------------------------------------------------------------------
// Halaman baca satu peraturan — READER PDF layar penuh. Judul + tanggal hanya
// bar tipis di atas; ruang tersisa seluruhnya iframe blob PDF (lihat
// usePeraturanFile: proxy API kirim X-Frame-Options SAMEORIGIN, jadi embed
// langsung diblokir browser). FE tidak pernah merender HTML dari BE.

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
        bgcolor: 'background.paper',
        borderBottom: '1px solid',
        borderColor: 'divider',
        '@media print': { display: 'none' },
      }}
    >
      <Container maxWidth="lg">
        <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center', py: 1, minHeight: 64 }}>
          <IconButton
            component={RouterLink}
            href={backHref}
            size="small"
            color="inherit"
            aria-label={t('peraturan.back')}
            sx={{ flexShrink: 0, border: '1px solid', borderColor: 'divider' }}
          >
            <ShareReportIcon name="alt-arrow-left" />
          </IconButton>

          {title ? (
            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
              <Typography noWrap variant="subtitle1">
                {title}
              </Typography>
              {effectiveFrom ? (
                <Typography noWrap variant="caption" sx={{ color: 'text.secondary' }}>
                  {t('beranda.peraturan.berlaku', {
                    date: dayjs(effectiveFrom).format('DD MMMM YYYY'),
                  })}
                </Typography>
              ) : null}
            </Box>
          ) : (
            <Box sx={{ flexGrow: 1 }} />
          )}

          {fileUrl ? (
            <Button
              component="a"
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              size="small"
              variant="outlined"
              startIcon={<ShareReportIcon name="download" />}
              sx={{ flexShrink: 0, borderRadius: 99, px: 1.5 }}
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
        height: { xs: '100dvh', lg: 'calc(100vh - 1px)' },
        bgcolor: 'background.neutral',
      }}
    >
      <PeraturanBar
        backHref={backHref}
        title={peraturan.title}
        effectiveFrom={peraturan.effectiveFrom}
        fileUrl={peraturan.fileUrl}
      />

      <Box sx={{ position: 'relative', flexGrow: 1, minHeight: 0 }}>
        {loading ? (
          <Box sx={{ p: { xs: 2, sm: 3 } }}>
            <ShareReportSkeleton variant="rounded" sx={{ width: 1, height: '100%', minHeight: 480 }} />
          </Box>
        ) : null}

        {!loading && url ? (
          <iframe
            src={`${url}${PDF_VIEWER_HASH}`}
            title={peraturan.title}
            style={{ width: '100%', height: '100%', display: 'block', border: 0 }}
          />
        ) : null}

        {!loading && failed ? (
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
        ) : null}
      </Box>
    </Box>
  );
}

// ----------------------------------------------------------------------
// Frame untuk pesan error/not-found: bar back saja + pesan di tengah area.

export function PeraturanPageShell({ backHref, children }: { backHref: string; children: ReactNode }) {
  return (
    <Box component="main" data-peraturan-root sx={{ minHeight: '100dvh', bgcolor: 'background.neutral' }}>
      <PeraturanBar backHref={backHref} />
      <Container maxWidth="lg" sx={{ py: { xs: 3, sm: 5 } }}>
        {children}
      </Container>
    </Box>
  );
}
