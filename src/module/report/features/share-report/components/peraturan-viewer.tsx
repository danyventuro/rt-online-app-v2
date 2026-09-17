import type { ReactNode } from 'react';
import type { PDFPageProxy, PDFDocumentProxy } from 'pdfjs-dist';
import type { Peraturan } from '../types';

import { useRef, useState, useEffect } from 'react';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';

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
// PDF tetap dominan: satu bar ramping lalu halaman kanvas penuh. Blob tetap
// dipakai agar X-Frame-Options API tidak menghalangi unduhan lintas origin.

const BAR_H = 64;

type PeraturanBarProps = {
  backHref: string;
  /** Ada → render judul peraturan (satu baris, tanpa tanggal). */
  title?: string;
  /** Ada → render tombol "Buka file PDF" (navigasi tab baru, lolos XFO). */
  fileUrl?: string;
};

export function PeraturanBar({ backHref, title, fileUrl }: PeraturanBarProps) {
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
      <Container maxWidth="lg" sx={{ height: 1 }}>
        <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center', minHeight: BAR_H }}>
          <IconButton
            component={RouterLink}
            href={backHref}
            size="small"
            aria-label={t('peraturan.back')}
            sx={{ flexShrink: 0, border: '1px solid', borderColor: 'divider' }}
          >
            <ShareReportIcon name="alt-arrow-left" />
          </IconButton>

          {title ? (
            <Typography
              noWrap
              sx={{
                minWidth: 0,
                flexGrow: 1,
                typography: { xs: 'subtitle1', sm: 'h6' },
                fontWeight: 700,
                color: 'text.primary',
              }}
            >
              {title}
            </Typography>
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

// Worker sebelumnya pernah tersimpan browser dengan MIME lama
// `application/octet-stream` dan cache immutable satu tahun. Versi query ini
// membuat browser mengambil ulang worker setelah Nginx diperbaiki.
const PDF_WORKER_URL = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
GlobalWorkerOptions.workerSrc = `${PDF_WORKER_URL}?v=2`;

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
        fileUrl={peraturan.fileUrl}
      />
      {/* Halaman PDF tersusun vertikal. Berbeda dari iframe viewer Chrome,
          renderer ini tidak pernah meminta scroll horizontal di mobile. */}
      <Box
        sx={{
          position: 'relative',
          minHeight: url ? { xs: 0, sm: 'calc(100dvh - 64px)' } : 'calc(100dvh - 64px)',
          overflowX: 'hidden',
        }}
      >
        <PeraturanContent peraturan={peraturan} url={url} loading={loading} failed={failed} />
      </Box>

      <Stack
        component="footer"
        sx={{ mt: url ? { xs: 0, sm: 3 } : 3, pb: 2, px: 2, mb: 4, alignItems: 'center' }}
      >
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
    return <PdfCanvasViewer url={url} title={peraturan.title} fileUrl={peraturan.fileUrl} />;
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

function PdfCanvasViewer({ url, title, fileUrl }: { url: string; title: string; fileUrl: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [renderFailed, setRenderFailed] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const update = () => setWidth(Math.floor(host.getBoundingClientRect().width));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    const loadingTask = getDocument(url);
    setPdf(null);
    setRenderFailed(false);
    loadingTask.promise
      .then((document) => active && setPdf(document))
      .catch(() => active && setRenderFailed(true));
    return () => {
      active = false;
      void loadingTask.destroy();
    };
  }, [url]);

  if (renderFailed) {
    return (
      <Stack sx={{ minHeight: 480, p: 3, gap: 2, alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <ShareReportIcon name="danger" width={40} sx={{ color: 'error.main' }} />
        <Typography variant="subtitle1">PDF tidak dapat ditampilkan</Typography>
        <Button component="a" href={fileUrl} target="_blank" rel="noopener noreferrer" variant="contained" startIcon={<ShareReportIcon name="download" />}>
          Buka file PDF
        </Button>
      </Stack>
    );
  }

  return (
    <Box ref={hostRef} aria-label={title} sx={{ width: 1, minHeight: 480, overflowX: 'hidden', bgcolor: 'common.white' }}>
      {pdf ? Array.from({ length: pdf.numPages }, (_, index) => (
        <PdfCanvasPage key={index} pdf={pdf} pageNumber={index + 1} width={width} onError={() => setRenderFailed(true)} />
      )) : <ShareReportSkeleton variant="rounded" sx={{ width: 1, height: '100%', minHeight: 480 }} />}
    </Box>
  );
}

function PdfCanvasPage({ pdf, pageNumber, width, onError }: { pdf: PDFDocumentProxy; pageNumber: number; width: number; onError: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!width || !canvasRef.current) return undefined;
    let cancelled = false;
    let renderTask: ReturnType<PDFPageProxy['render']> | null = null;
    pdf.getPage(pageNumber)
      .then((page: PDFPageProxy) => {
        if (cancelled || !canvasRef.current) return Promise.resolve();
        const base = page.getViewport({ scale: 1 });
        const scale = width / base.width;
        const viewport = page.getViewport({ scale });
        const density = Math.min(window.devicePixelRatio || 1, 2);
        const canvas = canvasRef.current;
        canvas.width = Math.floor(viewport.width * density);
        canvas.height = Math.floor(viewport.height * density);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas tidak tersedia');
        renderTask = page.render({ canvas, canvasContext: context, viewport, transform: [density, 0, 0, density, 0, 0] });
        return renderTask.promise;
      })
      .catch((error) => {
        if (!cancelled && error?.name !== 'RenderingCancelledException') onError();
      });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [onError, pageNumber, pdf, width]);

  return <canvas ref={canvasRef} aria-label={`Halaman ${pageNumber}`} style={{ display: 'block', maxWidth: '100%', margin: '0 auto 8px' }} />;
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
