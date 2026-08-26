import { useState } from 'react';
import { useParams, useNavigate } from 'react-router';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';

import { paths } from 'src/routes/paths';

import { CONFIG } from 'src/shared/config';

import { useAdminAuth } from '../hooks/use-admin-auth';

export function AdminLoginPage() {
  const { slug } = useParams() as { slug?: string };
  const navigate = useNavigate();
  const { login } = useAdminAuth(slug);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        bgcolor: 'primary.main',
        position: 'relative',
        overflow: 'hidden',
        p: 2,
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
      <Container maxWidth="xs" sx={{ position: 'relative', zIndex: 1 }}>
        <Card sx={{ p: 3, borderRadius: 3, boxShadow: 8 }}>
          <Stack spacing={2} component="form" onSubmit={onSubmit}>
            <Box sx={{ textAlign: 'center', mb: 1 }}>
              <Box
                component="img"
                alt="RT Online"
                src={`${CONFIG.assetsDir}/logo/rtonline-logo.png`}
                sx={{ height: 32, mx: 'auto', display: 'block' }}
              />
              <Typography variant="h6" sx={{ mt: 1.5, fontWeight: 700 }}>
                Login Pengurus
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Kelola RT {slug ? `/${slug}` : ''} — pakai No. HP & password pengurus
              </Typography>
            </Box>

            <TextField
              label="No. HP"
              placeholder="No. HP"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              fullWidth
              size="small"
              type="tel"
              inputProps={{ 'aria-label': 'No. HP' }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Box component="span" sx={{ fontSize: 18 }} aria-hidden>
                      📞
                    </Box>
                  </InputAdornment>
                ),
              }}
              sx={{ bgcolor: 'background.neutral', borderRadius: 1 }}
            />
            <TextField
              label="Password"
              placeholder="Password"
              type={showPw ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              fullWidth
              size="small"
              inputProps={{ 'aria-label': 'Password' }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Box component="span" sx={{ fontSize: 18 }} aria-hidden>
                      🔒
                    </Box>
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
                      <Box component="span" sx={{ fontSize: 16 }} aria-hidden>
                        {showPw ? '🙈' : '👁️'}
                      </Box>
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{ bgcolor: 'background.neutral', borderRadius: 1 }}
            />
            {error ? (
              <Typography variant="body2" color="error">
                {error}
              </Typography>
            ) : null}
            <Button type="submit" variant="contained" disabled={loading} fullWidth sx={{ bgcolor: 'primary.main', py: 1.2 }}>
              {loading ? 'Memeriksa...' : 'Login'}
            </Button>
            <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
              Belum punya akun?{' '}
              <Box component="span" sx={{ color: 'primary.main', fontWeight: 600, cursor: 'pointer' }} onClick={() => navigate(slug ? paths.share.bySlug.beranda(slug) : paths.share.root)}>
                Hubungi RT
              </Box>
            </Typography>
          </Stack>
        </Card>
        <Box sx={{ mt: 2, textAlign: 'center' }}>
          <Button variant="text" size="small" onClick={() => navigate(slug ? paths.share.bySlug.beranda(slug) : paths.share.root)} sx={{ color: 'common.white' }}>
            Kembali ke Beranda
          </Button>
        </Box>
      </Container>
      <Button
        onClick={() => navigate(-1)}
        sx={{
          position: 'absolute',
          top: 16,
          left: 16,
          color: 'common.white',
          bgcolor: 'rgba(255,255,255,0.12)',
          minWidth: 40,
          width: 40,
          height: 40,
          borderRadius: '50%',
          zIndex: 2,
        }}
      >
        ←
      </Button>
    </Box>
  );
}

export default AdminLoginPage;
