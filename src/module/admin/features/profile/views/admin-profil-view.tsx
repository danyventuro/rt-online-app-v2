import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Container from '@mui/material/Container';
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';

import { paths } from 'src/routes/paths';
import { CONFIG } from 'src/shared/config';

import { useAdminAuth } from '../../auth/hooks/use-admin-auth';

type RtProfile = {
  id: number | null;
  nama: string;
  alamat: string;
  bannerUrl: string;
  sheetId: string | null;
  slug: string;
  waAdmin: string;
};

const STORAGE_SECRET = 'rtonline_admin_secret';

export function AdminProfilView() {
  const { slug } = useParams() as { slug?: string };
  const navigate = useNavigate();
  const { entry, isLoggedIn, setEntry, logout } = useAdminAuth(slug);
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
  const authFetchRef = useRef<() => void>(() => {});

  const rtId = entry?.id ?? null;

  useEffect(() => {
    if (!isLoggedIn) return;
    let cancelled = false;
    const fetchProfile = async () => {
      setLoading(true);
      setError(null);
      try {
        if (!CONFIG.reportServerUrl || CONFIG.useLocalData) {
          const demo: RtProfile = {
            id: entry?.id ?? 1,
            nama: entry?.nama ?? 'RT Demo',
            alamat: entry?.alamat ?? 'Jl. Demo No. 1',
            bannerUrl: entry?.bannerUrl ?? '',
            sheetId: entry?.sheetId ?? CONFIG.reportToken ?? '',
            slug: entry?.slug ?? slug ?? '',
            waAdmin: entry?.waAdmin ?? '',
          };
          if (!cancelled) {
            setForm({ nama: demo.nama, alamat: demo.alamat, bannerUrl: demo.bannerUrl });
            setAwal({ nama: demo.nama, alamat: demo.alamat, bannerUrl: demo.bannerUrl });
            setSheetId(demo.sheetId ?? '');
            if (demo.bannerUrl) setBannerPreview(demo.bannerUrl);
            setLoading(false);
          }
          return;
        }
        const base = CONFIG.reportServerUrl.replace(/\/$/, '');
        const url = `${base}/api/rt-profile/by-slug?slug=${encodeURIComponent(slug || entry?.slug || '')}`;
        const res = await fetch(url);
        const json = (await res.json().catch(() => null)) as { data?: RtProfile } | null;
        const data = json?.data;
        if (!data) throw new Error('Profil tidak ditemukan');
        if (!cancelled) {
          setForm({ nama: data.nama || '', alamat: data.alamat || '', bannerUrl: data.bannerUrl || '' });
          setAwal({ nama: data.nama || '', alamat: data.alamat || '', bannerUrl: data.bannerUrl || '' });
          setSheetId(data.sheetId || '');
          if (data.bannerUrl) setBannerPreview(data.bannerUrl);
          // sync entry biar AdminHome tidak basi
          setEntry({
            id: data.id,
            nama: data.nama || '',
            alamat: data.alamat || '',
            bannerUrl: data.bannerUrl || '',
            waAdmin: data.waAdmin || '',
            slug: data.slug || slug || '',
            sheetId: data.sheetId || null,
          });
          setLoading(false);
        }
      } catch (e) {
        if (!cancelled) {
          setError((e as Error).message);
          setLoading(false);
        }
      }
    };
    fetchProfile();
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, slug, entry, setEntry]);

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
    if (!CONFIG.reportServerUrl || CONFIG.useLocalData) {
      // demo: pakai preview url
      return bannerPreview;
    }
    try {
      const base = CONFIG.reportServerUrl.replace(/\/$/, '');
      const fd = new FormData();
      fd.append('file', bannerFile);
      // secret dari localStorage admin_secret atau VITE_WEBHOOK_SECRET
      const secret = localStorage.getItem(STORAGE_SECRET) || (import.meta.env.VITE_WEBHOOK_SECRET as string) || '';
      const headers: Record<string, string> = {};
      if (secret) headers['X-Webhook-Secret'] = secret;
      // rt_id query agar file ter-scope ke RT yang benar
      const url = `${base}/api/files${rtId ? `?rtId=${rtId}` : ''}`;
      const res = await fetch(url, { method: 'POST', headers, body: fd });
      const json = (await res.json().catch(() => null)) as { data?: { id: string }; fileUrl?: string; url?: string } | null;
      if (!res.ok) throw new Error((json as { message?: string })?.message || `Upload gagal ${res.status}`);
      // BE mengembalikan {data:{id}} dan file diakses via GET /api/files/:id ; kita pakai URL langsung
      const fileId = (json as { data?: { id: string } })?.data?.id;
      if (fileId) return `${base}/api/files/${fileId}`;
      const fileUrl = (json as { fileUrl?: string; url?: string })?.fileUrl || (json as { url?: string })?.url;
      if (fileUrl) return fileUrl;
      throw new Error('Upload tidak mengembalikan URL');
    } catch (e) {
      throw e;
    }
  };

  const onSave = async () => {
    setError(null);
    setToast(null);
    // diff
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
        // demo: update local entry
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
      const secret = localStorage.getItem(STORAGE_SECRET) || (import.meta.env.VITE_WEBHOOK_SECRET as string) || '';
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (secret) headers['X-Webhook-Secret'] = secret;
      const url = `${base}/api/rt-profile${rtId ? `?id=${rtId}` : ''}`;
      const res = await fetch(url, {
        method: 'PUT',
        headers,
        body: JSON.stringify(diff),
      });
      const json = (await res.json().catch(() => null)) as { data?: RtProfile; message?: string } | null;
      if (!res.ok) throw new Error(json?.message || `Gagal simpan ${res.status}`);
      const data = json?.data;
      if (data) {
        setAwal({ nama: data.nama || '', alamat: data.alamat || '', bannerUrl: data.bannerUrl || '' });
        setForm({ nama: data.nama || '', alamat: data.alamat || '', bannerUrl: data.bannerUrl || '' });
        setBannerFile(null);
        setEntry({
          id: data.id,
          nama: data.nama || '',
          alamat: data.alamat || '',
          bannerUrl: data.bannerUrl || '',
          waAdmin: data.waAdmin || '',
          slug: data.slug || slug || '',
          sheetId: data.sheetId || null,
        });
      }
      setToast('Perubahan disimpan');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <Container maxWidth="sm" sx={{ py: 6 }}>
        <Card sx={{ p: 3, textAlign: 'center' }}>
          <Typography>Belum login pengurus.</Typography>
          <Button sx={{ mt: 2 }} variant="contained" onClick={() => navigate(slug ? paths.admin.login(slug) : paths.share.root)}>
            Masuk
          </Button>
        </Card>
      </Container>
    );
  }

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ py: 4 }}>
        <Typography>Memuat profil...</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ py: 3 }}>
      <Stack spacing={2}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Button onClick={() => navigate(slug ? paths.admin.home(slug) : paths.share.root)}>{'←'}</Button>
          <Typography variant="h6" sx={{ flexGrow: 1, textAlign: 'center' }}>
            Pengaturan Profil
          </Typography>
          <Box sx={{ width: 64 }} />
        </Box>

        <Card sx={{ p: 2 }}>
          <Typography variant="overline" color="text.secondary">
            Ubah Data RT
          </Typography>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Nama RT"
              value={form.nama}
              onChange={(e) => setForm((s) => ({ ...s, nama: e.target.value }))}
              fullWidth
              size="small"
            />
            <TextField
              label="Alamat"
              value={form.alamat}
              onChange={(e) => setForm((s) => ({ ...s, alamat: e.target.value }))}
              fullWidth
              size="small"
              multiline
              minRows={2}
            />

            <Box>
              <Typography variant="caption" color="text.secondary">
                Foto Latar (Banner)
              </Typography>
              <Box
                sx={{
                  mt: 1,
                  height: 140,
                  borderRadius: 2,
                  bgcolor: 'background.neutral',
                  border: '1px dashed',
                  borderColor: 'divider',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  position: 'relative',
                }}
              >
                {bannerPreview ? (
                  <Box component="img" src={bannerPreview} alt="Banner" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <Typography variant="caption" color="text.secondary">
                    Belum ada foto latar
                  </Typography>
                )}
              </Box>
              <Button component="label" variant="outlined" fullWidth sx={{ mt: 1 }} size="small">
                Ganti Foto
                <input type="file" hidden accept="image/jpeg,image/png" onChange={onPickFile} />
              </Button>
              <Typography variant="caption" color="text.secondary">
                Format JPG/PNG, maksimal 5 MB.
              </Typography>
            </Box>

            <TextField
              label="Sheet ID"
              value={sheetId}
              InputProps={{
                readOnly: true,
                endAdornment: sheetId ? (
                  <Button
                    size="small"
                    onClick={() => window.open(`https://docs.google.com/spreadsheets/d/${sheetId}`, '_blank')}
                  >
                    Buka
                  </Button>
                ) : null,
              }}
              fullWidth
              size="small"
            />
            <Accordion variant="outlined">
              <AccordionSummary expandIcon={<span>⌄</span>}>
                <Typography variant="caption">Cara dapatkan Sheet ID</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Typography variant="caption" color="text.secondary">
                  Buka Google Sheets → lihat URL: https://docs.google.com/spreadsheets/d/<b>SheetID</b>/edit — salin bagian SheetID. Pastikan sheet sudah di-share ke service account bot sebagai Editor.
                </Typography>
              </AccordionDetails>
            </Accordion>
          </Stack>
        </Card>

        {error ? (
          <Typography variant="body2" color="error">
            {error}
          </Typography>
        ) : null}
        {toast ? (
          <Typography variant="body2" color="success.main">
            {toast}
          </Typography>
        ) : null}

        <Button variant="contained" fullWidth onClick={onSave} disabled={saving} sx={{ bgcolor: 'primary.main' }}>
          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </Button>
        <Button variant="text" color="error" onClick={() => { logout(); navigate(slug ? paths.share.bySlug.beranda(slug) : paths.share.root); }}>
          Keluar dari Akun
        </Button>
      </Stack>
    </Container>
  );
}
