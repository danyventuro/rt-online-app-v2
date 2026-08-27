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
import { Iconify } from 'src/shared/ui/iconify';

import { useAdminAuth } from '../hooks/use-admin-auth';

function formatSlugToRtName(slug?: string): string {
  if (!slug) return '';
  const cleaned = slug.replace(/^\/+/, '');
  return cleaned.replace(/-/g, ' ').toUpperCase();
}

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
        bgcolor: '#1a2332',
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
          backgroundPosition: 'center',
          opacity: 0.15,
          pointerEvents: 'none',
        },
        '&::after': {
          content: '""',
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(135deg, rgba(37,99,235,0.9) 0%, rgba(15,23,42,0.85) 100%)',
          pointerEvents: 'none',
        },
      }}
    >
      <Container maxWidth="xs" sx={{ position: 'relative', zIndex: 1 }}>
        <Card sx={{ p: 3, borderRadius: 3, border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 8px 32px rgba(0,0,0,0.2)', bgcolor: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(10px)' }}>
          <Stack spacing={2} component="form" onSubmit={onSubmit}>
            <Box sx={{ textAlign: 'center', mb: 1 }}>
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: 2,
                  bgcolor: '#EFF6FF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mx: 'auto',
                  mb: 1.5,
                }}
              >
                <Iconify icon="solar:shield-check-bold" width={32} sx={{ color: '#2563EB' }} />
              </Box>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A' }}>
                Login Pengurus
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mt: 0.5 }}>
                Kelola RT {rtDisplayName} — pakai No. HP & password pengurus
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
                    <Iconify icon="solar:phone-bold" width={18} sx={{ color: '#94A3B8' }} />
                  </InputAdornment>
                ),
              }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2, fontSize: 14, bgcolor: '#F8FAFC' } }}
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
                    <Iconify icon="solar:lock-password-outline" width={18} sx={{ color: '#94A3B8' }} />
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
                      <Iconify icon={showPw ? 'solar:eye-closed-bold' : 'solar:eye-bold'} width={18} sx={{ color: '#94A3B8' }} />
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2, fontSize: 14, bgcolor: '#F8FAFC' } }}
            />
            {error ? (
              <Typography variant="body2" sx={{ color: '#EF4444', fontSize: 13 }}>
                {error}
              </Typography>
            ) : null}
            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              fullWidth
              sx={{
                bgcolor: '#2563EB',
                py: 1.2,
                borderRadius: 2,
                fontWeight: 600,
                textTransform: 'none',
                '&:hover': { bgcolor: '#1D4ED8' },
              }}
            >
              {loading ? 'Memeriksa...' : 'Login'}
            </Button>
            <Typography variant="caption" sx={{ textAlign: 'center', color: '#64748B' }}>
              Belum punya akun?{' '}
              <Box component="span" sx={{ color: '#2563EB', fontWeight: 600, cursor: 'pointer' }} onClick={() => navigate(slug ? paths.share.bySlug.beranda(slug) : paths.share.root)}>
                Hubungi RT
              </Box>
            </Typography>
          </Stack>
        </Card>
        <Box sx={{ mt: 2, textAlign: 'center' }}>
          <Button
            variant="text"
            size="small"
            onClick={() => navigate(slug ? paths.share.bySlug.beranda(slug) : paths.share.root)}
            startIcon={<Iconify icon="solar:alt-arrow-left-bold" width={14} />}
            sx={{ color: 'rgba(255,255,255,0.8)', textTransform: 'none', '&:hover': { color: 'common.white' } }}
          >
            Kembali ke Beranda
          </Button>
        </Box>
      </Container>
    </Box>
  );
}

export default AdminLoginPage;