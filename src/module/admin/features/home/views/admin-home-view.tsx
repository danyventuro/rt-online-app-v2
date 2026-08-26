import { useParams, useNavigate } from 'react-router';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';

import { useAdminAuth } from '../../auth/hooks/use-admin-auth';

export function AdminHomeView() {
  const { slug } = useParams() as { slug?: string };
  const navigate = useNavigate();
  const { entry, logout } = useAdminAuth(slug);

  const sheetId = entry?.sheetId || '';
  const sheetLink = sheetId ? `https://docs.google.com/spreadsheets/d/${sheetId}` : null;

  const handleLogout = () => {
    logout();
    navigate(slug ? paths.share.bySlug.beranda(slug) : paths.share.root);
  };

  return (
    <Stack spacing={2}>
      <Card sx={{ p: 2, border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}>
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

      <Card sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none', overflow: 'hidden' }}>
        <Stack spacing={0}>
          <Button
            component={RouterLink}
            href={slug ? paths.admin.profil(slug) : '#'}
            sx={{ justifyContent: 'space-between', borderBottom: '1px solid', borderColor: 'divider', borderRadius: 0, px: 2, py: 1.5 }}
            endIcon={<span>›</span>}
          >
            <Box sx={{ textAlign: 'left' }}>
              <Typography variant="subtitle2">Profil RT</Typography>
              <Typography variant="caption" color="text.secondary">
                Nama, alamat, dan foto latar RT
              </Typography>
            </Box>
          </Button>
          <Button
            component={RouterLink}
            href={slug ? paths.admin.whatsapp(slug) : '#'}
            sx={{ justifyContent: 'space-between', borderBottom: '1px solid', borderColor: 'divider', borderRadius: 0, px: 2, py: 1.5 }}
            endIcon={<span>›</span>}
          >
            <Box sx={{ textAlign: 'left' }}>
              <Typography variant="subtitle2">Sambungkan WhatsApp</Typography>
              <Typography variant="caption" color="text.secondary">
                Hubungkan WhatsApp RT via QR atau kode pairing
              </Typography>
            </Box>
          </Button>
          <Button
            component={RouterLink}
            href={slug ? paths.admin.paket(slug) : '#'}
            sx={{ justifyContent: 'space-between', borderBottom: '1px solid', borderColor: 'divider', borderRadius: 0, px: 2, py: 1.5 }}
            endIcon={<span>›</span>}
          >
            <Box sx={{ textAlign: 'left' }}>
              <Typography variant="subtitle2">Paket</Typography>
              <Typography variant="caption" color="text.secondary">
                Auto Payment Rp 5.000 & Chatbot WA Rp 15.000
              </Typography>
            </Box>
          </Button>
          <Button
            component={RouterLink}
            href={slug ? paths.admin.peraturan(slug) : '#'}
            sx={{ justifyContent: 'space-between', borderRadius: 0, px: 2, py: 1.5 }}
            endIcon={<span>›</span>}
          >
            <Box sx={{ textAlign: 'left' }}>
              <Typography variant="subtitle2">Peraturan Warga</Typography>
              <Typography variant="caption" color="text.secondary">
                Kelola peraturan & tata tertib warga
              </Typography>
            </Box>
          </Button>
        </Stack>
      </Card>

      <Card sx={{ p: 2, bgcolor: 'grey.50', border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}>
        <Stack spacing={1}>
          <Typography variant="caption" color="text.secondary">
            PAKET AKTIF — Free
          </Typography>
          <Typography variant="body2">Kelola data di Google Sheets — Catat keuangan di spreadsheet RT sendiri, tersinkron otomatis tiap menit.</Typography>
          <Typography variant="body2">Halaman transparansi publik — Jamaah bisa melihat saldo, arus kas, daftar warga.</Typography>
          <Button
            component={RouterLink}
            href={slug ? paths.admin.paket(slug) : '#'}
            size="small"
            endIcon={<span>↗</span>}
            sx={{ alignSelf: 'flex-start', mt: 1 }}
          >
            Tingkatkan paket
          </Button>
        </Stack>
      </Card>

      <Button
        variant="contained"
        fullWidth
        onClick={handleLogout}
        sx={{
          bgcolor: 'primary.main',
          color: 'common.white',
          py: 1.2,
          '&:hover': { bgcolor: 'primary.dark' },
        }}
      >
        Keluar dari Akun
      </Button>
    </Stack>
  );
}

import { RouterLink } from 'src/routes/components';