import type { Peraturan } from '../api';

import { useParams } from 'react-router';
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { CONFIG } from 'src/shared/config';
import { Iconify } from 'src/shared/ui/iconify';

import * as api from '../api';
import { useAdminAuth } from '../../auth/hooks/use-admin-auth';

// Normalisasi http→https untuk data lama, lalu URL file milik API ini
// (/api/files/<id>) dipulangkan ke host API saat ini. DB menyimpan URL absolut
// dengan host saat upload — staging & production berbagi satu database, jadi
// host lama (rtonline-api-v2.venturo.pro) harus disejajarkan ke reportServerUrl.
// Hanya URL file milik API ini yang disentuh; URL eksternal lewat apa adanya.
function normalizeApiFileUrl(rawUrl: string, base?: string): string {
  const url = rawUrl.startsWith('http://') ? `https://${rawUrl.slice(7)}` : rawUrl;
  if (!base) return url;
  const own = /^https?:\/\/[^/]+(\/api\/files\/\d+)$/i.exec(url.trim());
  if (!own) return url;
  const baseUrl = new URL(base);
  return `${baseUrl.protocol}//${baseUrl.host}${own[1]}`;
}

export function AdminPeraturanDetailPage() {
  const { slug, id } = useParams() as { slug?: string; id?: string };
  const { entry } = useAdminAuth(slug);
  const sheetId = entry?.sheetId ?? null;
  const [item, setItem] = useState<Peraturan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [blobError, setBlobError] = useState(false);
  const [blobEpoch, setBlobEpoch] = useState(0);

  const fetchItem = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const items = await api.listPeraturan(sheetId);
      const found = items.find((i) => String(i.id) === String(id));
      if (!found) throw new Error('Peraturan tidak ditemukan');
      setItem(found);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [id, sheetId]);

  useEffect(() => {
    if (!item?.file_url) {
      setBlobUrl(null);
      setBlobError(false);
      return undefined;
    }
    // fetch sebagai blob agar render PDF sama-origin (lolos X-Frame-Options
    // SAMEORIGIN dari proxy host lama).
    const base = CONFIG.reportServerUrl;
    const normalizedUrl = normalizeApiFileUrl(item.file_url, base);
    if (base && new URL(normalizedUrl, base).origin !== new URL(base).origin) {
      setBlobUrl(null);
      setBlobError(true);
      return undefined;
    }
    let cancelled = false;
    let objectUrl: string | null = null;
    setBlobError(false);
    fetch(normalizedUrl, { credentials: 'omit' })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.blob();
      })
      .then((blob) => {
        if (cancelled) return;
        if (blob.type && blob.type !== 'application/pdf') {
          // Blob bukan PDF (mis. mime salah) — render iframe tetap gagal;
          // fallback "buka file" di bawah akan ditampilkan.
          throw new Error(`Tipe tidak didukung: ${blob.type}`);
        }
        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) {
          setBlobUrl(null);
          setBlobError(true);
        }
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [item?.file_url, blobEpoch]);

  useEffect(() => {
    void fetchItem();
  }, [fetchItem]);

  if (loading) {
    return (
      <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress sx={{ color: 'primary.main' }} size={28} />
      </Box>
    );
  }

  if (error || !item) {
    return (
      <Stack spacing={2}>
        <Alert severity="error" sx={{ borderRadius: 2 }}>
          {error || 'Peraturan tidak ditemukan'}
        </Alert>
      </Stack>
    );
  }

  // file_url dari /api/files/:id tidak punya ekstensi .pdf — anggap PDF bila url ada
  const isPdf = !!item.file_url;
  const normalizedFileUrl = normalizeApiFileUrl(item.file_url, CONFIG.reportServerUrl);

  return (
    <Stack spacing={2}>
      <Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
          {item.judul}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, mt: 0.5, alignItems: 'center' }}>
          <Typography variant="caption" sx={{ color: 'text.disabled' }}>
            {new Date(item.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
          </Typography>
        </Box>
      </Box>

      {item.ringkasan && (
        <Card sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500, display: 'block', mb: 0.5 }}>
            Ringkasan
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.primary', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
            {item.ringkasan}
          </Typography>
        </Card>
      )}

      {item.file_url && (
        <Card sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <Box sx={{ px: 2, py: 1.25, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', fontSize: 13 }}>
              {isPdf ? 'Dokumen PDF' : 'File'}
            </Typography>
            <Button
              size="small"
              startIcon={<Iconify icon="solar:export-bold" width={12} />}
              onClick={() => window.open(normalizedFileUrl, '_blank')}
              sx={{ textTransform: 'none', color: 'primary.main', fontSize: 11 }}
            >
              Buka di Tab Baru
            </Button>
          </Box>
          {isPdf ? (
            blobUrl ? (
              <Box sx={{ width: '100%', minHeight: '70vh' }}>
                <iframe
                  src={blobUrl}
                  title={item.judul}
                  style={{ width: '100%', height: '70vh', border: 'none' }}
                />
              </Box>
            ) : blobError ? (
              // Fallback saat blob gagal diunduh/dirender (CORS, mime tak
              // didukung, host asing): jangan spinner selamanya — tampilkan
              // pesan + tombol buka langsung + coba lagi.
              <Box sx={{ p: 3, textAlign: 'center' }}>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  PDF gagal dimuat langsung. Gunakan tombol di bawah untuk membukanya.
                </Typography>
                <Stack direction="row" spacing={1} sx={{ justifyContent: 'center', mt: 2 }}>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<Iconify icon="solar:export-bold" width={14} />}
                    onClick={() => window.open(normalizedFileUrl, '_blank')}
                    sx={{ textTransform: 'none', borderRadius: 1.5, bgcolor: 'primary.main', '&:hover': { bgcolor: 'primary.dark' } }}
                  >
                    Buka File
                  </Button>
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<Iconify icon="solar:restart-bold" width={14} />}
                    onClick={() => {
                      setBlobUrl(null);
                      setBlobError(false);
                      setBlobEpoch((epoch) => epoch + 1);
                    }}
                    sx={{ textTransform: 'none', borderRadius: 1.5 }}
                  >
                    Coba Lagi
                  </Button>
                </Stack>
              </Box>
            ) : (
              <Box sx={{ p: 3, textAlign: 'center' }}>
                <CircularProgress size={20} sx={{ color: 'primary.main', mb: 1 }} />
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  Memuat PDF…
                </Typography>
              </Box>
            )
          ) : (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
                File ini tidak dapat ditampilkan langsung.
              </Typography>
              <Button
                variant="contained"
                size="small"
                startIcon={<Iconify icon="solar:export-bold" width={14} />}
                onClick={() => window.open(normalizedFileUrl, '_blank')}
                sx={{ textTransform: 'none', borderRadius: 1.5, bgcolor: 'primary.main', '&:hover': { bgcolor: 'primary.dark' } }}
              >
                Buka File
              </Button>
            </Box>
          )}
        </Card>
      )}

      {item.image_url && !isPdf && (
        <Card sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <Box
            component="img"
            src={item.image_url}
            alt={item.judul}
            sx={{ width: '100%', maxHeight: 300, objectFit: 'contain', bgcolor: 'action.hover' }}
          />
        </Card>
      )}
    </Stack>
  );
}