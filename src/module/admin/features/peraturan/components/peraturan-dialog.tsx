import type { Peraturan } from '../api';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

type Props = {
  open: boolean;
  onClose: () => void;
  onSave: (payload: { judul: string; kategori: string; file: File | null; existingUrl?: string }) => Promise<void>;
  initial?: Peraturan | null;
};

const KATEGORI = ['Kebersihan', 'Keamanan', 'Keuangan', 'Sosial', 'Lainnya'] as const;

export function PeraturanDialog({ open, onClose, onSave, initial }: Props) {
  const [judul, setJudul] = useState('');
  const [kategori, setKategori] = useState<string>('Kebersihan');
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setJudul(initial?.judul ?? '');
      setKategori((initial as unknown as { kategori?: string })?.kategori ?? 'Kebersihan');
      setFile(null);
      setError(null);
    }
  }, [open, initial]);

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
      await onSave({ judul: judul.trim(), kategori, file, existingUrl: initial?.file_url });
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth TransitionProps={{ enter: 200, exit: 120 } as never}>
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
