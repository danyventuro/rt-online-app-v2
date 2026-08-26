import { useState } from 'react';
import { useParams, useNavigate } from 'react-router';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';

import { useAdminAuth } from '../hooks/use-admin-auth';

export function AdminLoginPage() {
  const { slug } = useParams() as { slug?: string };
  const navigate = useNavigate();
  const { login } = useAdminAuth(slug);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await login(password);
    setLoading(false);
    if (!res.ok) {
      setError(res.message || 'Gagal login');
      return;
    }
    const targetSlug = res.entry?.slug || slug;
    if (targetSlug) navigate(paths.admin.profil(targetSlug), { replace: true });
    else navigate(paths.share.root, { replace: true });
  };

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Card sx={{ p: 3 }}>
        <Stack spacing={2} component="form" onSubmit={onSubmit}>
          <Typography variant="h6">Masuk Pengurus</Typography>
          <Typography variant="body2" color="text.secondary">
            Masukkan password RT untuk {slug ? `/${slug}` : 'RT'} — sama dengan yang dipakai warga di gate.
          </Typography>
          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            fullWidth
            autoFocus
          />
          {error ? (
            <Typography variant="body2" color="error">
              {error}
            </Typography>
          ) : null}
          <Button type="submit" variant="contained" disabled={loading} fullWidth>
            {loading ? 'Memeriksa...' : 'Masuk'}
          </Button>
          <Button variant="text" onClick={() => navigate(slug ? paths.share.bySlug.beranda(slug) : paths.share.root)}>
            Kembali ke Beranda
          </Button>
        </Stack>
      </Card>
      <Box sx={{ mt: 2, textAlign: 'center' }}>
        <Typography variant="caption" color="text.secondary">
          Login admin sementara — pakai password RT yang dibagikan pengurus.
        </Typography>
      </Box>
    </Container>
  );
}

export default AdminLoginPage;
