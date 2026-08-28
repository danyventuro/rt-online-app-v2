import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Accordion from '@mui/material/Accordion';
import Typography from '@mui/material/Typography';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import CircularProgress from '@mui/material/CircularProgress';

import { paths } from 'src/routes/paths';

import { CONFIG } from 'src/shared/config';
import { Iconify } from 'src/shared/ui/iconify';

import { useAdminAuth, getAdminToken } from '../../auth/hooks/use-admin-auth';

type RtProfile = {
  id: number | null;
  nama: string;
  alamat: string;
  bannerUrl: string;
  sheetId: string | null;
  slug: string;
  waAdmin: string;
};

export function AdminProfilView() {
  const { slug } = useParams() as { slug?: string };
  const navigate = useNavigate();
  const { entry, isLoggedIn, setEntry } = useAdminAuth(slug);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [form, setForm] = useState<{ nama: string; alamat: string; bannerUrl: string }>({
    nama: '',
    alamat: '',
    bannerUrl: '',
  });
  const [awal, setAwal] = useState<{ nama: string; alamat: string; bannerUrl: string }>({
    nama: '',
    alamat: '',
    bannerUrl: '',
  });
  const [sheetId, setSheetId] = useState<string>('');
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);

  const rtId = entry?.id ?? null;

  useEffect(() => {
    if (!isLoggedIn) return undefined;
    let cancelled = false;
    const fetchProfile = async (): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        if (!CONFIG.reportServerUrl || CONFIG.useLocalData) {
          const demo: RtProfile = {
            id: 1,
            nama: 'RT Demo',
            alamat: 'Jl. Demo No. 1',
            bannerUrl: '',
            sheetId: CONFIG.reportToken ?? '',
            slug: slug ?? 'demo',
            waAdmin: '',
          };
          if (!cancelled) {
            setForm({ nama: demo.nama, alamat: demo.alamat, bannerUrl: demo.bannerUrl });
            setAwal({ nama: demo.nama, alamat: demo.alamat, bannerUrl: demo.bannerUrl });
            setSheetId(demo.sheetId ?? '');
            if (demo.bannerUrl) setBannerPreview(demo.bannerUrl);
            setLoading(false);
          }
        } else {
          const base = CONFIG.reportServerUrl.replace(/\/$/, '');
          const url = `${base}/api/rt-profile/by-slug?slug=${encodeURIComponent(slug || '')}`;
          const res = await fetch(url);
          const json = (await res.json().catch(() => null)) as { data?: RtProfile } | null;
          const data = json?.data;
          if (!data) throw new Error('Profil tidak ditemukan');
          if (!cancelled) {
            setForm({ nama: data.nama || '', alamat: data.alamat || '', bannerUrl: data.bannerUrl || '' });
            setAwal({ nama: data.nama || '', alamat: data.alamat || '', bannerUrl: data.bannerUrl || '' });
            setSheetId(data.sheetId || '');
            if (data.bannerUrl) setBannerPreview(data.bannerUrl);
            setLoading(false);
          }
        }
      } catch (e) {
        if (!cancelled) {
          setError((e as Error).message);
          setLoading(false);
        }
      }
    };
    void fetchProfile();
    return () => { cancelled = true; };
  }, [isLoggedIn, slug]);

  const onPickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('File harus JPG/PNG');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Maksimal 5 MB');
      return;
    }
    setBannerFile(file);
    const url = URL.createObjectURL(file);
    setBannerPreview(url);
    setError(null);
  };

  const uploadBannerIfNeeded = async (): Promise<string | null> => {
    if (!bannerFile) return form.bannerUrl || null;
    if (!CONFIG.reportServerUrl || CONFIG.useLocalData) return bannerPreview;
    const base = CONFIG.reportServerUrl.replace(/\/$/, '');
    const dataBase64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve((reader.result as string).split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(bannerFile);
    });
    const token = getAdminToken() || '';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const url = `${base}/api/files${rtId ? `?rtId=${rtId}` : ''}`;
    const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ mimeType: bannerFile.type, dataBase64 }) });
    const json = (await res.json().catch(() => null)) as { data?: { id: string; url: string }; message?: string } | null;
    if (!res.ok) throw new Error(json?.message || `Upload gagal ${res.status}`);
    return json?.data?.url || '';
  };

  const onSave = async () => {
    setError(null);
    setToast(null);
    const diff: Record<string, string> = {};
    const namaTrim = form.nama.trim();
    const alamatTrim = form.alamat.trim();
    let bannerUrlToSend: string | null = null;
    try {
      bannerUrlToSend = await uploadBannerIfNeeded();
    } catch (e) {
      setError((e as Error).message);
      return;
    }
    const bannerTrim = (bannerUrlToSend ?? form.bannerUrl).trim();
    if (namaTrim !== awal.nama.trim()) diff.nama = namaTrim;
    if (alamatTrim !== awal.alamat.trim()) diff.alamat = alamatTrim;
    if (bannerTrim !== awal.bannerUrl.trim()) diff.bannerUrl = bannerTrim;
    if (!Object.keys(diff).length) {
      setToast('Tidak ada perubahan');
      return;
    }
    setSaving(true);
    try {
      if (!CONFIG.reportServerUrl || CONFIG.useLocalData) {
        const newEntry = {
          id: entry?.id ?? 1,
          nama: (diff.nama as string) ?? awal.nama,
          alamat: (diff.alamat as string) ?? awal.alamat,
          bannerUrl: (diff.bannerUrl as string) ?? awal.bannerUrl,
          waAdmin: entry?.waAdmin ?? '',
          slug: entry?.slug ?? slug ?? '',
          sheetId: entry?.sheetId ?? sheetId ?? null,
        };
        setEntry(newEntry as never);
        setAwal({ nama: newEntry.nama, alamat: newEntry.alamat, bannerUrl: newEntry.bannerUrl });
        setForm({ nama: newEntry.nama, alamat: newEntry.alamat, bannerUrl: newEntry.bannerUrl });
        setBannerFile(null);
        setToast('Perubahan disimpan (demo)');
        return;
      }
      const base = CONFIG.reportServerUrl.replace(/\/$/, '');
      const token = getAdminToken() || '';
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const url = `${base}/api/rt-profile${rtId ? `?id=${rtId}` : ''}`;
      const res = await fetch(url, { method: 'PUT', headers, body: JSON.stringify(diff) });
      const json = (await res.json().catch(() => null)) as { data?: RtProfile; message?: string } | null;
      if (!res.ok) throw new Error(json?.message || `Gagal simpan ${res.status}`);
      const data = json?.data;
      if (data) {
        setAwal({ nama: data.nama || '', alamat: data.alamat || '', bannerUrl: data.bannerUrl || '' });
        setForm({ nama: data.nama || '', alamat: data.alamat || '', bannerUrl: data.bannerUrl || '' });
        setBannerFile(null);
        setEntry({
          id: data.id, nama: data.nama || '', alamat: data.alamat || '',
          bannerUrl: data.bannerUrl || '', waAdmin: data.waAdmin || '',
          slug: data.slug || slug || '', sheetId: data.sheetId || null,
        });
      }
      setToast('Profil berhasil diperbarui');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <Card sx={{ p: 4, textAlign: 'center', borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
        <Typography sx={{ color: 'text.secondary', mb: 2 }}>Belum login pengurus.</Typography>
        <Button variant="contained" onClick={() => navigate(slug ? paths.admin.login(slug) : paths.share.root)} sx={{ textTransform: 'none' }}>
          Masuk
        </Button>
      </Card>
    );
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress sx={{ color: 'primary.main' }} />
      </Box>
    );
  }

  return (
    <Stack spacing={1.5}>
      {/* Page Header */}
      <Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary', mb: 0.25 }}>
          Profil RT
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          Kelola identitas dan informasi RT yang ditampilkan kepada warga.
        </Typography>
      </Box>

      {/* Informasi RT */}
      <Card sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <Box sx={{ px: 2, py: 1.25, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', fontSize: 13 }}>
            Informasi RT
          </Typography>
        </Box>
        <Stack spacing={0}>
          <Box sx={{ px: 2, py: 1.25, borderBottom: '1px solid', borderColor: 'divider' }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', mb: 0.5, display: 'block', fontWeight: 500, fontSize: 11 }}>
              Nama RT
            </Typography>
            <TextField
              value={form.nama}
              onChange={(e) => setForm((s) => ({ ...s, nama: e.target.value }))}
              fullWidth
              size="small"
              placeholder="Masukkan nama RT"
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5, fontSize: 13 } }}
            />
          </Box>
          <Box sx={{ px: 2, py: 1.25 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', mb: 0.5, display: 'block', fontWeight: 500, fontSize: 11 }}>
              Alamat
            </Typography>
            <TextField
              value={form.alamat}
              onChange={(e) => setForm((s) => ({ ...s, alamat: e.target.value }))}
              fullWidth
              size="small"
              multiline
              minRows={2}
              placeholder="Masukkan alamat RT"
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5, fontSize: 13 } }}
            />
          </Box>
        </Stack>
      </Card>

      {/* Foto Latar */}
      <Card sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <Box sx={{ px: 2, py: 1.25, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', fontSize: 13 }}>
            Foto Latar
          </Typography>
        </Box>
        <Box sx={{ p: 2 }}>
          {bannerPreview ? (
            <Box>
              <Box
                component="img"
                src={bannerPreview}
                alt="Banner"
                sx={{
                  width: '100%',
                  height: 120,
                  objectFit: 'cover',
                  borderRadius: 1.5,
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              />
              <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                <Button
                  component="label"
                  variant="outlined"
                  size="small"
                  startIcon={<Iconify icon="solar:pen-bold" width={12} />}
                  sx={{ textTransform: 'none', borderRadius: 1.5, borderColor: 'divider', color: 'text.secondary', fontSize: 11, py: 0.5 }}
                >
                  Ganti Foto
                  <input type="file" hidden accept="image/jpeg,image/png" onChange={onPickFile} />
                </Button>
                <Button
                  size="small"
                  startIcon={<Iconify icon="solar:trash-bin-trash-bold" width={12} />}
                  onClick={() => { setBannerFile(null); setBannerPreview(null); setForm((s) => ({ ...s, bannerUrl: '' })); }}
                  sx={{ textTransform: 'none', borderRadius: 1.5, color: 'error.main', fontSize: 11, py: 0.5 }}
                >
                  Hapus
                </Button>
              </Box>
            </Box>
          ) : (
            <Box
              sx={{
                border: '2px dashed',
                borderColor: 'divider',
                borderRadius: 2,
                py: 2.5,
                px: 2,
                textAlign: 'center',
                bgcolor: 'action.hover',
              }}
            >
              <Iconify icon="solar:gallery-wide-bold" width={36} sx={{ color: 'text.disabled', mb: 0.75 }} />
              <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary', mb: 0.25, fontSize: 13 }}>
                Belum ada foto latar
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1.5, fontSize: 11 }}>
                JPG/PNG, maks. 5 MB
              </Typography>
              <Button
                component="label"
                variant="contained"
                size="small"
                startIcon={<Iconify icon="solar:download-bold" width={12} />}
                sx={{ textTransform: 'none', borderRadius: 1.5, bgcolor: 'primary.main', fontSize: 11, py: 0.5, '&:hover': { bgcolor: 'primary.dark' } }}
              >
                Pilih Foto
                <input type="file" hidden accept="image/jpeg,image/png" onChange={onPickFile} />
              </Button>
            </Box>
          )}
        </Box>
      </Card>

      {/* Google Sheets */}
      <Card sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <Box sx={{ px: 2, py: 1.25, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', fontSize: 13 }}>
            Google Sheets
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: 11 }}>
            Spreadsheet yang digunakan RT untuk menyimpan dan menyinkronkan data.
          </Typography>
        </Box>
        <Box sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
            <TextField
              value={sheetId}
              InputProps={{
                readOnly: true,
                sx: { fontFamily: 'monospace', fontSize: 12 },
              }}
              fullWidth
              size="small"
              placeholder="Sheet ID"
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5 } }}
            />
            {sheetId && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<Iconify icon="solar:export-bold" width={12} />}
                onClick={() => window.open(`https://docs.google.com/spreadsheets/d/${sheetId}`, '_blank')}
                sx={{ textTransform: 'none', borderRadius: 1.5, borderColor: 'divider', color: 'text.secondary', flexShrink: 0, fontSize: 11, py: 0.5 }}
              >
                Buka
              </Button>
            )}
          </Box>

          <Accordion variant="outlined" sx={{ borderRadius: 1.5, '&::before': { display: 'none' } }}>
            <AccordionSummary expandIcon={<Typography sx={{ fontSize: 16, fontWeight: 700, lineHeight: 1, color: 'text.secondary' }}>&#8964;</Typography>}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500, fontSize: 11 }}>
                Bagaimana cara mendapatkan Sheet ID?
              </Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.6, fontSize: 11 }}>
                Buka Google Sheets → lihat URL: https://docs.google.com/spreadsheets/d/<b>SheetID</b>/edit — salin bagian SheetID. Pastikan sheet sudah di-share ke service account bot sebagai Editor.
              </Typography>
            </AccordionDetails>
          </Accordion>
        </Box>
      </Card>

      {/* Toast/Error */}
      {error && (
        <Alert severity="error" sx={{ borderRadius: 1.5, fontSize: 13 }}>{error}</Alert>
      )}
      {toast && (
        <Alert severity="success" sx={{ borderRadius: 1.5, fontSize: 13 }}>{toast}</Alert>
      )}

      {/* Save Button */}
      <Button
        variant="contained"
        fullWidth
        onClick={onSave}
        disabled={saving}
        startIcon={saving ? <CircularProgress size={14} sx={{ color: 'white' }} /> : <Iconify icon="solar:check-circle-bold" width={16} />}
        sx={{
          bgcolor: 'primary.main',
          color: 'common.white',
          borderRadius: 2,
          py: 1,
          fontWeight: 600,
          textTransform: 'none',
          fontSize: 13,
          '&:hover': { bgcolor: 'primary.dark' },
          '&:disabled': { bgcolor: 'grey.200', color: 'grey.500' },
        }}
      >
        {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
      </Button>
    </Stack>
  );
}