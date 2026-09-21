import type { ReactNode, PointerEvent } from 'react';
import type { PDFPageProxy, PDFDocumentProxy } from 'pdfjs-dist';
import type { Peraturan } from '../types';

import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import { useRef, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { RouterLink } from 'src/routes/components';

import { useTranslate } from 'src/locales';

import { ShareBottomNav } from './share-bottom-nav';
import { ShareReportIcon } from './share-report-icon';
import { ShareReportFooter } from './share-report-footer';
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
  visible?: boolean;
  /** Ada → render judul peraturan (satu baris, tanpa tanggal). */
  title?: string;
  /** Ada → render tombol "Buka file PDF" (navigasi tab baru, lolos XFO). */
  fileUrl?: string;
};

export function PeraturanBar({ backHref, title, fileUrl, visible = true }: PeraturanBarProps) {
  const { t } = useTranslate('share-report');

  return (
    <Box
      component="header"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 10,
        height: visible ? BAR_H : 0,
        overflow: 'hidden',
        transition: 'height 220ms cubic-bezier(0.2, 0, 0, 1), border-color 160ms ease',
        bgcolor: 'background.paper',
        borderBottom: '1px solid',
        borderColor: visible ? 'divider' : 'transparent',
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        '@media print': { display: 'none' },
      }}
    >
      <Container maxWidth="lg" sx={{ height: 1 }}>
        <Stack
          direction="row"
          sx={{
            gap: 1.5,
            alignItems: 'center',
            minHeight: BAR_H,
            transform: visible ? 'translateY(0)' : 'translateY(-100%)',
            transition: 'transform 220ms cubic-bezier(0.2, 0, 0, 1)',
            '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
          }}
        >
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
  const { url, loading, failed } = usePeraturanFile(peraturan.fileUrl);
  const [barVisible, setBarVisible] = useState(true);
  const leftTopRef = useRef(false);
  const updateBarVisibility = useCallback(
    (visible: boolean) => setBarVisible((current) => (current === visible ? current : visible)),
    []
  );
  const handleScaleChange = useCallback(
    (scale: number) => updateBarVisibility(scale <= 1),
    [updateBarVisibility]
  );

  useEffect(() => {
    const updateBar = () => {
      if (window.scrollY > 0) {
        leftTopRef.current = true;
        updateBarVisibility(false);
      } else if (leftTopRef.current) {
        leftTopRef.current = false;
        updateBarVisibility(true);
      }
    };
    updateBar();
    window.addEventListener('scroll', updateBar, { passive: true });
    return () => window.removeEventListener('scroll', updateBar);
  }, [updateBarVisibility]);

  return (
    <Box
      data-peraturan-viewer
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100dvh',
        pb: 'calc(74px + env(safe-area-inset-bottom))',
        bgcolor: 'background.neutral',
      }}
    >
      <PeraturanBar
        backHref={backHref}
        title={peraturan.title}
        fileUrl={peraturan.fileUrl}
        visible={barVisible}
      />
      {/* Halaman PDF tersusun vertikal. Berbeda dari iframe viewer Chrome,
          renderer ini tidak pernah meminta scroll horizontal di mobile. */}
      <Box
        sx={{
          position: 'relative',
          // MOBILE: area menyusut mengikuti tinggi isi PDF (0) supaya ujung
          // bawahnya menempel ke garis footer — tanpa ruang buntu. DESKTOP
          // (sm+): tetap mengisi sisa viewport (isi PDF yang mengisi setinggi
          // layar, header custom tidak menempel). Loading/error yang non-url
          // tetap mengisi layar di semua ukuran.
          minHeight: url ? { xs: 0, sm: 'calc(100dvh - 64px)' } : 'calc(100dvh - 64px)',
          overflowX: 'hidden',
        }}
      >
        <PeraturanContent
          peraturan={peraturan}
          url={url}
          loading={loading}
          failed={failed}
          onScaleChange={handleScaleChange}
        />
      </Box>

      <ShareReportFooter sx={{ mt: 0, px: 2, pb: { xs: 4, sm: 5 } }} />

      <ShareBottomNav />
    </Box>
  );
}

