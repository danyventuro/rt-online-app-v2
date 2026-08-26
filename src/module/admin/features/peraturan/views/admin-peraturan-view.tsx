import type { Peraturan } from '../api';

import { useParams } from 'react-router';
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';

import { TableSkeleton, TableHeadCustom } from 'src/shared/ui/table';

import * as api from '../api';
import { useAdminAuth } from '../../auth/hooks/use-admin-auth';
import { PeraturanDialog } from '../components/peraturan-dialog';

export function AdminPeraturanView() {
  const { slug } = useParams() as { slug?: string };
  const { entry } = useAdminAuth(slug);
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
      const data = await api.listPeraturan(rtId);
      setItems(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [rtId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleSave = async (payload: { judul: string; kategori: string; file: File | null; image: File | null; ringkasan: string; berlaku_sejak: string; existingUrl?: string; existingImageUrl?: string }) => {
    let fileUrl = payload.existingUrl || '';
    if (payload.file) {
      fileUrl = await api.uploadPeraturanFile(payload.file, rtId);
    }
    let imageUrl = payload.existingImageUrl || '';
    if (payload.image) {
      imageUrl = await api.uploadPeraturanImage(payload.image, rtId);
    }
    if (editing) {
      await api.updatePeraturan(editing.id, { judul: payload.judul, file_url: fileUrl, image_url: imageUrl, ringkasan: payload.ringkasan, kategori: payload.kategori, berlaku_sejak: payload.berlaku_sejak });
    } else {
      await api.createPeraturan({ judul: payload.judul, file_url: fileUrl, image_url: imageUrl, ringkasan: payload.ringkasan, kategori: payload.kategori, berlaku_sejak: payload.berlaku_sejak, rtId });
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

  return (
    <Stack spacing={2}>
      <Card sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none', overflow: 'hidden' }}>
        <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="subtitle1" fontWeight={700}>
            Peraturan Warga
          </Typography>
          <Button
            variant="contained"
            size="small"
            onClick={() => { setEditing(null); setDialogOpen(true); }}
            sx={{ bgcolor: 'primary.main', '&:hover': { bgcolor: 'primary.dark' } }}
          >
            Tambah
          </Button>
        </Box>

        {error ? (
          <Box sx={{ p: 2 }}>
            <Alert severity="error" action={<Button size="small" onClick={refresh}>Coba lagi</Button>}>{error}</Alert>
          </Box>
        ) : loading ? (
          <Table>
            <TableHeadCustom headCells={[{ id: 'judul', label: 'Judul' }, { id: 'kategori', label: 'Kategori' }, { id: 'file', label: 'File' }, { id: 'gambar', label: 'Gambar' }, { id: 'aksi', label: '', width: 120 }]} />
            <TableBody>
              <TableSkeleton rowCount={5} cellCount={5} />
            </TableBody>
          </Table>
        ) : items.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Typography color="text.secondary">Belum ada peraturan</Typography>
          </Box>
        ) : (
          <Table>
            <TableHeadCustom headCells={[{ id: 'judul', label: 'Judul' }, { id: 'kategori', label: 'Kategori' }, { id: 'file', label: 'File' }, { id: 'gambar', label: 'Gambar' }, { id: 'aksi', label: '', width: 120 }]} />
            <TableBody>
              {items.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell>{row.judul}</TableCell>
                  <TableCell>{row.kategori || '-'}</TableCell>
                  <TableCell>
                    {row.file_url ? (
                      <Button size="small" onClick={() => window.open(row.file_url, '_blank')}>
                        Buka PDF
                      </Button>
                    ) : (
                      '-'
                    )}
                  </TableCell>
                  <TableCell>
                    {row.image_url ? (
                      <Box
                        component="img"
                        src={row.image_url}
                        alt="Preview"
                        sx={{ width: 60, height: 40, objectFit: 'cover', borderRadius: 1, border: '1px solid', borderColor: 'divider', cursor: 'pointer' }}
                        onClick={() => window.open(row.image_url, '_blank')}
                      />
                    ) : (
                      '-'
                    )}
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.5}>
                      <Button size="small" onClick={() => { setEditing(row); setDialogOpen(true); }}>
                        Edit
                      </Button>
                      <IconButton size="small" color="error" onClick={() => handleDelete(row.id)} aria-label={`Hapus ${row.judul}`}>
                        🗑️
                      </IconButton>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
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