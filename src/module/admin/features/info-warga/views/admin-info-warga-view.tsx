import type { InfoWarga } from '../api';

import { useParams } from 'react-router';
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Fab from '@mui/material/Fab';
import Menu from '@mui/material/Menu';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import CircularProgress from '@mui/material/CircularProgress';

import { Label } from 'src/shared/ui/label';
import { Iconify } from 'src/shared/ui/iconify';

import * as api from '../api';
import { useAdminAuth } from '../../auth/hooks/use-admin-auth';
import { InfoWargaDialog } from '../components/info-warga-dialog';

export function AdminInfoWargaView() {
  const { slug } = useParams() as { slug?: string };
  const { entry } = useAdminAuth(slug);
  const sheetId = entry?.sheetId ?? null;
  const rtId = entry?.id ?? null;
  
  const [items, setItems] = useState<InfoWarga[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<InfoWarga | null>(null);
  const [deleting, setDeleting] = useState<InfoWarga | null>(null);
  const [menu, setMenu] = useState<{ el: HTMLElement; row: InfoWarga } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listInfoWarga(sheetId);
      setItems(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [sheetId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleSave = async (payload: { judul: string; deskripsi: string; tanggalMulai: string; tanggalSelesai: string }) => {
    if (!rtId) throw new Error('Sesi admin tidak valid (rtId kosong)');
    
    if (editing) {
      await api.updateInfoWarga(editing.id, payload);
    } else {
      await api.createInfoWarga({ ...payload, rtId });
    }
    await refresh();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setActionError(null);
    try {
      await api.deleteInfoWarga(deleting.id);
      setDeleting(null);
      await refresh();
    } catch (e) {
      setActionError((e as Error).message);
    }
  };

  const formatTanggal = (start?: string, end?: string) => {
    if (!start) return '';
    if (start === end || !end) return start;
    return `${start} s/d ${end}`;
  };

  return (
    <Stack spacing={1.5} sx={{ pb: 8 }}>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        Kelola informasi dan pengumuman kegiatan yang berlaku untuk warga.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ borderRadius: 1.5 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
          <CircularProgress />
        </Box>
      ) : items.length === 0 ? (
        <Box sx={{ py: 10, textAlign: 'center', color: 'text.secondary' }}>
          <Iconify icon="solar:info-circle-bold" width={64} sx={{ mb: 2, opacity: 0.4 }} />
          <Typography variant="h6">Belum ada Info Warga</Typography>
          <Typography variant="body2" sx={{ mt: 1 }}>
            Tekan tombol + di bawah untuk membuat pengumuman atau jadwal kegiatan.
          </Typography>
        </Box>
      ) : (
        <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <Stack spacing={0}>
            {items.map((item) => {
              const tgl = formatTanggal(item.tanggal_mulai, item.tanggal_selesai);
              
              return (
                <Box
                  key={item.id}
                  sx={{
                    px: 2,
                    py: 1.5,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    '&:last-child': { borderBottom: 'none' },
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                >
                  <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: 1.5,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: item.is_expired ? 'action.hover' : 'primary.lighter',
                        color: item.is_expired ? 'text.disabled' : 'primary.main',
                        flexShrink: 0
                      }}
                    >
                      <Iconify icon="solar:info-circle-bold" width={24} />
                    </Box>
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }} noWrap>
                          {item.judul}
                        </Typography>
                        {item.is_expired && (
                          <Label color="default" variant="soft">Selesai</Label>
                        )}
                      </Stack>
                      {tgl && (
                        <Typography variant="caption" sx={{ color: item.is_expired ? 'text.disabled' : 'primary.main', fontWeight: 600, display: 'block' }}>
                          {tgl}
                        </Typography>
                      )}
                      {item.deskripsi && (
                        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                          {item.deskripsi}
                        </Typography>
                      )}
                    </Box>
                    <IconButton
                      aria-label={`Aksi untuk ${item.judul}`}
                      size="small"
                      onClick={(e) => { e.stopPropagation(); setMenu({ el: e.currentTarget, row: item }); }}
                      sx={{
                        width: 40,
                        height: 40,
                        alignSelf: 'center',
                        flexShrink: 0,
                        color: 'text.secondary',
                        '&:hover': { bgcolor: 'action.hover', color: 'text.primary' },
                      }}
                    >
                      <Iconify icon="eva:more-vertical-fill" width={20} />
                    </IconButton>
                  </Box>
                </Box>
              );
            })}
          </Stack>
        </Card>
      )}

      {/* FAB Tambah - dibungkus supaya ikut lebar kolom 460px di AdminLayout */}
      <Box
        sx={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 'calc(16px + env(safe-area-inset-bottom))',
          zIndex: 10,
          pointerEvents: 'none',
        }}
      >
        <Box sx={{ maxWidth: 460, mx: 'auto', px: 2, display: 'flex', justifyContent: 'flex-end' }}>
          <Fab
            variant="extended"
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
            sx={{
              pointerEvents: 'auto',
              bgcolor: 'primary.main',
              color: 'common.white',
              textTransform: 'none',
              fontWeight: 600,
              '&:hover': { bgcolor: 'primary.dark' },
            }}
          >
            <Iconify icon="solar:add-circle-bold" width={20} sx={{ mr: 1 }} />
            Tambah
          </Fab>
        </Box>
      </Box>

      {/* Menu Item */}
      <Menu
        open={Boolean(menu)}
        anchorEl={menu?.el}
        onClose={() => setMenu(null)}
        slotProps={{ paper: { sx: { minWidth: 140 } } }}
      >
        <MenuItem
          onClick={() => {
            const row = menu!.row;
            setMenu(null);
            setEditing(row);
            setDialogOpen(true);
          }}
        >
          <Iconify icon="solar:pen-bold" sx={{ mr: 2 }} />
          Edit
        </MenuItem>
        <MenuItem
          onClick={() => {
            const row = menu!.row;
            setMenu(null);
            setDeleting(row);
            setActionError(null);
          }}
          sx={{ color: 'error.main' }}
        >
          <Iconify icon="solar:trash-bin-trash-bold" sx={{ mr: 2 }} />
          Hapus
        </MenuItem>
      </Menu>

      {/* Dialog Konfirmasi Hapus */}
      <Dialog open={Boolean(deleting)} onClose={() => setDeleting(null)}>
        <DialogTitle>Hapus Info Warga?</DialogTitle>
        <DialogContent>
          {actionError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {actionError}
            </Alert>
          )}
          <Typography>
            Yakin ingin menghapus <strong>{deleting?.judul}</strong>? Tindakan ini tidak dapat dibatalkan.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleting(null)} color="inherit">
            Batal
          </Button>
          <Button onClick={handleDelete} color="error" variant="contained" disableElevation>
            Hapus
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Form */}
      <InfoWargaDialog
        open={dialogOpen}
        initial={editing}
        onClose={() => setDialogOpen(false)}
        onSave={handleSave}
      />
    </Stack>
  );
}
