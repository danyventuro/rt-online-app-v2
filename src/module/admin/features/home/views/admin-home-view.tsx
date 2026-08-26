import { useParams, useNavigate, Link as RouterLink } from 'react-router';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Container from '@mui/material/Container';

import { paths } from 'src/routes/paths';

import { useAdminAuth } from '../../auth/hooks/use-admin-auth';

export function AdminHomeView() {
  const { slug } = useParams() as { slug?: string };
  const navigate = useNavigate();
  const { entry, logout } = useAdminAuth(slug);

  const sheetId = entry?.sheetId || '';
  const sheetLink = sheetId ? `https://docs.google.com/spreadsheets/d/${sheetId}` : null;

  return (
    <Container maxWidth="sm" sx={{ py: 3 }}>
      <Stack spacing={2}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Button onClick={() => navigate(slug ? paths.share.bySlug.beranda(slug) : paths.share.root)}>{'←'}</Button>
          <Typography variant="h6" sx={{ flexGrow: 1, textAlign: 'center' }}>
            Kelola RT
          </Typography>
          <Box sx={{ width: 64 }} />
        </Box>

        <Card sx={{ p: 2 }}>
          <Typography variant="subtitle1" fontWeight={700}>
            {entry?.nama || 'RT'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {entry?.alamat || 'Alamat belum diatur'}
          </Typography>
          {sheetId ? (
            <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="caption" sx={{ bgcolor: 'background.neutral', px: 1, py: 0.5, borderRadius: 1 }}>
                SHEET {sheetId.slice(0, 12)}...
              </Typography>
              {sheetLink ? (
                <Button size="small" onClick={() => window.open(sheetLink, '_blank')}>
                  Buka
                </Button>
              ) : null}
            </Box>
          ) : (
            <Typography variant="caption" color="text.secondary">
              Sheet belum terhubung
            </Typography>
          )}
        </Card>

        <Card sx={{ p: 1 }}>
          <Stack spacing={0.5}>
            <Button
              component={RouterLink}
              to={slug ? paths.admin.profil(slug) : '#'}
              sx={{ justifyContent: 'space-between' }}
              endIcon={<span>›</span>}
            >
              <Box sx={{ textAlign: 'left' }}>
                <Typography variant="subtitle2">Profil RT</Typography>
                <Typography variant="caption" color="text.secondary">
                  Nama, alamat, dan foto latar RT
                </Typography>
              </Box>
            </Button>
            <Box sx={{ px: 2, py: 1, opacity: 0.5 }}>
              <Typography variant="subtitle2">Sambungkan WhatsApp</Typography>
              <Typography variant="caption" color="text.secondary">
                Hubungkan WhatsApp RT via QR (segera di RO-1923)
              </Typography>
            </Box>
            <Box sx={{ px: 2, py: 1, opacity: 0.5 }}>
              <Typography variant="subtitle2">Paket</Typography>
              <Typography variant="caption" color="text.secondary">
                Auto Payment Rp 5.000 & Chatbot WA Rp 15.000 (segera)
              </Typography>
            </Box>
          </Stack>
        </Card>

        <Card sx={{ p: 2, bgcolor: 'background.neutral' }}>
          <Typography variant="caption" color="text.secondary">
            PAKET AKTIF — Free
          </Typography>
          <Typography variant="body2" sx={{ mt: 1 }}>
            Kelola data di Google Sheets — Catat keuangan di spreadsheet RT sendiri, tersinkron otomatis tiap menit.
          </Typography>
          <Typography variant="body2" sx={{ mt: 1 }}>
            Halaman transparansi publik — Jamaah bisa melihat saldo, arus kas, daftar warga.
          </Typography>
        </Card>

        <Button
          color="error"
          onClick={() => {
            logout();
            navigate(slug ? paths.share.bySlug.beranda(slug) : paths.share.root);
          }}
        >
          Keluar dari Akun
        </Button>
      </Stack>
    </Container>
  );
}
