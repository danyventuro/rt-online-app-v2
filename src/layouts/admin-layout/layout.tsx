import type { ReactNode } from 'react';
import type { Breakpoint } from '@mui/material/styles';

import { useParams, useNavigate } from 'react-router';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import Container from '@mui/material/Container';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';

import { CONFIG } from 'src/shared/config';
import { useAdminAuth } from 'src/module/admin/features/auth/hooks/use-admin-auth';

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
  layoutQuery = 'md',
}: AdminLayoutProps) {
  const { slug } = useParams() as { slug?: string };
  const navigate = useNavigate();
  const { logout } = useAdminAuth(slug);

  const handleBack = () => {
    if (backTo) {
      navigate(backTo);
    } else {
      navigate(-1);
    }
  };

  const handleLogout = () => {
    logout();
    navigate(slug ? paths.share.bySlug.beranda(slug) : paths.share.root);
  };

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'primary.main',
        position: 'relative',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: 0,
          backgroundImage: `url(${CONFIG.assetsDir}/assets/background/header-background.png)`,
          backgroundRepeat: 'no-repeat',
          backgroundSize: 'cover',
          backgroundPosition: 'right bottom',
          transform: 'scaleX(-1)',
          opacity: 0.15,
          pointerEvents: 'none',
        },
      }}
    >
      <Container maxWidth="sm" sx={{ position: 'relative', zIndex: 1, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Stack spacing={0} sx={{ flex: 1, display: 'flex', flexDirection: 'column', py: { xs: 2, md: 4 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            {showBackButton && (
              <Tooltip title="Kembali">
                <IconButton
                  onClick={handleBack}
                  sx={{
                    color: 'common.white',
                    bgcolor: 'rgba(255,255,255,0.12)',
                    minWidth: 40,
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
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
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                  {subtitle}
                </Typography>
              )}
            </Box>
            <Box sx={{ width: 64 }} />
          </Box>

          {children}
        </Stack>

        <Box sx={{ mt: 2, textAlign: 'center', mb: 2 }}>
          <Button variant="text" size="small" onClick={handleLogout} sx={{ color: 'common.white' }}>
            Keluar dari Akun
          </Button>
        </Box>
      </Container>
    </Box>
  );
}