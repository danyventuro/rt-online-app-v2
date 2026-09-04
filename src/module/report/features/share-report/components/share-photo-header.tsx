import type { ReactNode } from 'react';
import type { ShareRt } from '../types';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Menu from '@mui/material/Menu';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import Skeleton from '@mui/material/Skeleton';
import Container from '@mui/material/Container';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';

import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';
import { toast } from 'src/shared/ui/snackbar';

import { downloadAsPdf } from '../utils';
import { ShareReportIcon } from './share-report-icon';

// ----------------------------------------------------------------------

// Banner "RT ini belum punya foto": ilustrasi kampung yang sudah dipakai header
// default shell (share-report-shell.tsx) di atas primary.main — netral, milik
// sendiri, dan TIDAK pernah salah dikira foto perumahan warga.
const EMPTY_BANNER = `${CONFIG.assetsDir}/assets/background/header-background.png`;

type SharePhotoHeaderProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  leadingAction?: ReactNode;
  action?: ReactNode;
  controls?: ReactNode;
  /** Foto latar RT/peraturan. `null`/undefined = tidak punya foto → empty state. */
  image?: string | null;
  /**
   * True selama foto RT belum diketahui. Waktu itu banner TIDAK menampilkan foto
   * apa pun (blok primary.main + shimmer) — foto stok yang lalu berganti jadi
   * banner RT asli bikin warga mengira sedang melihat RT orang lain.
   */
  loading?: boolean;
};

