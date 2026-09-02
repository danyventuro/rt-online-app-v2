import type { ReactNode } from 'react';
import type { ShareReportIconName } from './share-report-icon';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import GlobalStyles from '@mui/material/GlobalStyles';

import { paths } from 'src/routes/paths';
import { useParams } from 'src/routes/hooks';
import { RouterLink } from 'src/routes/components';

import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';

import { downloadAsPdf } from '../utils';
import { ShareBottomNav } from './share-bottom-nav';
import { ShareReportIcon } from './share-report-icon';
import { useActiveShareSlug } from '../hooks/use-active-rt';
import { ShareReportFirstLoad, ShareReportMotionItem } from './share-report-motion';

// ----------------------------------------------------------------------
// Satu ritme untuk semua halaman share: jarak antar kartu konten dan besar
// tumpang-tindih kartu pertama ke banner. Dipakai di ketiga view + skeleton-nya
// supaya tidak ada dua halaman yang punya jarak berbeda.
export const SHARE_CARD_SPACING = 3;
export const SHARE_HERO_OVERLAP_MT = { xs: -10, sm: -11, md: -13 } as const;
// Kartu ringkasan pendek perlu berada tepat di tengah batas foto dan section.
// Nilai ini mengikuti posisi kartu stat Beranda yang sudah menjadi acuan visual.
export const SHARE_HERO_CENTERED_CARD_MT = { xs: -8.25, sm: -11.5, md: -11.75 } as const;

// Padding dalam kartu — sengaja 16px di HP supaya garis kiri konten kartu sejajar
// dengan gutter Container (16px), bukan menjorok 8px lebih dalam.
// JANGAN `sx={{ p: SHARE_CARD_PAD, pb: 0 }}`: nilainya responsif, dan emotion menaruh
// blok @media setelah rule dasar, jadi `padding: 24px` di >=sm menimpa longhand pb/pt-nya
// (padding-bottom balik jadi 24px, diam-diam). Pakai px + pt/pb terpisah.
export const SHARE_CARD_PAD = { xs: 2, sm: 3 } as const;
// Baris list: 12px + teks 20px + 12px = 44px, batas bawah target tap.
export const SHARE_ROW_PY = 1.5;

// ----------------------------------------------------------------------
// Frame shared by every public share report: page header (report title,
// RT identity, optional period control), print action, and footer.
// No auth, no app nav — warga open these from a WhatsApp link.

type ShareReportShellProps = {
  title: string;
  rtName?: string | null;
  /** Month switcher or period label, rendered under the title. */
  headerExtra?: ReactNode;
  /** Full-bleed banner that replaces the default blue header (used by Beranda). */
  hero?: ReactNode;
  /** True once the initial request has settled; later refetches stay instant. */
  contentReady?: boolean;
  /** Matikan bottom nav saat isinya belum boleh dijelajahi (gate) — tab aktif di
   *  atas halaman gembok itu bohong soal posisi warga. */
  nav?: boolean;
  /** Matikan seluruh header (hero atau default) — dipakai halaman gate. */
  header?: boolean;
  children: ReactNode;
};

