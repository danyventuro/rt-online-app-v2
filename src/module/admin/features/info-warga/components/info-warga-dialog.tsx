import type { InfoWarga } from '../api';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

type Props = {
  open: boolean;
  initial: InfoWarga | null;
  onClose: () => void;
  onSave: (payload: { judul: string; deskripsi: string; tanggalMulai: string; tanggalSelesai: string }) => Promise<void>;
};

export function InfoWargaDialog({ open, initial, onClose, onSave }: Props) {
  const [judul, setJudul] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [tanggalMulai, setTanggalMulai] = useState('');
  const [tanggalSelesai, setTanggalSelesai] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setJudul(initial?.judul || '');
      setDeskripsi(initial?.deskripsi || '');
      setTanggalMulai(initial?.tanggal_mulai || '');
      setTanggalSelesai(initial?.tanggal_selesai || '');
      setError(null);
    }
  }, [open, initial]);

  const handleSave = async () => {
    if (!judul.trim()) {
      setError('Judul wajib diisi');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSave({
        judul,
        deskripsi,
        tanggalMulai: tanggalMulai || tanggalSelesai, // fallback if only end date provided
        tanggalSelesai: tanggalSelesai || tanggalMulai, // fallback if only start date provided
      });
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 600 }}>{initial ? 'Ubah Info Warga' : 'Tambah Info Warga'}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          <TextField
            label="Judul"
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
            fullWidth
            required
            autoFocus
          />

          <TextField
            label="Deskripsi"
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            fullWidth
            multiline
            minRows={3}
            placeholder="Opsional, penjelasan kegiatan"
          />

          <Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1 }}>
              Waktu Kegiatan (Opsional). Jika kegiatan 1 hari, isi salah satu saja.
            </Typography>
            <Stack direction="row" spacing={2}>
              <TextField
                label="Tanggal Mulai"
                type="date"
                value={tanggalMulai}
                onChange={(e) => setTanggalMulai(e.target.value)}
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                label="Tanggal Selesai"
                type="date"
                value={tanggalSelesai}
                onChange={(e) => setTanggalSelesai(e.target.value)}
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
            </Stack>
          </Box>

          {error && <Alert severity="error">{error}</Alert>}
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
