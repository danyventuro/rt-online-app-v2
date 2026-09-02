import type { ReactNode } from 'react';

import { useNavigate } from 'react-router';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/shared/ui/iconify';

export type AdminLayoutProps = {
  children: ReactNode;
  title?: string;
  showBackButton?: boolean;
  backTo?: string;
};

export function AdminLayout({
  children,
  title = 'Kelola RT',
  showBackButton = false,
  backTo,
}: AdminLayoutProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (backTo) {
      navigate(backTo);
    } else {
      navigate(-1);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        bgcolor: 'background.neutral',
      }}
    >
      <Box
        sx={{
          width: '100%',
          maxWidth: 460,
          minHeight: '100dvh',
          mx: 'auto',
          bgcolor: 'background.neutral',
          boxShadow: {
            xs: 'none',
            sm: '-6px 0 18px rgba(15,23,42,0.035), 6px 0 18px rgba(15,23,42,0.035)',
          },
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <Box
          component="header"
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: 20,
            width: '100%',
            minHeight: 56,
            bgcolor: 'primary.main',
            borderBottomLeftRadius: 16,
            borderBottomRightRadius: 16,
            boxShadow: '0 1px 3px rgba(15,23,42,0.08)',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              height: 56,
              px: 2,
            }}
          >
            {/* slot kiri & kanan sama-sama 44px supaya judul benar-benar center */}
            <Box sx={{ width: 44, flexShrink: 0 }}>
              {showBackButton && (
                <Tooltip title="Kembali">
                  <IconButton
                    onClick={handleBack}
                    aria-label="Kembali"
                    sx={{
                      color: 'common.white',
                      width: 44,
                      height: 44,
                      borderRadius: 2,
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.12)' },
                      '&:active': { bgcolor: 'rgba(255,255,255,0.18)' },
                    }}
                  >
                    <Iconify icon="solar:alt-arrow-left-linear" width={22} />
                  </IconButton>
                </Tooltip>
              )}
            </Box>

            <Box sx={{ flexGrow: 1, minWidth: 0, textAlign: 'center' }}>
              <Typography
                variant="subtitle1"
                sx={{
                  fontWeight: 700,
                  color: 'common.white',
                  fontSize: 16,
                  lineHeight: 1.3,
                }}
              >
                {title}
              </Typography>
            </Box>

            <Box sx={{ width: 44, flexShrink: 0 }} />
          </Box>
        </Box>

        {/* Content */}
        <Box
          component="main"
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            pt: 2,
            pb: 'calc(16px + env(safe-area-inset-bottom))',
            px: 2,
          }}
        >
          <Stack spacing={0}>
            {children}
          </Stack>
        </Box>
      </Box>
    </Box>
  );
}