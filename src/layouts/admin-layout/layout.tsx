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
    <Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', bgcolor: 'common.white' }}>
      {/* Header - Primary Blue */}
      <Box
        sx={{
          bgcolor: 'primary.main',
          px: 2,
          py: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          boxShadow: 2,
          position: 'relative',
          zIndex: 10,
        }}
      >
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
        {showBackButton && <Box sx={{ width: 48 }} />}
        {!showBackButton && <Box sx={{ width: 48 }} />}
      </Box>

      {/* Content */}
      <Container maxWidth="sm" sx={{ flex: 1, py: 3 }}>
        <Stack spacing={0}>
          {children}
        </Stack>
      </Container>
    </Box>
  );
}