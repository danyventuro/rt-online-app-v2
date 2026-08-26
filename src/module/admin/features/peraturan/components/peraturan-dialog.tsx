import type { Peraturan } from '../api';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

type Props = {
  open: boolean;
  onClose: () => void;
  onSave: (payload: { judul: string; kategori: string; file: File | null; image: File | null; ringkasan: string; berlaku_sejak: string; existingUrl?: string; existingImageUrl?: string }) => Promise<void>;
  initial?: Peraturan | null;
};

const KATEGORI = ['Kebersihan', 'Keamanan', 'Keuangan', 'Sosial', 'Lainnya'] as const;

export function PeraturanDialog({ open, onClose, onSave, initial }: Props) {
  const [judul, setJudul] = useState('');
  const [kategori, setKategori] = useState<string>('Kebersihan');
  const [file, setFile] = useState<File | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [ringkasan, setRingkasan] = useState('');
  const [berlakuSejak, setBerlakuSejak] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setJudul(initial?.judul ?? '');
      setKategori(initial?.kategori ?? 'Kebersihan');
      setFile(null);
      setImage(null);
      setRingkasan(initial?.ringkasan ?? '');
      setBerlakuSejak(initial?.berlaku_sejak ?? '');
      setError(null);
      setImagePreview(initial?.image_url ?? null);
    }
  }, [open, initial]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0] ?? null;
    if (!selectedFile) return;
    if (!selectedFile.type.startsWith('image/')) {
      setError('File harus berupa gambar (JPG/PNG)');
      return;
    }
    if (selectedFile.size > 5 * 1024 * 1024) {
      setError('Maksimal ukuran file 5 MB');
      return;
    }
    setImage(selectedFile);
    const url = URL.createObjectURL(selectedFile);
    setImagePreview(url);
    setError(null);
  };

  const handleSave = async () => {
    if (!judul.trim()) {
      setError('Judul wajib diisi');
      return;
    }
    if (!initial && !file) {
      setError('File PDF wajib untuk peraturan baru');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        judul: judul.trim(),
        kategori,
        file,
        image,
        ringkasan: ringkasan.trim(),
        berlaku_sejak: berlakuSejak,
        existingUrl: initial?.file_url,
        existingImageUrl: initial?.image_url,
      });
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth TransitionProps={{ timeout: { enter: 200, exit: 120 } }}>
      <DialogTitle>{initial ? 'Edit Peraturan' : 'Tambah Peraturan'}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField label="Judul" value={judul} onChange={(e) => setJudul(e.target.value)} fullWidth required />
          <TextField select label="Kategori" value={kategori} onChange={(e) => setKategori(e.target.value)} fullWidth>
            {KATEGORI.map((k) => (
              <MenuItem key={k} value={k}>
                {k}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Ringkasan"
            value={ringkasan}
            onChange={(e) => setRingkasan(e.target.value)}
            fullWidth
            multiline
            minRows={3}
            placeholder="Ringkasan singkat isi peraturan (opsional)"
          />
          <TextField
            label="Berlaku Sejak"
            type="date"
            value={berlakuSejak}
            onChange={(e) => setBerlakuSejak(e.target.value)}
            fullWidth
            InputLabelProps={{ shrink: true }}
          />
          <Box>
            <Typography variant="caption" color="text.secondary">
              File PDF {initial?.file_url ? '(kosongkan jika tidak ganti)' : '(wajib)'}
            </Typography>
            <Box sx={{ mt: 1 }}>
              <Button component="label" variant="outlined" size="small">
                Pilih File PDF
                <input type="file" hidden accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </Button>
              <Typography variant="caption" sx={{ ml: 1 }}>
                {file ? file.name : initial?.file_url ? 'File sudah ada' : 'Belum ada file'}
              </Typography>
            </Box>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">
              Gambar (opsional) {initial?.image_url ? '(kosongkan jika tidak ganti)' : ''}
            </Typography>
            <Box sx={{ mt: 1 }}>
              <Button component="label" variant="outlined" size="small">
                Pilih Gambar
                <input type="file" hidden accept="image/jpeg,image/png" onChange={handleImageChange} />
              </Button>
              {imagePreview && (
                <Box sx={{ mt: 1, position: 'relative', display: 'inline-block' }}>
                  <Box
                    component="img"
                    src={imagePreview}
                    alt="Preview"
                    sx={{ width: 120, height: 80, objectFit: 'cover', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}
                  />
                  <IconButton size="small" onClick={() => { setImage(null); setImagePreview(null); }} sx={{ position: 'absolute', top: -8, right: -8, bgcolor: 'error.main', color: 'white' }}>
                    ✕
                  </IconButton>
                </Box>
              )}
              <Typography variant="caption" sx={{ ml: 1 }}>
                {image ? image.name : initial?.image_url ? 'Gambar sudah ada' : 'Belum ada gambar'}
              </Typography>
            </Box>
          </Box>
          {error ? (
            <Typography variant="body2" color="error">
              {error}
            </Typography>
          ) : null}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Batal
        </Button>
        <Button variant="contained" onClick={handleSave} disabled={saving}>
          {saving ? 'Menyimpan...' : 'Simpan'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}