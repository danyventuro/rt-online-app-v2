import type { ReactNode } from 'react';
import type { Breakpoint } from '@mui/material/styles';

import { useNavigate } from 'react-router';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Container from '@mui/material/Container';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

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
    <Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', bgcolor: 'grey.100' }}>
      {/* Header - Primary Blue */}
      <Box sx={{ bgcolor: 'primary.main', boxShadow: 2, position: 'sticky', top: 0, zIndex: 10 }}>
        <Container maxWidth="sm" sx={{ display: 'flex', alignItems: 'center', py: 1.5, px: 2 }}>
          {showBackButton && (
            <Tooltip title="Kembali">
              <IconButton
                onClick={handleBack}
                sx={{
                  color: 'common.white',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.15)' },
                }}
              >
                ←
              </IconButton>
            </Tooltip>
          )}
          <Box sx={{ flexGrow: 1, textAlign: 'center' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: 'common.white' }}>
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)' }}>
                {subtitle}
              </Typography>
            )}
          </Box>
          {showBackButton ? <Box sx={{ width: 48 }} /> : <Box sx={{ width: 48 }} />}
        </Container>
      </Box>

      {/* Content */}
      <Container maxWidth="sm" sx={{ flex: 1, py: 3, px: { xs: 2, sm: 3 } }}>
        <Stack spacing={0}>
          {children}
        </Stack>
      </Container>
    </Box>
  );
}