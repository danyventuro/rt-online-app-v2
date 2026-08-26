import type { ReactNode } from 'react';
import type { Breakpoint } from '@mui/material/styles';

import { useNavigate } from 'react-router';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Container from '@mui/material/Container';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/shared/ui/iconify';

export type AdminLayoutProps = {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  showBackButton?: boolean;
  backTo?: string;
  layoutQuery?: Breakpoint;
};

export function AdminLayout({
  children,
  title = 'Kelola RT',
  subtitle,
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
    <Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', bgcolor: '#F8FAFC' }}>
      {/* Header */}
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          bgcolor: '#2563EB',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        <Container
          maxWidth={false}
          sx={{
            maxWidth: { xs: '100%', md: '960px' },
            mx: 'auto',
            display: 'flex',
            alignItems: 'center',
            height: { xs: '56px', md: '64px' },
            px: { xs: 2, md: 3 },
          }}
        >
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
                  mr: 1,
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.12)' },
                  '&:active': { bgcolor: 'rgba(255,255,255,0.18)' },
                }}
              >
                <Iconify icon="solar:alt-arrow-left-bold" width={22} />
              </IconButton>
            </Tooltip>
          )}

          <Box sx={{ flexGrow: 1, textAlign: 'center' }}>
            <Typography
              variant="h6"
              sx={{
                fontWeight: 700,
                color: 'common.white',
                fontSize: { xs: 16, md: 18 },
                lineHeight: 1.3,
              }}
            >
              {title}
            </Typography>
          </Box>

          {showBackButton ? <Box sx={{ width: 44 }} /> : <Box sx={{ width: 44 }} />}
        </Container>
      </Box>

      {/* Content */}
      <Box
        component="main"
        sx={{
          flex: 1,
          py: { xs: 2, md: 3 },
          px: { xs: 2, md: 3 },
        }}
      >
        <Container
          maxWidth={false}
          sx={{
            maxWidth: { xs: '100%', md: '960px' },
            mx: 'auto',
          }}
        >
          <Stack spacing={0}>
            {children}
          </Stack>
        </Container>
      </Box>
    </Box>
  );
}