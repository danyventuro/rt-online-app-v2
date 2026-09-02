import type { Peraturan } from '../api';

import { useParams, useNavigate } from 'react-router';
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

import { paths } from 'src/routes/paths';

import { Iconify } from 'src/shared/ui/iconify';

import * as api from '../api';
import { useAdminAuth } from '../../auth/hooks/use-admin-auth';
import { PeraturanDialog } from '../components/peraturan-dialog';

export function AdminPeraturanView() {
  const { slug } = useParams() as { slug?: string };
  const navigate = useNavigate();
  const { entry } = useAdminAuth(slug);
  const sheetId = entry?.sheetId ?? null;
  const rtId = entry?.id ?? null;
  const [items, setItems] = useState<Peraturan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Peraturan | null>(null);
  const [deleting, setDeleting] = useState<Peraturan | null>(null);
  const [menu, setMenu] = useState<{ el: HTMLElement; row: Peraturan } | null>(null);
  // dipisah dari `error`: kegagalan hapus tidak boleh menghilangkan daftar yang sudah tampil
  const [actionError, setActionError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listPeraturan(sheetId);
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

  const handleSave = async (payload: { judul: string; file: File | null; image: File | null; ringkasan: string; berlaku_sejak: string; existingUrl?: string; existingImageUrl?: string }) => {
    if (!payload.judul.trim()) throw new Error('Judul wajib diisi');
    if (!editing && !payload.file && !payload.existingUrl) throw new Error('File PDF wajib untuk peraturan baru');
    if (!rtId) throw new Error('Sesi admin tidak valid (rtId kosong), silakan login ulang');
    let fileUrl = payload.existingUrl || '';
    if (payload.file) {
      const uploaded = await api.uploadPeraturanFile(payload.file, rtId);
      if (!uploaded) throw new Error('Upload file gagal (url kosong)');
      fileUrl = uploaded;
    }
    if (!fileUrl) throw new Error("'judul' dan 'fileUrl' wajib diisi.");
    let imageUrl = payload.existingImageUrl || '';
    if (payload.image) {
      imageUrl = await api.uploadPeraturanImage(payload.image, rtId);
    }
    if (editing) {
      await api.updatePeraturan(editing.id, { judul: payload.judul, fileUrl, imageUrl, ringkasan: payload.ringkasan, berlakuSejak: payload.berlaku_sejak });
    } else {
      await api.createPeraturan({ judul: payload.judul, fileUrl, imageUrl, ringkasan: payload.ringkasan, berlakuSejak: payload.berlaku_sejak, rtId });
    }
    await refresh();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const id = deleting.id;
    setDeleting(null);
    setActionError(null);
    try {
      await api.deletePeraturan(id);
      await refresh();
    } catch (e) {
      setActionError((e as Error).message);
    }
  };

  const openDetail = (id: number) => () =>
    navigate(slug ? paths.admin.peraturanDetail(slug, String(id)) : '#');

  const renderContent = () => {
    if (loading) {
      return (
        <Box sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
          <CircularProgress sx={{ color: 'primary.main' }} size={28} />
        </Box>
      );
    }

    if (error) {
      return (
        <Box sx={{ p: 2 }}>
          <Alert
            severity="error"
            action={
              <Button size="small" onClick={refresh} sx={{ textTransform: 'none' }}>
                Coba lagi
              </Button>
            }
            sx={{ borderRadius: 1.5 }}
          >
            {error}
          </Alert>
        </Box>
      );
    }

    if (items.length === 0) {
      return (
        <Box sx={{ py: 4, px: 2, textAlign: 'center' }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              bgcolor: 'primary.lighter',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 1.5,
            }}
          >
            <Iconify icon="solar:file-text-bold" width={28} sx={{ color: 'primary.main' }} />
          </Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', mb: 0.25 }}>
            Belum ada peraturan
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', mb: 2, maxWidth: 280, mx: 'auto', display: 'block' }}>
            Tambahkan peraturan pertama agar warga dapat melihat tata tertib yang berlaku.
          </Typography>
          <Button
            variant="contained"
            startIcon={<Iconify icon="solar:add-circle-bold" width={18} />}
            onClick={() => { setEditing(null); setDialogOpen(true); }}
            sx={{
              bgcolor: 'primary.main',
              color: 'common.white',
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 600,
              minHeight: 48,
              px: 3,
              boxShadow: 'none',
              '&:hover': { bgcolor: 'primary.dark', boxShadow: 'none' },
            }}
          >
            Tambah Peraturan
          </Button>
        </Box>
      );
    }

    return (
      <Stack spacing={0}>
        {items.map((row) => (
            <Box
              key={row.id}
              role="button"
              tabIndex={0}
              aria-label={`Lihat detail ${row.judul}`}
              onClick={openDetail(row.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openDetail(row.id)();
                }
              }}
              sx={{
                px: 2,
                py: 1.5,
                borderBottom: '1px solid',
                borderColor: 'divider',
                '&:last-child': { borderBottom: 'none' },
                '&:hover': { bgcolor: 'action.hover' },
                '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
                cursor: 'pointer',
                transition: 'background-color 0.15s',
              }}
            >
            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
              {/* thumbnail hanya kalau ada gambar sungguhan — ikon generik di tiap
                  baris cuma makan lebar judul tanpa membedakan apa pun */}
              {row.image_url && (
                <Box
                  component="img"
                  src={row.image_url}
                  alt=""
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: 1.5,
                    objectFit: 'cover',
                    border: '1px solid',
                    borderColor: 'divider',
                    flexShrink: 0,
                  }}
                />
              )}

              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', mb: 0.5 }}>
                  {row.judul}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {new Date(row.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                </Typography>
              </Box>

              <IconButton
                aria-label={`Aksi untuk ${row.judul}`}
                onClick={(e) => { e.stopPropagation(); setMenu({ el: e.currentTarget, row }); }}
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
        ))}
      </Stack>
    );
  };

  return (
    <Stack spacing={1.5} sx={{ pb: 8 }}>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        Kelola peraturan dan tata tertib yang berlaku untuk warga.
      </Typography>

      {actionError && (
        <Alert severity="error" onClose={() => setActionError(null)} sx={{ borderRadius: 1.5 }}>
          {actionError}
        </Alert>
      )}

      <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        {renderContent()}
      </Card>

      {/* Floating — daftar peraturan bisa panjang, tombol di bawah daftar
          mengharuskan scroll sampai habis dulu. Dibungkus supaya ikut lebar
          kolom 460px di AdminLayout, bukan menempel ke tepi layar desktop. */}
      {items.length > 0 && (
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
              onClick={() => { setEditing(null); setDialogOpen(true); }}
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
      )}

      <Menu
        open={Boolean(menu)}
        anchorEl={menu?.el ?? null}
        onClose={() => setMenu(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem
          onClick={() => { setEditing(menu?.row ?? null); setDialogOpen(true); setMenu(null); }}
          sx={{ minHeight: 44, gap: 1.5 }}
        >
          <Iconify icon="solar:pen-bold" width={18} sx={{ color: 'text.secondary' }} />
          Ubah
        </MenuItem>
        <MenuItem
          onClick={() => { setDeleting(menu?.row ?? null); setMenu(null); }}
          sx={{ minHeight: 44, gap: 1.5, color: 'error.main' }}
        >
          <Iconify icon="solar:trash-bin-trash-bold" width={18} />
          Hapus
        </MenuItem>
      </Menu>

      <PeraturanDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSave={handleSave}
        initial={editing}
      />

      <Dialog open={Boolean(deleting)} onClose={() => setDeleting(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>Hapus peraturan?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            &ldquo;{deleting?.judul}&rdquo; akan dihapus dan tidak lagi terlihat oleh warga.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleting(null)} sx={{ textTransform: 'none' }}>
            Batal
          </Button>
          <Button
            variant="contained"
            onClick={handleDelete}
            sx={{ bgcolor: 'error.main', textTransform: 'none', '&:hover': { bgcolor: 'error.dark' } }}
          >
            Hapus
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}