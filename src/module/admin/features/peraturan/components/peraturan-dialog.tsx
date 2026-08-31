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
  const [image, setImage] = useState<File | null>(null);
  const [ringkasan, setRingkasan] = useState('');
  const [berlakuSejak, setBerlakuSejak] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setJudul(initial?.judul ?? '');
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

  const fileStatus = file?.name ?? (initial?.file_url ? 'File sudah ada — pilih lagi untuk mengganti' : 'PDF, maksimal 5 MB');
  const imageStatus = image?.name ?? (initial?.image_url ? 'Gambar sudah ada — pilih lagi untuk mengganti' : 'JPG atau PNG, opsional');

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

          <Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.75 }}>
              Gambar (opsional)
            </Typography>
            {imagePreview && (
              <Box sx={{ position: 'relative', mb: 1 }}>
                <Box
                  component="img"
                  src={imagePreview}
                  alt="Pratinjau gambar peraturan"
                  sx={{
                    display: 'block',
                    width: '100%',
                    height: 140,
                    objectFit: 'cover',
                    borderRadius: 1.5,
                    border: '1px solid',
                    borderColor: 'divider',
                  }}
                />
                <IconButton
                  aria-label="Hapus gambar"
                  onClick={() => { setImage(null); setImagePreview(null); }}
                  sx={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    width: 36,
                    height: 36,
                    bgcolor: 'rgba(0,0,0,0.55)',
                    color: 'common.white',
                    '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' },
                  }}
                >
                  <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                </IconButton>
              </Box>
            )}
            <Button component="label" fullWidth sx={pickerSx}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Iconify icon="solar:gallery-add-bold" width={18} />
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  {imagePreview ? 'Ganti Gambar' : 'Pilih Gambar'}
                </Typography>
              </Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', textTransform: 'none' }}>
                {imageStatus}
              </Typography>
              <input type="file" hidden accept="image/jpeg,image/png" onChange={handleImageChange} />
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