export function ShareReportShell({
  title,
  rtName,
  headerExtra,
  hero,
  contentReady = true,
  nav = true,
  header = true,
  children,
}: ShareReportShellProps) {
  const { t } = useTranslate('share-report');
  const { slug: paramSlug } = useParams() as { slug?: string };
  const activeSlug = useActiveShareSlug();
  // Only show admin login link if there's a valid RT context (paramSlug or activeSlug)
  // Don't hardcode a default RT slug ('perum-bumi-palapa' -> rt-02-rw-01)
  const adminSlug = paramSlug || activeSlug;
  const showAdminLogin = !!adminSlug;

  return (
    <Box
      component="main"
      data-share-report-root
      sx={{
        minHeight: '100dvh',
        pb: nav ? { xs: 'calc(104px + env(safe-area-inset-bottom))', sm: 12 } : 0,
        bgcolor: 'background.neutral',
        printColorAdjust: 'exact',
        '@media print': { pb: 0 },
      }}
    >
      <GlobalStyles
        styles={{
          '@media (prefers-reduced-motion: reduce)': {
            '[data-share-report-root] *, [data-share-report-root] *::before, [data-share-report-root] *::after':
              {
                animationDuration: '0.01ms !important',
                animationIterationCount: '1 !important',
                transitionDuration: '0.01ms !important',
                scrollBehavior: 'auto !important',
              },
          },
          // Full-bleed print: zero page margin also makes Chrome drop its own
          // header/footer (date, title, URL, page number). Content keeps its
          // Container padding, so only the blue header bleeds to the edge.
          '@media print': {
            '@page': { margin: 0 },
            '[data-share-report-motion="item"]': {
              opacity: '1 !important',
              transform: 'none !important',
            },
            // Rincian yang di layar disembunyikan di balik disclosure tetap harus
            // ikut tercetak — PDF dibaca sebagai laporan utuh, tidak bisa ditap.
            // Butuh Collapse yang keepMounted (jangan unmountOnExit).
            '[data-share-report-root] .MuiCollapse-root': {
              minHeight: 0,
              height: 'auto !important',
              overflow: 'visible !important',
            },
            '[data-share-report-root] .MuiCollapse-hidden': {
              visibility: 'visible !important',
            },
          },
        }}
      />
      {header ? (
        <ShareReportFirstLoad>
          <ShareReportMotionItem header>
            {hero ?? (
              <Box
                component="header"
                sx={{
                  position: 'relative',
                  overflow: 'hidden',
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  '&::before': {
                    // Illustration lives on the right of the asset; mirror it so the
                    // village sits behind the logo on the left, fading toward the title.
                    content: '""',
                    position: 'absolute',
                    inset: 0,
                    right: { xs: '15%', sm: '35%', md: '45%' },
                    // Sink the village below the header edge so the houses read as a
                    // backdrop and the logo stays the focal point.
                    bottom: { xs: -36, sm: -48, md: -64 },
                    backgroundImage: `url(${CONFIG.assetsDir}/assets/background/header-background.png)`,
                    backgroundRepeat: 'no-repeat',
                    backgroundSize: 'cover',
                    backgroundPosition: 'right bottom',
                    transform: 'scaleX(-1)',
                    maskImage: 'linear-gradient(to right, transparent, #000 35%)',
                    WebkitMaskImage: 'linear-gradient(to right, transparent, #000 35%)',
                    pointerEvents: 'none',
                  },
                }}
              >
                <Container
                  maxWidth="lg"
                  sx={{
                    position: 'relative',
                    pt: { xs: 2, sm: 2.5 },
                    pb: { xs: 5.5, sm: 5.5, md: 6.5 },
                  }}
                >
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    sx={{
                      gap: 2,
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Box
                      component="img"
                      alt="RT Online"
                      src={`${CONFIG.assetsDir}/logo/rtonline-logo.png`}
                      sx={{
                        flexShrink: 0,
                        width: { xs: 180, sm: 220, md: 280 },
                        filter: 'brightness(0) invert(1)',
                      }}
                    />

                    <Stack
                      spacing={0.5}
                      sx={{
                        minWidth: 0,
                        alignItems: { xs: 'center', sm: 'flex-end' },
                        textAlign: { xs: 'center', sm: 'right' },
                      }}
                    >
                      <Typography
                        component="h1"
                        sx={{ typography: { xs: 'h5', sm: 'h4', md: 'h3' } }}
                      >
                        {title}
                      </Typography>

                      {rtName ? (
                        <Typography
                          component="p"
                          sx={{
                            typography: { xs: 'subtitle1', sm: 'h6', md: 'h5' },
                            opacity: 0.85,
                          }}
                        >
                          {rtName}
                        </Typography>
                      ) : null}

                      <Button
                        size="small"
                        color="inherit"
                        variant="outlined"
                        onClick={() => downloadAsPdf([title, rtName].filter(Boolean).join(' - '))}
                        startIcon={<ShareReportIcon name="download" />}
                        sx={{ mt: 0.5, borderRadius: 99, px: 1.5, displayPrint: 'none' }}
                      >
                        {t('shell.download')}
                      </Button>
                    </Stack>
                  </Stack>

                  {headerExtra ? (
                    <Box
                      sx={{
                        mt: 2,
                        display: 'flex',
                        justifyContent: { xs: 'center', sm: 'flex-start' },
                      }}
                    >
                      {headerExtra}
                    </Box>
                  ) : null}
                </Container>

                <Box
                  component="svg"
                  viewBox="0 0 1440 110"
                  preserveAspectRatio="none"
                  sx={{
                    left: 0,
                    bottom: -1,
                    width: '100%',
                    display: 'block',
                    position: 'absolute',
                    pointerEvents: 'none',
                    color: 'background.neutral',
                    height: { xs: 24, sm: 32, md: 40 },
                  }}
                >
                  <path
                    fill="currentColor"
                    d="M0,64 C240,96 520,20 840,36 C1080,48 1260,84 1440,28 L1440,110 L0,110 Z"
                  />
                </Box>
              </Box>
            )}
          </ShareReportMotionItem>
        </ShareReportFirstLoad>
      ) : null}

      <Container maxWidth="lg" sx={{ py: { xs: 3, sm: 5 } }}>
        <ShareReportFirstLoad ready={contentReady}>{children}</ShareReportFirstLoad>

        <Stack component="footer" spacing={1} sx={{ mt: { xs: 4, sm: 6 }, alignItems: 'center' }}>
          <Divider flexItem />
          <Box
            component="img"
            alt="RT Online"
            src={`${CONFIG.assetsDir}/logo/rtonline-logo.png`}
            sx={{ height: 28 }}
          />
          <Typography variant="caption" sx={{ color: 'text.secondary', textAlign: 'center' }}>
            {t('shell.sharedVia')}
          </Typography>
          {showAdminLogin && (
            <Button
              component={RouterLink}
              href={paths.admin.login(adminSlug)}
              variant="text"
              size="small"
              sx={{ color: 'text.disabled', textTransform: 'none' }}
            >
              Masuk Pengurus
            </Button>
          )}
        </Stack>
      </Container>

      {nav ? <ShareBottomNav /> : null}
    </Box>
  );
}

// ----------------------------------------------------------------------

type ShareReportMessageProps = {
  icon?: ShareReportIconName;
  color?: 'error' | 'info' | 'success';
  title: string;
  detail?: string | null;
  onRetry?: () => void;
  /** Aksi kustom di slot yang sama dengan tombol "Coba lagi". */
  action?: ReactNode;
  /** Rendered inside an existing Card (kartu dalam kartu dilarang) — pakai Box polos. */
  bare?: boolean;
};

export function ShareReportMessage({
  icon = 'danger',
  color = 'error',
  title,
  detail,
  onRetry,
  action,
  bare = false,
}: ShareReportMessageProps) {
  const { t } = useTranslate('share-report');

  return (
    <Box component={bare ? 'div' : Card} sx={{ p: { xs: 3, sm: 5 }, textAlign: 'center' }}>
      <ShareReportIcon name={icon} width={44} sx={{ color: `${color}.main`, mb: 2 }} />
      <Typography variant="subtitle1" sx={{ mb: 0.5 }}>
        {title}
      </Typography>
      {detail ? (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {detail}
        </Typography>
      ) : null}
      {onRetry ? (
        <Button
          color="inherit"
          variant="outlined"
          onClick={onRetry}
          startIcon={<ShareReportIcon name="restart" />}
          sx={{ mt: 3 }}
        >
          {t('shell.retry')}
        </Button>
      ) : null}
      {action ? <Box sx={{ mt: 3 }}>{action}</Box> : null}
    </Box>
  );
}
