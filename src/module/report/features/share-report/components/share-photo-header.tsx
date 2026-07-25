import type { ReactNode } from 'react';
import type { ShareRt } from '../types';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { CONFIG } from 'src/shared/config';

import { ShareReportIcon } from './share-report-icon';

// ----------------------------------------------------------------------

type SharePhotoHeaderProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  controls?: ReactNode;
};

export function SharePhotoHeader({ title, subtitle, action, controls }: SharePhotoHeaderProps) {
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
          backgroundImage: `url(${CONFIG.assetsDir}/assets/background/perumahan.jpg)`,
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
        sx={{ position: 'relative', pt: { xs: 2.5, sm: 3 }, pb: { xs: 11, sm: 13, md: 15 } }}
      >
        <Stack
          direction="row"
          sx={{ gap: 2, alignItems: 'flex-start', justifyContent: 'space-between' }}
        >
          <Box sx={{ minWidth: 0 }}>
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

export function formatShareRtIdentity(rt: ShareRt | null | undefined): string | null {
  if (!rt) return null;
  if (rt.address && rt.housingName) return `${rt.address} - ${rt.housingName}`;
  return rt.name;
}

export function SharePhotoPrintAction({ label }: { label: string }) {
  return (
    <Stack direction="row" sx={{ alignItems: 'center' }}>
      <IconButton
        onClick={() => window.print()}
        aria-label={label}
        sx={{
          color: 'common.white',
          display: { xs: 'inline-flex', sm: 'none' },
          bgcolor: 'rgba(255,255,255,0.16)',
          '&:hover': { bgcolor: 'rgba(255,255,255,0.28)' },
          '@media print': { display: 'none' },
        }}
      >
        <ShareReportIcon name="printer-minimalistic" />
      </IconButton>
      <Button
        size="small"
        color="inherit"
        variant="outlined"
        onClick={() => window.print()}
        startIcon={<ShareReportIcon name="printer-minimalistic" />}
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
