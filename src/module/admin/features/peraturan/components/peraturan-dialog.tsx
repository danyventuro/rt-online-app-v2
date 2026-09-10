import type { Peraturan } from '../api';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { Iconify } from 'src/shared/ui/iconify';

type Props = {
  open: boolean;
  onClose: () => void;
  onSave: (payload: { judul: string; file: File | null; image: File | null; ringkasan: string; berlaku_sejak: string; existingUrl?: string; existingImageUrl?: string }) => Promise<void>;
  initial?: Peraturan | null;
};

// pemilih file: satu tombol dashed full-width, sama seperti "Ganti Foto" di Profil RT
const pickerSx = {
  flexDirection: 'column',
  gap: 0.25,
  py: 1.5,
  textTransform: 'none',
  color: 'text.primary',
  border: '1px dashed',
  borderColor: 'divider',
  borderRadius: 1.5,
  '&:hover': { borderColor: 'primary.main', bgcolor: 'action.hover' },
} as const;

export function PeraturanDialog({ open, onClose, onSave, initial }: Props) {
  const [judul, setJudul] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setJudul(initial?.judul ?? '');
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
      await onSave({
        judul: judul.trim(),
        file,
        image: null,
        ringkasan: '',
        berlaku_sejak: '',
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

  const fileStatus = file?.name ?? (initial?.file_url ? 'File sudah ada — pilih lagi untuk mengganti' : 'PDF, maksimal 5 MB');

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      transitionDuration={{ enter: 150, exit: 70 }}
    >
      <DialogTitle sx={{ fontWeight: 600 }}>{initial ? 'Ubah Peraturan' : 'Tambah Peraturan'}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            label="Judul"
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
            fullWidth
            required
            autoFocus
          />


          <Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.75 }}>
              File PDF {initial?.file_url ? '' : '(wajib)'}
            </Typography>
            <Button component="label" fullWidth sx={pickerSx}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Iconify icon="solar:file-text-bold" width={18} />
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  Pilih File PDF
                </Typography>
              </Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', textTransform: 'none' }}>
                {fileStatus}
              </Typography>
              <input type="file" hidden accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </Button>
          </Box>


          {error ? (
            <Alert severity="error" role="alert" sx={{ borderRadius: 1.5 }}>
              {error}
            </Alert>
          ) : null}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
        <Button onClick={onClose} disabled={saving} sx={{ textTransform: 'none', minHeight: 44 }}>
          Batal
        </Button>
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={saving}
          sx={{
            bgcolor: 'primary.main',
            minHeight: 44,
            px: 3,
            textTransform: 'none',
            fontWeight: 600,
            boxShadow: 'none',
            '&:hover': { bgcolor: 'primary.dark', boxShadow: 'none' },
          }}
        >
          {saving ? 'Menyimpan...' : 'Simpan'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