export function SharePhotoHeader({
  title,
  subtitle,
  leadingAction,
  action,
  controls,
  image,
  loading = false,
}: SharePhotoHeaderProps) {
  const photo = loading ? null : image || null;

  return (
    <Box
      component="header"
      sx={{
        position: 'relative',
        overflow: 'hidden',
        color: 'common.white',
        bgcolor: 'primary.main',
      }}
    >
      {loading ? (
        <Skeleton
          aria-hidden
          variant="rectangular"
          animation="wave"
          sx={{
            position: 'absolute',
            inset: 0,
            height: 'auto',
            bgcolor: 'rgba(255,255,255,0.12)',
            '@media (prefers-reduced-motion: reduce)': {
              '&::after': { animation: 'none' },
            },
          }}
        />
      ) : (
        <Box
          aria-hidden
          sx={
            photo
              ? {
                  position: 'absolute',
                  inset: 0,
                  backgroundImage: `url("${photo.replace(/["\\\\]/g, '\\$&')}")`,
                  backgroundSize: 'cover',
                  backgroundPosition: { xs: '54% center', sm: 'center' },
                }
              : {
                  // Ilustrasi duduk di kanan bawah dan memudar ke kiri, jadi judul
                  // RT di kiri tetap terbaca tanpa perlu gradient gelap.
                  position: 'absolute',
                  inset: 0,
                  left: { xs: '18%', sm: '40%' },
                  bottom: { xs: -20, sm: -28, md: -36 },
                  backgroundImage: `url("${EMPTY_BANNER}")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundSize: 'cover',
                  backgroundPosition: 'right bottom',
                  opacity: 0.9,
                  maskImage: 'linear-gradient(to left, #000 55%, transparent)',
                  WebkitMaskImage: 'linear-gradient(to left, #000 55%, transparent)',
                }
          }
        />
      )}
      {photo ? (
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(90deg, rgba(8,25,42,0.72) 0%, rgba(8,25,42,0.42) 45%, rgba(8,25,42,0.12) 100%), linear-gradient(180deg, rgba(0,0,0,0.22) 0%, transparent 55%, rgba(0,0,0,0.28) 100%)',
          }}
        />
      ) : null}

      <Container
        maxWidth="lg"
        sx={{ position: 'relative', pt: { xs: 2.5, sm: 3 }, pb: { xs: 19, sm: 21, md: 23 } }}
      >
        <Stack
          direction="row"
          sx={{ gap: 2, alignItems: 'flex-start', justifyContent: 'space-between' }}
        >
          {leadingAction ? <Box sx={{ flexShrink: 0 }}>{leadingAction}</Box> : null}

          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography
              component="h1"
              sx={{ typography: { xs: 'h4', sm: 'h3' }, overflowWrap: 'anywhere' }}
            >
              {title}
            </Typography>
            {subtitle}
          </Box>

          {action ? <Box sx={{ flexShrink: 0 }}>{action}</Box> : null}
        </Stack>

        {controls ? (
          <Box
            sx={{
              mt: 2,
              display: 'flex',
              justifyContent: { xs: 'center', sm: 'flex-start' },
            }}
          >
            {controls}
          </Box>
        ) : null}
      </Container>
    </Box>
  );
}

// ----------------------------------------------------------------------

// Semua halaman share menampilkan identitas RT yang sama — warga tidak perlu
// baca judul berbeda tiap pindah tab. rt dari BE menang; kalau belum ada data
// sama sekali (masih loading / RT tanpa profil), judul jatuh ke label netral —
// BUKAN nama demo (RT VENTURO dkk), supaya sesi nyata tidak pernah menampilkan
// identitas RT lain sebelum data profil tiba. Alamat tanpa sumber tidak
// dirender, bukan diisi contoh.
export function shareRtHeading(rt?: ShareRt | null) {
  return {
    title: rt?.housingName || rt?.name || 'RT Online',
    subtitle: rt?.address ? (
      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', mt: 0.5, opacity: 0.9 }}>
        <ShareReportIcon name="map-point" width={18} sx={{ flexShrink: 0 }} />
        <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
          {rt.address}
        </Typography>
      </Stack>
    ) : undefined,
  };
}

// Aksi banner untuk halaman share yang bisa dibagikan (Beranda, Iuran, Keuangan).
// Menu share eksplisit, bukan navigator.share saja: Web Share API sering tidak
// menampilkan opsi Copy Link / WhatsApp (desktop, sebagian skin Android) dan warga
// cuma dapat teks tanpa link. Dua aksi utama dijamin selalu ada; "Lainnya…" cuma
// muncul kalau Web Share API tersedia. Unduh PDF ikut di menu yang sama supaya
// bannernya tidak punya dua tombol.
export function SharePhotoShareAction({
  rtName,
  shareTitle,
  filename,
}: {
  rtName: string;
  shareTitle?: string;
  filename: string;
}) {
  const { t } = useTranslate('share-report');
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  // URL ditaruh di akhir pesan: WhatsApp cuma merender preview untuk tautan
  // terakhir, dan preview itu yang membawa banner RT (lihat /api/og/:slug di BE).
  const buildBody = () => t('shell.shareMessage', { rt: rtName, url: window.location.href });

  const handleCopyLink = () => {
    setAnchor(null);
    navigator.clipboard
      ?.writeText(buildBody())
      .then(() => toast.success(t('shell.linkCopied')))
      .catch(() => toast.error(t('shell.linkCopyFailed')));
  };

  const handleWhatsApp = () => {
    setAnchor(null);
    // Caption + URL digabung: WhatsApp otomatis meng-link URL di dalam text.
    window.open(
      `https://wa.me/?text=${encodeURIComponent(buildBody())}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleMore = () => {
    setAnchor(null);
    navigator.share?.({ title: shareTitle ?? rtName, text: buildBody() }).catch(() => {});
  };

  return (
    <>
      <IconButton
        onClick={(event) => setAnchor(event.currentTarget)}
        aria-label={t('shell.share')}
        aria-haspopup="menu"
        sx={{
          color: 'common.white',
          bgcolor: 'rgba(255,255,255,0.16)',
          boxShadow: '0 8px 20px rgba(0,0,0,0.5)',
          '&:hover': { bgcolor: 'rgba(255,255,255,0.28)' },
          '@media print': { display: 'none' },
        }}
      >
        <ShareReportIcon name="share" />
      </IconButton>

      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem onClick={handleCopyLink}>
          <ListItemIcon>
            <ShareReportIcon name="link" />
          </ListItemIcon>
          <ListItemText>{t('shell.copyLink')}</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleWhatsApp}>
          <ListItemIcon>
            <ShareReportIcon name="whatsapp" />
          </ListItemIcon>
          <ListItemText>{t('shell.shareWhatsApp')}</ListItemText>
        </MenuItem>
        {'share' in navigator ? (
          <MenuItem onClick={handleMore}>
            <ListItemIcon>
              <ShareReportIcon name="share" />
            </ListItemIcon>
            <ListItemText>{t('shell.shareMore')}</ListItemText>
          </MenuItem>
        ) : null}
        <Divider sx={{ my: 0.5, borderStyle: 'dashed' }} />
        <MenuItem
          onClick={() => {
            setAnchor(null);
            downloadAsPdf(filename);
          }}
        >
          <ListItemIcon>
            <ShareReportIcon name="download" />
          </ListItemIcon>
          <ListItemText>{t('shell.download')}</ListItemText>
        </MenuItem>
      </Menu>
    </>
  );
}

export function SharePhotoDownloadAction({ label, filename }: { label: string; filename: string }) {
  return (
    <Stack direction="row" sx={{ alignItems: 'center' }}>
      <IconButton
        onClick={() => downloadAsPdf(filename)}
        aria-label={label}
        sx={{
          color: 'common.white',
          display: { xs: 'inline-flex', sm: 'none' },
          bgcolor: 'rgba(255,255,255,0.16)',
          '&:hover': { bgcolor: 'rgba(255,255,255,0.28)' },
          '@media print': { display: 'none' },
        }}
      >
        <ShareReportIcon name="download" />
      </IconButton>
      <Button
        size="small"
        color="inherit"
        variant="outlined"
        onClick={() => downloadAsPdf(filename)}
        startIcon={<ShareReportIcon name="download" />}
        sx={{
          borderRadius: 99,
          px: 1.5,
          display: { xs: 'none', sm: 'inline-flex' },
          bgcolor: 'rgba(8,25,42,0.12)',
          borderColor: 'rgba(255,255,255,0.48)',
          '&:hover': {
            bgcolor: 'rgba(255,255,255,0.16)',
            borderColor: 'rgba(255,255,255,0.72)',
          },
          '@media print': { display: 'none' },
        }}
      >
        {label}
      </Button>
    </Stack>
  );
}
