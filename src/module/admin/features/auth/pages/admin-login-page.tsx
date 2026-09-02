import type { Theme } from '@mui/material/styles';

import { useState } from 'react';
import { useParams, useNavigate } from 'react-router';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';

import { paths } from 'src/routes/paths';

import { CONFIG } from 'src/shared/config';
import { Iconify } from 'src/shared/ui/iconify';

import { useAdminAuth } from '../hooks/use-admin-auth';

function formatSlugToRtName(slug?: string): string {
  if (!slug) return '';
  const cleaned = slug.replace(/^\/+/, '');
  return cleaned.replace(/-/g, ' ').toUpperCase();
}

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: 2,
    minHeight: 56,
    bgcolor: 'primary.lighter',
    '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
    '&.Mui-focused .MuiOutlinedInput-notchedOutline': { border: 'none' },
    '&.Mui-error .MuiOutlinedInput-notchedOutline': { border: 'none' },
    // theme menang kalau focus di-style lewat notchedOutline, jadi ring-nya di root
    '&.Mui-focused': { boxShadow: (theme: Theme) => `0 0 0 2px ${theme.palette.primary.main}` },
    '&.Mui-error': { boxShadow: (theme: Theme) => `0 0 0 2px ${theme.palette.error.main}` },
  },
  // keep the field background when the browser autofills
  '& input:-webkit-autofill': { transition: 'background-color 600000s 0s' },
};

export function AdminLoginPage() {
  const { slug } = useParams() as { slug?: string };
  const navigate = useNavigate();
  const { login } = useAdminAuth(slug);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rtDisplayName = formatSlugToRtName(slug);

  const goBack = () => navigate(slug ? paths.share.bySlug.beranda(slug) : paths.share.root);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!phone.trim() || !password.trim()) {
      setError('No. HP dan Password wajib diisi.');
      return;
    }
    setLoading(true);
    const res = await login(phone, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.message || 'Gagal login');
      return;
    }
    const targetSlug = res.entry?.slug || slug;
    // Kembalikan ke halaman yang diminta (returnTo) setelah login ulang (mis. pembayaran paket).
    const returnTo = new URLSearchParams(window.location.search).get('returnTo');
    if (returnTo && returnTo.startsWith('/' + (targetSlug || slug))) {
      navigate(returnTo, { replace: true });
      return;
    }
    if (targetSlug) navigate(paths.admin.home(targetSlug), { replace: true });
    else navigate(paths.share.root, { replace: true });
  };

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        p: 2,
        backgroundImage: `url(${CONFIG.assetsDir}/assets/background/header-background.png)`,
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'center',
        backgroundSize: 'cover',
      }}
    >
      <IconButton
        onClick={goBack}
        aria-label="Kembali ke beranda"
        sx={{
          position: 'absolute',
          top: 'calc(16px + env(safe-area-inset-top))',
          left: 16,
          zIndex: 2,
          width: 44,
          height: 44,
          color: 'common.white',
          bgcolor: 'rgba(0,0,0,0.28)',
          backdropFilter: 'blur(4px)',
          '&:hover': { bgcolor: 'rgba(0,0,0,0.40)' },
        }}
      >
        <Iconify icon="solar:alt-arrow-left-linear" width={22} />
      </IconButton>

      <Container maxWidth="xs" sx={{ position: 'relative', zIndex: 1 }}>
        <Card sx={{ p: 3, borderRadius: 3, boxShadow: '0 8px 32px rgba(0,0,0,0.2)', bgcolor: 'common.white' }}>
          <Stack spacing={2} component="form" onSubmit={onSubmit}>
            <Box sx={{ textAlign: 'center', mb: 1 }}>
              <Box
                component="img"
                alt="RT Online"
                src={`${CONFIG.assetsDir}/logo/rtonline-logo.png`}
                sx={{ width: 200, maxWidth: '100%', height: 'auto', objectFit: 'contain', mx: 'auto', mb: 2 }}
              />
              <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary' }}>
                Login Pengurus
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.5 }}>
                {rtDisplayName}
              </Typography>
            </Box>

            <TextField
              placeholder="No. HP"
              inputProps={{ inputMode: 'numeric', 'aria-label': 'No. HP' }}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              fullWidth
              type="tel"
              autoComplete="tel"
              error={Boolean(error)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Iconify icon="solar:phone-bold" width={18} sx={{ color: 'text.disabled' }} />
                  </InputAdornment>
                ),
              }}
              sx={fieldSx}
            />
            <TextField
              placeholder="Password"
              inputProps={{ 'aria-label': 'Password' }}
              type={showPw ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              fullWidth
              autoComplete="current-password"
              error={Boolean(error)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Iconify icon="solar:lock-password-outline" width={18} sx={{ color: 'text.disabled' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() => setShowPw((v) => !v)}
                      edge="end"
                      aria-label={showPw ? 'Sembunyikan password' : 'Tampilkan password'}
                    >
                      <Iconify icon={showPw ? 'solar:eye-closed-bold' : 'solar:eye-bold'} width={18} sx={{ color: 'text.disabled' }} />
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={fieldSx}
            />
            {error ? (
              <Alert severity="error" role="alert" sx={{ py: 0.5, fontSize: 13, borderRadius: 2 }}>
                {error}
              </Alert>
            ) : null}
            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              fullWidth
              sx={{
                bgcolor: 'primary.main',
                minHeight: 56,
                borderRadius: 2,
                fontWeight: 600,
                fontSize: 15,
                textTransform: 'none',
                boxShadow: 'none',
                '&:hover': { bgcolor: 'primary.dark', boxShadow: 'none' },
              }}
            >
              {loading ? 'Memeriksa...' : 'Login'}
            </Button>
            <Typography variant="caption" sx={{ textAlign: 'center', color: 'text.secondary' }}>
              Belum punya akun?{' '}
              <Link
                component="button"
                type="button"
                onClick={goBack}
                sx={{ color: 'primary.main', fontWeight: 600, fontSize: 'inherit', verticalAlign: 'baseline' }}
              >
                Hubungi RT
              </Link>
            </Typography>
          </Stack>
        </Card>
      </Container>
    </Box>
  );
}

export default AdminLoginPage;