function PeraturanContent({
  peraturan,
  url,
  loading,
  failed,
  onScaleChange,
}: {
  peraturan: Peraturan;
  url: string | null;
  loading: boolean;
  failed: boolean;
  onScaleChange: (scale: number) => void;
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
    return <PdfCanvasViewer url={url} title={peraturan.title} fileUrl={peraturan.fileUrl} onScaleChange={onScaleChange} />;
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

type Point = { x: number; y: number };

type Pinch = {
  distance: number;
  baseScale: number;
  scale: number;
  startMidpoint: Point;
  latestMidpoint: Point;
  origin: Point;
};

type PendingFocus = {
  scale: number;
  previousScale: number;
  origin: Point;
  midpoint: Point;
};

function PdfCanvasViewer({ url, title, fileUrl, onScaleChange }: { url: string; title: string; fileUrl: string; onScaleChange: (scale: number) => void }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<Pinch | null>(null);
  const pendingFocusRef = useRef<PendingFocus | null>(null);
  const renderedPagesRef = useRef(new Set<number>());
  const [width, setWidth] = useState(0);
  const [renderScale, setRenderScale] = useState(1);
  const [previewScale, setPreviewScale] = useState(1);
  const [preview, setPreview] = useState<{ origin: Point; translation: Point } | null>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [renderFailed, setRenderFailed] = useState(false);

  const handleRenderError = useCallback(() => setRenderFailed(true), []);

  const distance = () => {
    const [first, second] = Array.from(pointersRef.current.values());
    return first && second ? Math.hypot(second.x - first.x, second.y - first.y) : 0;
  };

  const midpoint = (): Point | null => {
    const [first, second] = Array.from(pointersRef.current.values());
    return first && second ? { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 } : null;
  };

  const restorePendingFocus = useCallback(() => {
    const host = hostRef.current;
    const pending = pendingFocusRef.current;
    if (!host || !pending) return;
    const ratio = pending.scale / pending.previousScale;
    const rect = host.getBoundingClientRect();
    const localX = pending.midpoint.x - rect.left;
    const nextLeft = pending.origin.x * ratio - localX;
    host.scrollLeft = Math.max(0, Math.min(nextLeft, host.scrollWidth - host.clientWidth));

    const hostTop = window.scrollY + rect.top;
    const nextTop = hostTop + pending.origin.y * ratio - pending.midpoint.y;
    const maxTop = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: Math.max(0, Math.min(nextTop, maxTop)) });
    pendingFocusRef.current = null;
  }, []);

  const finishPinch = () => {
    const pinch = pinchRef.current;
    if (!pinch) return;
    const scale = pinch.scale;
    pendingFocusRef.current = {
      scale,
      previousScale: pinch.baseScale,
      origin: pinch.origin,
      midpoint: pinch.latestMidpoint,
    };
    renderedPagesRef.current.clear();
    setRenderScale(scale);
    setPreviewScale(scale);
    onScaleChange(scale);
    setPreview(null);
    pinchRef.current = null;
    if (scale === pinch.baseScale) requestAnimationFrame(restorePendingFocus);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'touch') return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointersRef.current.size !== 2 || !hostRef.current) return;
    const center = midpoint();
    if (!center) return;
    const rect = hostRef.current.getBoundingClientRect();
    const local = { x: center.x - rect.left, y: center.y - rect.top };
    const origin = { x: hostRef.current.scrollLeft + local.x, y: local.y };
    pinchRef.current = {
      distance: distance(),
      baseScale: renderScale,
      scale: renderScale,
      startMidpoint: center,
      latestMidpoint: center,
      origin,
    };
    setPreview({ origin, translation: { x: 0, y: 0 } });
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'touch' || !pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const pinch = pinchRef.current;
    if (!pinch || pointersRef.current.size < 2 || !pinch.distance) return;
    event.preventDefault();
    const center = midpoint();
    if (!center) return;
    pinch.latestMidpoint = center;
    pinch.scale = Math.max(1, Math.min(3, pinch.baseScale * (distance() / pinch.distance)));
    setPreviewScale(pinch.scale);
    onScaleChange(pinch.scale);
    setPreview({
      origin: pinch.origin,
      translation: { x: center.x - pinch.startMidpoint.x, y: center.y - pinch.startMidpoint.y },
    });
  };

  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'touch') return;
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) finishPinch();
  };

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
    setRenderScale(1);
    setPreviewScale(1);
    setPreview(null);
    onScaleChange(1);
    pendingFocusRef.current = null;
    renderedPagesRef.current.clear();
    loadingTask.promise
      .then((document) => active && setPdf(document))
      .catch(() => active && setRenderFailed(true));
    return () => {
      active = false;
      void loadingTask.destroy();
    };
  }, [onScaleChange, url]);

  const handlePageRendered = useCallback((pageNumber: number, renderedWidth: number) => {
    const pending = pendingFocusRef.current;
    if (!pending || Math.abs(renderedWidth - width * pending.scale) > 0.5) return;
    renderedPagesRef.current.add(pageNumber);
    if (renderedPagesRef.current.size === pdf?.numPages) restorePendingFocus();
  }, [pdf?.numPages, restorePendingFocus, width]);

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
    <Box
      ref={hostRef}
      aria-label={title}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      sx={{
        width: 1,
        // MOBILE: tanpa batas tinggi maupun strip putih — tinggi host = isi
        // PDF semata, jadi ujung bawah halaman terakhir menempel langsung ke
        // garis footer (tidak ada ruang buntu). DESKTOP (sm+): min-height 480px
        // dipertahankan sebagai lantai tampilan seperti sebelumnya.
        minHeight: { xs: 0, sm: 480 },
        pb: 0,
        mb: 0,
        overflowX: renderScale > 1 ? 'auto' : 'hidden',
        bgcolor: 'common.white',
        touchAction: renderScale > 1 ? 'pan-x pan-y' : 'pan-y',
      }}
    >
      <Box
        sx={{
          width: `${renderScale * 100}%`,
          transform: `translate3d(${preview?.translation.x ?? 0}px, ${preview?.translation.y ?? 0}px, 0) scale(${previewScale / renderScale})`,
          transformOrigin: preview ? `${preview.origin.x}px ${preview.origin.y}px` : 'top left',
        }}
      >
        {pdf ? (
          Array.from({ length: pdf.numPages }, (_, index) => (
            <PdfCanvasPage
              key={index}
              pdf={pdf}
              pageNumber={index + 1}
              width={width * renderScale}
              onError={handleRenderError}
              onRendered={handlePageRendered}
            />
          ))
        ) : (
          <ShareReportSkeleton
            variant="rounded"
            sx={{ width: 1, height: '100%', minHeight: 480 }}
          />
        )}
      </Box>
    </Box>
  );
}

function PdfCanvasPage({ pdf, pageNumber, width, onError, onRendered }: { pdf: PDFDocumentProxy; pageNumber: number; width: number; onError: () => void; onRendered: (pageNumber: number, width: number) => void }) {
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
        return renderTask.promise.then(() => onRendered(pageNumber, width));
      })
      .catch((error) => {
        if (!cancelled && error?.name !== 'RenderingCancelledException') onError();
      });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [onError, onRendered, pageNumber, pdf, width]);

  return (
    <Box
      component="canvas"
      ref={canvasRef}
      aria-label={`Halaman ${pageNumber}`}
      // Jarak antar-halaman 8px di DESKTOP (sm+). Di MOBILE di-nol-kan (halaman
      // terakhir pun) supaya ujung bawah PDF nenempel langsung ke batas footer.
      sx={{ display: 'block', m: '0 auto', mb: { xs: 0, sm: 1 } }}
    />
  );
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
