import type { Peraturan } from '../api';

import { useParams, useNavigate } from 'react-router';
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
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

  const handleSave = async (payload: { judul: string; kategori: string; file: File | null; image: File | null; ringkasan: string; berlaku_sejak: string; existingUrl?: string; existingImageUrl?: string }) => {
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
      await api.updatePeraturan(editing.id, { judul: payload.judul, fileUrl, imageUrl, ringkasan: payload.ringkasan, kategori: payload.kategori, berlakuSejak: payload.berlaku_sejak });
    } else {
      await api.createPeraturan({ judul: payload.judul, fileUrl, imageUrl, ringkasan: payload.ringkasan, kategori: payload.kategori, berlakuSejak: payload.berlaku_sejak, rtId });
    }
    await refresh();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Hapus peraturan ini?')) return;
    try {
      await api.deletePeraturan(id);
      await refresh();
    } catch (e) {
      alert((e as Error).message);
    }
  };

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
              <Button size="small" onClick={refresh} sx={{ textTransform: 'none', fontSize: 11 }}>
                Coba lagi
              </Button>
            }
            sx={{ borderRadius: 1.5, fontSize: 12 }}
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
          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', mb: 0.25, fontSize: 14 }}>
            Belum ada peraturan
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', mb: 2, maxWidth: 280, mx: 'auto', display: 'block', fontSize: 12 }}>
            Tambahkan peraturan pertama agar warga dapat melihat tata tertib yang berlaku.
          </Typography>
          <Button
            variant="contained"
            size="small"
            startIcon={<Iconify icon="solar:add-circle-bold" width={16} />}
            onClick={() => { setEditing(null); setDialogOpen(true); }}
            sx={{
              bgcolor: 'primary.main',
              color: 'common.white',
              borderRadius: 1.5,
              textTransform: 'none',
              fontWeight: 600,
              fontSize: 12,
              py: 0.75,
              '&:hover': { bgcolor: 'primary.dark' },
            }}
          >
            Tambah Peraturan
          </Button>
        </Box>
      );
    }

    return (
      <Stack spacing={0}>
        {items.map((row) => {
          const isPdf = row.file_url?.toLowerCase().endsWith('.pdf');
          return (
            <Box
              key={row.id}
              onClick={() => navigate(slug ? paths.admin.peraturanDetail(slug, String(row.id)) : '#')}
              sx={{
                px: 2,
                py: 1.5,
                borderBottom: '1px solid',
                borderColor: 'divider',
                '&:last-child': { borderBottom: 'none' },
                '&:hover': { bgcolor: 'action.hover' },
                cursor: 'pointer',
                transition: 'background-color 0.15s',
              }}
            >
            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
              {row.image_url ? (
                <Box
                  component="img"
                  src={row.image_url}
                  alt={row.judul}
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: 1.5,
                    objectFit: 'cover',
                    border: '1px solid',
                    borderColor: 'divider',
                    flexShrink: 0,
                    cursor: 'pointer',
                  }}
                  onClick={() => window.open(row.image_url, '_blank')}
                />
              ) : (
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: 1.5,
                    bgcolor: 'primary.lighter',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Iconify icon="solar:file-text-bold" width={20} sx={{ color: 'primary.main' }} />
                </Box>
              )}

              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', mb: 0.25, fontSize: 13 }}>
                  {row.judul}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.5 }}>
                  {row.kategori && (
                    <Box
                      sx={{
                        px: 0.75,
                        py: 0.15,
                        borderRadius: 0.75,
                        bgcolor: 'primary.lighter',
                        color: 'primary.main',
                        fontSize: 10,
                        fontWeight: 500,
                      }}
                    >
                      {row.kategori}
                    </Box>
                  )}
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  {isPdf && (
                    <Box sx={{ px: 0.75, py: 0.15, borderRadius: 0.75, bgcolor: 'error.lighter', color: 'error.main', fontSize: 10, fontWeight: 500 }}>
                      PDF
                    </Box>
                  )}
                  {row.file_url && (
                    <Button
                      size="small"
                      startIcon={<Iconify icon="solar:export-bold" width={12} />}
                      onClick={(e) => { e.stopPropagation(); window.open(row.file_url, '_blank'); }}
                      sx={{ textTransform: 'none', color: 'text.secondary', fontSize: 12, minWidth: 0, p: 0 }}
                    >
                      {isPdf ? 'Buka' : 'File'}
                    </Button>
                  )}
                  <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                    {new Date(row.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', gap: 0.5, flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                <IconButton
                  size="small"
                  onClick={() => { setEditing(row); setDialogOpen(true); }}
                  sx={{ color: 'text.secondary', '&:hover': { bgcolor: 'primary.lighter', color: 'primary.main' } }}
                >
                  <Iconify icon="solar:pen-bold" width={16} />
                </IconButton>
                <IconButton
                  size="small"
                  onClick={() => handleDelete(row.id)}
                  sx={{ color: 'text.disabled', '&:hover': { bgcolor: 'error.lighter', color: 'error.main' } }}
                >
                  <Iconify icon="solar:trash-bin-trash-bold" width={16} />
                </IconButton>
              </Box>
            </Box>
          </Box>
          );
        })}
      </Stack>
    );
  };

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
            Peraturan Warga
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Kelola peraturan dan tata tertib yang berlaku untuk warga.
          </Typography>
        </Box>
        {items.length > 0 && (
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
              '&:hover': { bgcolor: 'primary.dark' },
            }}
          >
            Tambah
          </Button>
        )}
      </Box>

      <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        {renderContent()}
      </Card>

      <PeraturanDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSave={handleSave}
        initial={editing}
      />
    </Stack>
  );
}