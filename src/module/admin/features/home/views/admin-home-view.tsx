import type { Theme } from '@mui/material/styles';

import { useState } from 'react';
import { useParams, useNavigate } from 'react-router';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import { alpha } from '@mui/material/styles';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { paths } from 'src/routes/paths';

import { Iconify } from 'src/shared/ui/iconify';

import { useAdminAuth } from '../../auth/hooks/use-admin-auth';
import { usePaketProfile } from '../../paket/hooks/use-paket-profile';

export function AdminHomeView() {
  const { slug } = useParams() as { slug?: string };
  const navigate = useNavigate();
  const { entry, logout } = useAdminAuth(slug);
  const { loading: profileLoading, status: subStatus } = usePaketProfile(slug);
  const [logoutDialog, setLogoutDialog] = useState(false);

  const sheetId = entry?.sheetId || '';
  const sheetLink = sheetId ? `https://docs.google.com/spreadsheets/d/${sheetId}` : null;

  const handleLogout = () => {
    logout();
    navigate(slug ? paths.share.bySlug.beranda(slug) : paths.share.root);
  };

  const menuItems = [
    {
      icon: 'solar:users-group-rounded-bold',
      title: 'Profil RT',
      description: 'Nama, alamat, dan foto latar RT',
      href: slug ? paths.admin.profil(slug) : '#',
    },
    {
      icon: 'solar:smartphone-2-bold',
      title: 'WhatsApp',
      description: entry?.noHubung
        ? `+${entry.noHubung}`
        : 'Hubungkan WhatsApp RT via QR atau kode pairing',
      href: slug ? paths.admin.whatsapp(slug) : '#',
      badge: entry?.noHubung ? 'Terhubung' : null,
    },
    {
      icon: 'solar:file-text-bold',
      title: 'Peraturan Warga',
      description: 'Kelola peraturan & tata tertib warga',
      href: slug ? paths.admin.peraturan(slug) : '#',
    },
    // HIDE SEMENTARA: Info Warga
    // {
    //   icon: 'solar:info-circle-bold',
    //   title: 'Info Warga',
    //   description: 'Kelola informasi & kegiatan RT',
    //   href: slug ? paths.admin.infoWarga(slug) : '#',
    // },
  ];

  return (
    <>
      <Stack spacing={3}>
        {/* Hero Card */}
        <Card
          sx={{
            bgcolor: 'primary.main',
            color: 'common.white',
            borderRadius: 2,
            overflow: 'hidden',
          }}
        >
          <Box sx={{ p: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.25 }}>
              {entry?.nama || 'RT'}
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', display: 'block', mb: 1.5 }}>
              {entry?.alamat || 'Alamat belum diatur'}
            </Typography>

            {sheetId && (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  bgcolor: 'rgba(0,0,0,0.18)',
                  borderRadius: 1.5,
                  py: 0.75,
                  px: 1.25,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                  <Iconify icon="solar:bill-list-bold" width={18} sx={{ color: 'rgba(255,255,255,0.8)', flexShrink: 0 }} />
                  <Typography
                    variant="caption"
                    sx={{
                      color: 'rgba(255,255,255,0.8)',
                      fontWeight: 700,
                      fontSize: 11,
                      letterSpacing: '0.08em',
                      flexShrink: 0,
                    }}
                  >
                    SHEET
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: 'common.white',
                      fontFamily: 'monospace',
                      fontSize: 12,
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
                    onClick={() => window.open(sheetLink, '_blank', 'noopener,noreferrer')}
                    endIcon={<Iconify icon="eva:external-link-fill" width={14} />}
                    sx={{
                      color: 'common.white',
                      borderRadius: 1,
                      textTransform: 'none',
                      fontSize: 13,
                      fontWeight: 600,
                      minHeight: 32,
                      px: 1,
                      flexShrink: 0,
                      ml: 1,
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.16)' },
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
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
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
                  gap: 1.5,
                  p: '12px 16px',
                  minHeight: 64,
                  width: '100%',
                  textAlign: 'left',
                  font: 'inherit',
                  bgcolor: 'transparent',
                  border: 'none',
                  borderBottom: index < menuItems.length - 1 ? '1px solid' : 'none',
                  borderColor: 'divider',
                  cursor: 'pointer',
                  transition: 'background-color 0.15s',
                  '&:hover': { bgcolor: 'action.hover' },
                  '&:active': { bgcolor: 'divider' },
                  '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
                }}
              >
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 1.5,
                    bgcolor: 'primary.lighter',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Iconify icon={item.icon as any} width={20} sx={{ color: 'primary.main' }} />
                </Box>
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                      {item.title}
                    </Typography>
                    {item.badge && (
                      <Box
                        sx={{
                          px: 1,
                          py: 0.25,
                          borderRadius: 1,
                          bgcolor: item.badge === 'Terhubung' ? 'success.lighter' : 'primary.lighter',
                          color: item.badge === 'Terhubung' ? 'success.main' : 'primary.main',
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      >
                        {item.badge}
                      </Box>
                    )}
                  </Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                    {item.description}
                  </Typography>
                </Box>
                <Iconify icon="solar:alt-arrow-right-linear" width={18} sx={{ color: 'text.disabled', flexShrink: 0 }} />
              </Box>
            ))}
          </Stack>
        </Card>

        {/* Active Package Card */}
        <Card
          sx={{
            bgcolor: 'common.white',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            overflow: 'hidden',
          }}
        >
          <Box sx={{ px: 2, pt: 2, pb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography
              variant="caption"
              sx={{ fontWeight: 700, color: 'text.secondary', fontSize: 11, letterSpacing: '0.08em' }}
            >
              PAKET AKTIF
            </Typography>
            {profileLoading ? (
              <Skeleton variant="rounded" width={96} height={22} />
            ) : (
              <Box
                sx={{
                  px: 1.25,
                  py: 0.25,
                  borderRadius: 999,
                  border: '1px solid',
                  borderColor: subStatus.isActive ? 'success.light' : 'primary.light',
                  bgcolor: subStatus.isActive ? 'success.lighter' : 'primary.lighter',
                  color: subStatus.isActive ? 'success.main' : 'primary.main',
                  fontSize: 12,
                  fontWeight: 600,
                  maxWidth: 160,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {subStatus.isActive ? subStatus.addons.join(', ') : 'Free'}
              </Box>
            )}
          </Box>
          {!profileLoading && subStatus.isActive && (
            <Box sx={{ px: 2, pb: 1 }}>
              <Typography
                variant="caption"
                sx={{ color: 'text.secondary', fontSize: 11 }}
              >
                Aktif sampai {new Date(`${subStatus.activeUntil}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
              </Typography>
            </Box>
          )}
          <Box sx={{ px: 2 }}>
            <Stack spacing={1}>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                <Box sx={{ width: 18, height: 18, borderRadius: '50%', bgcolor: 'success.lighter', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, mt: 0.25 }}>
                  <Iconify icon="solar:check-circle-bold" width={12} sx={{ color: 'success.main' }} />
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.primary', fontSize: 13 }}>
                    Kelola data di Google Sheets
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: 12, lineHeight: 1.5 }}>
                    Catat keuangan di spreadsheet RT sendiri, tersinkron otomatis tiap menit.
                  </Typography>
                </Box>
              </Box>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                <Box sx={{ width: 18, height: 18, borderRadius: '50%', bgcolor: 'success.lighter', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, mt: 0.25 }}>
                  <Iconify icon="solar:check-circle-bold" width={12} sx={{ color: 'success.main' }} />
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.primary', fontSize: 13 }}>
                    Halaman transparansi publik
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: 12, lineHeight: 1.5 }}>
                    Warga dapat melihat saldo, arus kas, daftar program, dan informasi RT.
                  </Typography>
                </Box>
              </Box>
            </Stack>
          </Box>

          <Box sx={{ p: 2 }}>
            <Box
              component="button"
              onClick={() => navigate(slug ? paths.admin.paket(slug) : '#')}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1,
                width: '100%',
                px: 1.75,
                py: 1.5,
                minHeight: 56,
                font: 'inherit',
                textAlign: 'left',
                borderRadius: 1.5,
                border: '1px solid',
                borderColor: 'primary.light',
                bgcolor: (theme: Theme) => alpha(theme.palette.primary.main, 0.06),
                cursor: 'pointer',
                transition: 'background-color 0.15s',
                '&:hover': { bgcolor: 'primary.light' },
                '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                  Tingkatkan paket
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                  Lihat pilihan paket dan harganya
                </Typography>
              </Box>
              <Iconify
                icon="eva:diagonal-arrow-right-up-fill"
                width={20}
                sx={{ color: 'primary.main', flexShrink: 0 }}
              />
            </Box>
          </Box>
        </Card>

        {/* Logout Button */}
        <Button
          fullWidth
          onClick={() => setLogoutDialog(true)}
          startIcon={<Iconify icon="ic:round-power-settings-new" width={18} />}
          sx={{
            bgcolor: 'error.lighter',
            color: 'error.main',
            borderRadius: 2,
            py: 1.5,
            fontWeight: 600,
            textTransform: 'none',
            '&:hover': { bgcolor: 'error.light' },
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
            sx={{ bgcolor: 'error.main', textTransform: 'none', '&:hover': { bgcolor: 'error.dark' } }}
          >
            Keluar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}