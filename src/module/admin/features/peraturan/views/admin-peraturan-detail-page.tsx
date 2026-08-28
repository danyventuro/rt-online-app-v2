import type { Peraturan } from '../api';

import { useParams, useNavigate } from 'react-router';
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

export function AdminPeraturanDetailPage() {
  const { slug, id } = useParams() as { slug?: string; id?: string };
  const navigate = useNavigate();
  const { entry } = useAdminAuth(slug);
  const sheetId = entry?.sheetId ?? null;
  const [item, setItem] = useState<Peraturan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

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
      return undefined;
    }
    // Normalisasi http→https untuk data lama, dan fetch sebagai blob agar lolos X-Frame-Options SAMEORIGIN
    const rawUrl = item.file_url.startsWith('http://') ? `https://${item.file_url.slice(7)}` : item.file_url;
    const base = CONFIG.reportServerUrl;
    if (base && new URL(rawUrl, base).origin !== new URL(base).origin) {
      setBlobUrl(null);
      return undefined;
    }
    let cancelled = false;
    let objectUrl: string | null = null;
    fetch(rawUrl, { credentials: 'omit' })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.blob();
      })
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setBlobUrl(null);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [item?.file_url]);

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
        <Button
          startIcon={<Iconify icon="solar:alt-arrow-left-bold" width={16} />}
          onClick={() => navigate(-1)}
          sx={{ textTransform: 'none', color: 'text.secondary', alignSelf: 'flex-start', fontSize: 13 }}
        >
          Kembali
        </Button>
        <Alert severity="error" sx={{ borderRadius: 2 }}>
          {error || 'Peraturan tidak ditemukan'}
        </Alert>
      </Stack>
    );
  }

  // file_url dari /api/files/:id tidak punya ekstensi .pdf — anggap PDF bila url ada
  const isPdf = !!item.file_url;

  return (
    <Stack spacing={2}>
      <Button
        startIcon={<Iconify icon="solar:alt-arrow-left-bold" width={16} />}
        onClick={() => navigate(-1)}
        sx={{ textTransform: 'none', color: 'text.secondary', alignSelf: 'flex-start', fontSize: 13 }}
      >
        Kembali
      </Button>

      <Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
          {item.judul}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, mt: 0.5, alignItems: 'center' }}>
          {item.kategori && (
            <Box sx={{ px: 1, py: 0.25, borderRadius: 1, bgcolor: 'primary.lighter', color: 'primary.main', fontSize: 11, fontWeight: 500 }}>
              {item.kategori}
            </Box>
          )}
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
              onClick={() => window.open(item.file_url, '_blank')}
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
                onClick={() => window.open(item.file_url, '_blank')}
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