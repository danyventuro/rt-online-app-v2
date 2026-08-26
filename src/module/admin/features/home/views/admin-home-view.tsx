import { useState } from 'react';
import { useParams, useNavigate } from 'react-router';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { paths } from 'src/routes/paths';

import { Iconify } from 'src/shared/ui/iconify';

import { useAdminAuth } from '../../auth/hooks/use-admin-auth';

export function AdminHomeView() {
  const { slug } = useParams() as { slug?: string };
  const navigate = useNavigate();
  const { entry, logout } = useAdminAuth(slug);
  const [logoutDialog, setLogoutDialog] = useState(false);

  const sheetId = entry?.sheetId || '';
  const sheetLink = sheetId ? `https://docs.google.com/spreadsheets/d/${sheetId}` : null;

  const handleLogout = () => {
    logout();
    navigate(slug ? paths.share.bySlug.beranda(slug) : paths.share.root);
  };

  const menuItems = [
    {
      icon: 'solar:bed-bold',
      title: 'Profil RT',
      description: 'Nama, alamat, dan foto latar RT',
      href: slug ? paths.admin.profil(slug) : '#',
    },
    {
      icon: 'solar:smartphone-2-bold',
      title: 'WhatsApp',
      description: entry?.waAdmin ? `${entry.waAdmin} — Terhubung` : 'Hubungkan WhatsApp RT via QR atau kode pairing',
      href: slug ? paths.admin.whatsapp(slug) : '#',
      badge: entry?.waAdmin ? 'Terhubung' : null,
    },
    {
      icon: 'solar:wad-of-money-bold',
      title: 'Paket',
      description: 'Kelola layanan tambahan dan langganan RT',
      href: slug ? paths.admin.paket(slug) : '#',
      badge: 'Free',
    },
    {
      icon: 'solar:file-text-bold',
      title: 'Peraturan Warga',
      description: 'Kelola peraturan & tata tertib warga',
      href: slug ? paths.admin.peraturan(slug) : '#',
    },
  ];

  return (
    <>
      <Stack spacing={3}>
        {/* Hero Card */}
        <Card
          sx={{
            bgcolor: '#2563EB',
            color: 'common.white',
            borderRadius: 3,
            overflow: 'hidden',
          }}
        >
          <Box sx={{ p: 3 }}>
            <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5 }}>
              {entry?.nama || 'RT'}
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.85)', mb: 2 }}>
              {entry?.alamat || 'Alamat belum diatur'}
            </Typography>

            {sheetId && (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  bgcolor: 'rgba(255,255,255,0.12)',
                  borderRadius: 2,
                  p: 1.5,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                  <Iconify icon="solar:file-text-bold" width={20} sx={{ color: 'rgba(255,255,255,0.8)', flexShrink: 0 }} />
                  <Typography
                    variant="caption"
                    sx={{
                      color: 'rgba(255,255,255,0.8)',
                      fontFamily: 'monospace',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {sheetId}
                  </Typography>
                </Box>
                {sheetLink && (
                  <Button
                    size="small"
                    onClick={() => window.open(sheetLink, '_blank')}
                    startIcon={<Iconify icon="solar:export-bold" width={14} />}
                    sx={{
                      color: 'common.white',
                      bgcolor: 'rgba(255,255,255,0.12)',
                      borderRadius: 1.5,
                      textTransform: 'none',
                      fontSize: 12,
                      flexShrink: 0,
                      ml: 1,
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.18)' },
                    }}
                  >
                    Buka
                  </Button>
                )}
              </Box>
            )}
          </Box>
        </Card>

        {/* Management Menu */}
        <Card
          sx={{
            bgcolor: 'common.white',
            borderRadius: 3,
            border: '1px solid',
            borderColor: 'grey.200',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            overflow: 'hidden',
          }}
        >
          <Stack spacing={0}>
            {menuItems.map((item, index) => (
              <Box
                key={item.title}
                component="button"
                onClick={() => navigate(item.href)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  p: 2,
                  width: '100%',
                  textAlign: 'left',
                  bgcolor: 'transparent',
                  border: 'none',
                  borderBottom: index < menuItems.length - 1 ? '1px solid' : 'none',
                  borderColor: 'grey.100',
                  cursor: 'pointer',
                  transition: 'background-color 0.15s',
                  '&:hover': { bgcolor: 'grey.50' },
                  '&:active': { bgcolor: 'grey.100' },
                }}
              >
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    bgcolor: '#EFF6FF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Iconify icon={item.icon as any} width={22} sx={{ color: '#2563EB' }} />
                </Box>
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#0F172A' }}>
                      {item.title}
                    </Typography>
                    {item.badge && (
                      <Box
                        sx={{
                          px: 1,
                          py: 0.25,
                          borderRadius: 1,
                          bgcolor: item.badge === 'Terhubung' ? '#F0FDF4' : '#EFF6FF',
                          color: item.badge === 'Terhubung' ? '#16A34A' : '#2563EB',
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      >
                        {item.badge}
                      </Box>
                    )}
                  </Box>
                  <Typography variant="caption" sx={{ color: '#64748B', display: 'block' }}>
                    {item.description}
                  </Typography>
                </Box>
                <Iconify icon="solar:alt-arrow-right-bold" width={18} sx={{ color: '#CBD5E1', flexShrink: 0 }} />
              </Box>
            ))}
          </Stack>
        </Card>

        {/* Active Package Card */}
        <Card
          sx={{
            bgcolor: 'common.white',
            borderRadius: 3,
            border: '1px solid',
            borderColor: 'grey.200',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            overflow: 'hidden',
          }}
        >
          <Box sx={{ p: 2.5, borderBottom: '1px solid', borderColor: 'grey.100' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#0F172A' }}>
                Paket Aktif
              </Typography>
              <Box
                sx={{
                  px: 1.5,
                  py: 0.5,
                  borderRadius: 1,
                  bgcolor: '#EFF6FF',
                  color: '#2563EB',
                  fontSize: 11,
                  fontWeight: 600,
                }}
              >
                Free
              </Box>
            </Box>
          </Box>
          <Box sx={{ p: 2.5 }}>
            <Stack spacing={1.5}>
              <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                <Box sx={{ width: 20, height: 20, borderRadius: '50%', bgcolor: '#F0FDF4', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, mt: 0.25 }}>
                  <Iconify icon="solar:check-circle-bold" width={14} sx={{ color: '#16A34A' }} />
                </Box>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 500, color: '#0F172A' }}>
                    Kelola data di Google Sheets
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#64748B' }}>
                    Catat keuangan di spreadsheet RT sendiri, tersinkron otomatis tiap menit.
                  </Typography>
                </Box>
              </Box>
              <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                <Box sx={{ width: 20, height: 20, borderRadius: '50%', bgcolor: '#F0FDF4', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, mt: 0.25 }}>
                  <Iconify icon="solar:check-circle-bold" width={14} sx={{ color: '#16A34A' }} />
                </Box>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 500, color: '#0F172A' }}>
                    Halaman transparansi publik
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#64748B' }}>
                    Warga dapat melihat saldo, arus kas, daftar program, dan informasi RT.
                  </Typography>
                </Box>
              </Box>
            </Stack>
          </Box>

          <Box
            component="button"
            onClick={() => navigate(slug ? paths.admin.paket(slug) : '#')}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              p: 2.5,
              borderTop: '1px solid',
              borderColor: 'grey.100',
              bgcolor: '#EFF6FF',
              border: 'none',
              cursor: 'pointer',
              transition: 'background-color 0.15s',
              '&:hover': { bgcolor: '#DBEAFE' },
            }}
          >
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#2563EB' }}>
                Tingkatkan paket
              </Typography>
              <Typography variant="caption" sx={{ color: '#3B82F6' }}>
                Lihat pilihan paket dan harganya
              </Typography>
            </Box>
            <Iconify icon="solar:export-bold" width={18} sx={{ color: '#2563EB' }} />
          </Box>
        </Card>

        {/* Logout Button */}
        <Button
          fullWidth
          onClick={() => setLogoutDialog(true)}
          startIcon={<Iconify icon="solar:import-bold" width={18} />}
          sx={{
            bgcolor: '#FEF2F2',
            color: '#EF4444',
            borderRadius: 2,
            py: 1.5,
            fontWeight: 600,
            textTransform: 'none',
            '&:hover': { bgcolor: '#FEE2E2' },
          }}
        >
          Keluar dari Akun
        </Button>
      </Stack>

      {/* Logout Confirmation Dialog */}
      <Dialog open={logoutDialog} onClose={() => setLogoutDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>
          Keluar dari akun?
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Anda akan keluar dari panel admin dan kembali ke halaman utama.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setLogoutDialog(false)} sx={{ textTransform: 'none' }}>
            Batal
          </Button>
          <Button
            variant="contained"
            onClick={handleLogout}
            sx={{ bgcolor: '#EF4444', textTransform: 'none', '&:hover': { bgcolor: '#DC2626' } }}
          >
            Keluar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}