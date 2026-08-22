import type { ReactNode } from 'react';
import type { ShareRt } from '../types';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { CONFIG } from 'src/shared/config';

import { downloadAsPdf } from '../utils';
import { ShareReportIcon } from './share-report-icon';

// ----------------------------------------------------------------------

type SharePhotoHeaderProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  leadingAction?: ReactNode;
  action?: ReactNode;
  controls?: ReactNode;
  /** Foto latar — default foto perumahan; halaman detail peraturan memakai fotonya sendiri. */
  image?: string;
};

export function SharePhotoHeader({
  title,
  subtitle,
  leadingAction,
  action,
  controls,
  image = `${CONFIG.assetsDir}/assets/background/perumahan.jpg`,
}: SharePhotoHeaderProps) {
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
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("${image.replace(/["\\\\]/g, '\\$&')}")`,
          backgroundSize: 'cover',
          backgroundPosition: { xs: '54% center', sm: 'center' },
        }}
      />
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(90deg, rgba(8,25,42,0.72) 0%, rgba(8,25,42,0.42) 45%, rgba(8,25,42,0.12) 100%), linear-gradient(180deg, rgba(0,0,0,0.22) 0%, transparent 55%, rgba(0,0,0,0.28) 100%)',
        }}
      />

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
