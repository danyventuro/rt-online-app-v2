import type { InfoWarga } from '../api';

import dayjs from 'dayjs';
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
import ButtonBase from '@mui/material/ButtonBase';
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
  const [viewingInfo, setViewingInfo] = useState<InfoWarga | null>(null);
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
    const startDate = dayjs(start).format('D MMMM YYYY');
    if (start === end || !end) return startDate;
    const endDate = dayjs(end).format('D MMMM YYYY');
    return `${startDate} s/d ${endDate}`;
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
                <ButtonBase
                  key={item.id}
                  onClick={() => setViewingInfo(item)}
                  sx={{
                    px: 2,
                    py: 1.5,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    '&:last-child': { borderBottom: 'none' },
                    '&:hover': { bgcolor: 'action.hover' },
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 1.5,
                    width: '100%',
                    textAlign: 'left'
                  }}
                >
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
                  </Box>
                  <Iconify
                    icon="eva:arrow-ios-forward-fill"
                    width={18}
                    sx={{ flexShrink: 0, color: 'text.disabled', alignSelf: 'center' }}
                  />
                </ButtonBase>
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

      {/* Info Warga Detail Dialog */}
      <Dialog
        open={!!viewingInfo}
        onClose={() => setViewingInfo(null)}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        {viewingInfo && (
          <>
            <DialogTitle sx={{ pb: 1, pr: 6, fontWeight: 600 }}>
              {viewingInfo.judul}
              <IconButton
                onClick={() => setViewingInfo(null)}
                sx={{
                  position: 'absolute',
                  right: 8,
                  top: 8,
                  color: 'text.secondary',
                }}
              >
                <Iconify icon="mingcute:close-line" width={18} />
              </IconButton>
            </DialogTitle>
            <DialogContent>
              <Typography variant="caption" sx={{ color: viewingInfo.is_expired ? 'text.disabled' : 'primary.main', fontWeight: 600, display: 'block', mb: 2 }}>
                {formatTanggal(viewingInfo.tanggal_mulai, viewingInfo.tanggal_selesai)}
              </Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', color: 'text.secondary' }}>
                {viewingInfo.deskripsi || 'Tidak ada deskripsi.'}
              </Typography>
            </DialogContent>
            <DialogActions
              sx={{
                p: 2.5,
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                gap: 1.5,
                '& > *': { m: '0 !important' },
              }}
            >
              <Button
                variant="contained"
                color="success"
                onClick={() => {
                  const tgl = formatTanggal(viewingInfo.tanggal_mulai, viewingInfo.tanggal_selesai);
                  const text = `*Info Warga: ${viewingInfo.judul}*\n${tgl ? `Tanggal: ${tgl}\n` : ''}\n${viewingInfo.deskripsi || ''}\n\n_Lihat selengkapnya di aplikasi RT Online._`;
                  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                }}
                sx={{
                  bgcolor: '#25D366',
                  '&:hover': { bgcolor: '#128C7E' },
                  color: 'common.white',
                  width: { xs: '100%', sm: 'auto' },
                  flexGrow: 1,
                }}
              >
                Bagikan ke WA
              </Button>
              <Box sx={{ display: 'flex', gap: 1, width: { xs: '100%', sm: 'auto' } }}>
                <Button 
                  onClick={() => {
                    const row = viewingInfo;
                    setViewingInfo(null);
                    setEditing(row);
                    setDialogOpen(true);
                  }} 
                  color="primary"
                  startIcon={<Iconify icon="solar:pen-bold" />}
                  sx={{ flexGrow: { xs: 1, sm: 0 }, justifyContent: 'center' }}
                >
                  Edit
                </Button>
                <Button 
                  onClick={() => {
                    const row = viewingInfo;
                    setViewingInfo(null);
                    setDeleting(row);
                    setActionError(null);
                  }} 
                  color="error"
                  startIcon={<Iconify icon="solar:trash-bin-trash-bold" />}
                  sx={{ flexGrow: { xs: 1, sm: 0 }, justifyContent: 'center' }}
                >
                  Hapus
                </Button>
              </Box>
            </DialogActions>
          </>
        )}
      </Dialog>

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
