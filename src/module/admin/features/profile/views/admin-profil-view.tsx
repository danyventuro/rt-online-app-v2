import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';
import CircularProgress from '@mui/material/CircularProgress';

import { paths } from 'src/routes/paths';

import { CONFIG } from 'src/shared/config';
import { Iconify } from 'src/shared/ui/iconify';

import { useAdminAuth, getAdminToken } from '../../auth/hooks/use-admin-auth';

const cardSx = {
  borderRadius: 2,
  border: '1px solid',
  borderColor: 'divider',
  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
  overflow: 'hidden',
} as const;

const cardHeaderSx = { px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' } as const;

const fieldSx = { '& .MuiOutlinedInput-root': { borderRadius: 1.5 } } as const;

type RtProfile = {
  id: number | null;
  nama: string;
  alamat: string;
  bannerUrl: string;
  sheetId: string | null;
  slug: string;
  waAdmin: string;
  noHubung: string;
  /** Khusus respons admin (requireSecret) — password saat ini (plaintext BE). */
  password?: string;
  /** Khusus respons admin — penanda PIN sudah diatur (nilai asli ter-hash). */
  hasPin?: boolean;
};

export function AdminProfilView() {
  const { slug } = useParams() as { slug?: string };
  const navigate = useNavigate();
  const { entry, isLoggedIn, setEntry } = useAdminAuth(slug);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [form, setForm] = useState<{ nama: string; alamat: string; bannerUrl: string; pin: string; password: string }>({
    nama: '',
    alamat: '',
    bannerUrl: '',
    pin: '',
    password: '',
  });
  const [awal, setAwal] = useState<{ nama: string; alamat: string; bannerUrl: string; pin: string; password: string }>({
    nama: '',
    alamat: '',
    bannerUrl: '',
    pin: '',
    password: '',
  });
  const [showPin, setShowPin] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [hasPin, setHasPin] = useState(false);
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
            noHubung: '',
          };
          if (!cancelled) {
            setForm({ nama: demo.nama, alamat: demo.alamat, bannerUrl: demo.bannerUrl, pin: '', password: '' });
            setAwal({ nama: demo.nama, alamat: demo.alamat, bannerUrl: demo.bannerUrl, pin: '', password: '' });
            setHasPin(false);
            if (demo.bannerUrl) setBannerPreview(demo.bannerUrl);
            setLoading(false);
          }
        } else {
          const base = CONFIG.reportServerUrl.replace(/\/$/, '');
          const token = getAdminToken() || '';
          // Endpoint admin (requireSecret) — satu-satunya yang mengembalikan
          // password saat ini & hasPin. Kalau rtId belum tersedia, jatuh ke
          // by-slug publik (tanpa kredensial).
          const url = rtId
            ? `${base}/api/rt-profile?id=${rtId}`
            : `${base}/api/rt-profile/by-slug?slug=${encodeURIComponent(slug || '')}`;
          const headers: Record<string, string> = {};
          if (token) headers.Authorization = `Bearer ${token}`;
          const res = await fetch(url, { headers });
          const json = (await res.json().catch(() => null)) as { data?: RtProfile; message?: string } | null;
          const data = json?.data;
          if (!data) throw new Error(json?.message || 'Profil tidak ditemukan');
          if (!cancelled) {
            const currentPassword = data.password || '';
            setForm({ nama: data.nama || '', alamat: data.alamat || '', bannerUrl: data.bannerUrl || '', pin: '', password: currentPassword });
            setAwal({ nama: data.nama || '', alamat: data.alamat || '', bannerUrl: data.bannerUrl || '', pin: '', password: currentPassword });
            setHasPin(!!data.hasPin);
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
  }, [isLoggedIn, slug, rtId]);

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
    // PIN & Password hanya dikirim kalau diisi — untuk alasan keamanan keduanya
    // tidak pernah di-isi-ulang dari server, jadi kosong = "tidak ada perubahan".
    const pinUsulan = form.pin.trim();
    const passwordUsulan = form.password;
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
    if (form.pin !== awal.pin) {
      if (pinUsulan) {
        if (!/^\d{4}$/.test(pinUsulan)) {
          setError('PIN harus tepat 4 digit angka.');
          return;
        }
        diff.pin = pinUsulan;
      }
    }
    if (form.password !== awal.password) {
      if (passwordUsulan) {
        if (passwordUsulan.length < 6) {
          setError('Password baru minimal 6 karakter.');
          return;
        }
        diff.password = passwordUsulan;
      }
    }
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
          noHubung: entry?.noHubung ?? '',
          slug: entry?.slug ?? slug ?? '',
          sheetId: entry?.sheetId ?? null,
        };
        setEntry(newEntry as never);
        setAwal({ nama: newEntry.nama, alamat: newEntry.alamat, bannerUrl: newEntry.bannerUrl, pin: '', password: '' });
        setForm({ nama: newEntry.nama, alamat: newEntry.alamat, bannerUrl: newEntry.bannerUrl, pin: '', password: '' });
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
        // Respons admin mengembalikan password baru; PIN di-hash (tidak bisa
        // dikembalikan), jadi form PIN dikosongkan & state "sudah diatur" di-set.
        const savedPassword = data.password || '';
        setAwal({ nama: data.nama || '', alamat: data.alamat || '', bannerUrl: data.bannerUrl || '', pin: '', password: savedPassword });
        setForm({ nama: data.nama || '', alamat: data.alamat || '', bannerUrl: data.bannerUrl || '', pin: '', password: savedPassword });
        setHasPin(!!data.hasPin);
        setBannerFile(null);
        setEntry({
          id: data.id, nama: data.nama || '', alamat: data.alamat || '',
          bannerUrl: data.bannerUrl || '', waAdmin: data.waAdmin || '',
          noHubung: data.noHubung || '',
          slug: data.slug || slug || '', sheetId: data.sheetId || null,
        });
      }
      const kredensialDiubah = !!diff.pin || !!diff.password;
      setToast(
        kredensialDiubah
          ? 'PIN Warga dan/atau Password Pengurus berhasil diperbarui'
          : 'Profil berhasil diperbarui'
      );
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
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        Kelola identitas dan informasi RT yang ditampilkan kepada warga.
      </Typography>

      {/* Informasi RT */}
      <Card sx={cardSx}>
        <Box sx={cardHeaderSx}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>
            Informasi RT
          </Typography>
        </Box>
        <Stack spacing={2} sx={{ p: 2 }}>
          <TextField
            label="Nama RT"
            value={form.nama}
            onChange={(e) => setForm((s) => ({ ...s, nama: e.target.value }))}
            fullWidth
            sx={fieldSx}
          />
          <TextField
            label="Alamat"
            value={form.alamat}
            onChange={(e) => setForm((s) => ({ ...s, alamat: e.target.value }))}
            fullWidth
            multiline
            minRows={2}
            sx={fieldSx}
          />
          <TextField
            label="PIN Warga (4 digit)"
            value={form.pin}
            onChange={(e) => setForm((s) => ({ ...s, pin: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
            fullWidth
            type={showPin ? 'text' : 'password'}
            placeholder={hasPin ? '•••• (sudah diatur)' : 'Belum diatur'}
            helperText={
              hasPin
                ? 'PIN saat ini sudah diatur — ketik 4 digit angka baru untuk menggantinya.'
                : 'PIN belum diatur — ketik 4 digit angka untuk membuatnya.'
            }
            slotProps={{
              input: {
                inputMode: 'numeric',
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      edge="end"
                      onClick={() => setShowPin((prev) => !prev)}
                      aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                    >
                      <Iconify icon={showPin ? 'solar:eye-closed-bold' : 'solar:eye-bold'} width={18} sx={{ color: 'text.disabled' }} />
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
            sx={fieldSx}
          />
          <TextField
            label="Password Login Pengurus"
            value={form.password}
            onChange={(e) => setForm((s) => ({ ...s, password: e.target.value }))}
            fullWidth
            type={showPw ? 'text' : 'password'}
            placeholder="Password baru pengurus"
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      edge="end"
                      onClick={() => setShowPw((prev) => !prev)}
                      aria-label={showPw ? 'Sembunyikan password' : 'Tampilkan password'}
                    >
                      <Iconify icon={showPw ? 'solar:eye-closed-bold' : 'solar:eye-bold'} width={18} sx={{ color: 'text.disabled' }} />
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
            sx={fieldSx}
          />
        </Stack>
      </Card>

      {/* Foto Latar */}
      <Card sx={cardSx}>
        <Box sx={cardHeaderSx}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>
            Foto Latar
          </Typography>
        </Box>
        <Box sx={{ p: 2 }}>
          {bannerPreview && (
            <Box
              component="img"
              src={bannerPreview}
              alt="Foto latar RT"
              sx={{
                display: 'block',
                width: '100%',
                height: 160,
                objectFit: 'cover',
                borderRadius: 1.5,
                border: '1px solid',
                borderColor: 'divider',
                mb: 1.5,
              }}
            />
          )}

          <Button
            component="label"
            fullWidth
            sx={{
              flexDirection: 'column',
              gap: 0.25,
              py: 1.5,
              textTransform: 'none',
              color: 'text.primary',
              border: '1px dashed',
              borderColor: 'divider',
              borderRadius: 1.5,
              '&:hover': { borderColor: 'primary.main', bgcolor: 'action.hover' },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Iconify icon="solar:gallery-add-bold" width={18} />
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                {bannerPreview ? 'Ganti Foto' : 'Pilih Foto'}
              </Typography>
            </Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', textTransform: 'none' }}>
              Format JPG atau PNG, maksimal 5 MB.
            </Typography>
            <input type="file" hidden accept="image/jpeg,image/png" onChange={onPickFile} />
          </Button>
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
        startIcon={saving ? <CircularProgress size={16} sx={{ color: 'white' }} /> : <Iconify icon="solar:check-circle-bold" width={18} />}
        sx={{
          bgcolor: 'primary.main',
          color: 'common.white',
          borderRadius: 2,
          minHeight: 48,
          fontWeight: 600,
          fontSize: 15,
          textTransform: 'none',
          boxShadow: 'none',
          '&:hover': { bgcolor: 'primary.dark', boxShadow: 'none' },
          '&:disabled': { bgcolor: 'grey.200', color: 'grey.500' },
        }}
      >
        {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
      </Button>
    </Stack>
  );
}