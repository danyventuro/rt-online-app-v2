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

import { Iconify } from 'src/shared/ui/iconify';

import * as api from '../api';

export function AdminPeraturanDetailPage() {
  const { id } = useParams() as { id?: string };
  const navigate = useNavigate();
  const [item, setItem] = useState<Peraturan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchItem = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const items = await api.listPeraturan();
      const found = items.find((i) => String(i.id) === String(id));
      if (!found) throw new Error('Peraturan tidak ditemukan');
      setItem(found);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void fetchItem();
  }, [fetchItem]);

  if (loading) {
    return (
      <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress sx={{ color: '#2563EB' }} size={28} />
      </Box>
    );
  }

  if (error || !item) {
    return (
      <Stack spacing={2}>
        <Button
          startIcon={<Iconify icon="solar:alt-arrow-left-bold" width={16} />}
          onClick={() => navigate(-1)}
          sx={{ textTransform: 'none', color: '#64748B', alignSelf: 'flex-start', fontSize: 13 }}
        >
          Kembali
        </Button>
        <Alert severity="error" sx={{ borderRadius: 2 }}>
          {error || 'Peraturan tidak ditemukan'}
        </Alert>
      </Stack>
    );
  }

  const isPdf = item.file_url?.toLowerCase().endsWith('.pdf');

  return (
    <Stack spacing={2}>
      <Button
        startIcon={<Iconify icon="solar:alt-arrow-left-bold" width={16} />}
        onClick={() => navigate(-1)}
        sx={{ textTransform: 'none', color: '#64748B', alignSelf: 'flex-start', fontSize: 13 }}
      >
        Kembali
      </Button>

      <Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0F172A' }}>
          {item.judul}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, mt: 0.5, alignItems: 'center' }}>
          {item.kategori && (
            <Box sx={{ px: 1, py: 0.25, borderRadius: 1, bgcolor: '#EFF6FF', color: '#2563EB', fontSize: 11, fontWeight: 500 }}>
              {item.kategori}
            </Box>
          )}
          <Typography variant="caption" sx={{ color: '#94A3B8' }}>
            {new Date(item.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
          </Typography>
        </Box>
      </Box>

      {item.ringkasan && (
        <Card sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'grey.200', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 500, display: 'block', mb: 0.5 }}>
            Ringkasan
          </Typography>
          <Typography variant="body2" sx={{ color: '#0F172A', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
            {item.ringkasan}
          </Typography>
        </Card>
      )}

      {item.file_url && (
        <Card sx={{ borderRadius: 2, border: '1px solid', borderColor: 'grey.200', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <Box sx={{ px: 2, py: 1.25, borderBottom: '1px solid', borderColor: 'grey.100', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#0F172A', fontSize: 13 }}>
              {isPdf ? 'Dokumen PDF' : 'File'}
            </Typography>
            <Button
              size="small"
              startIcon={<Iconify icon="solar:export-bold" width={12} />}
              onClick={() => window.open(item.file_url, '_blank')}
              sx={{ textTransform: 'none', color: '#2563EB', fontSize: 11 }}
            >
              Buka di Tab Baru
            </Button>
          </Box>
          {isPdf ? (
            <Box sx={{ width: '100%', minHeight: '70vh' }}>
              <iframe
                src={`${item.file_url}#toolbar=0`}
                title={item.judul}
                style={{ width: '100%', height: '70vh', border: 'none' }}
              />
            </Box>
          ) : (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="body2" sx={{ color: '#64748B', mb: 1 }}>
                File ini tidak dapat ditampilkan langsung.
              </Typography>
              <Button
                variant="contained"
                size="small"
                startIcon={<Iconify icon="solar:export-bold" width={14} />}
                onClick={() => window.open(item.file_url, '_blank')}
                sx={{ textTransform: 'none', borderRadius: 1.5, bgcolor: '#2563EB', '&:hover': { bgcolor: '#1D4ED8' } }}
              >
                Buka File
              </Button>
            </Box>
          )}
        </Card>
      )}

      {item.image_url && !isPdf && (
        <Card sx={{ borderRadius: 2, border: '1px solid', borderColor: 'grey.200', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <Box
            component="img"
            src={item.image_url}
            alt={item.judul}
            sx={{ width: '100%', maxHeight: 300, objectFit: 'contain', bgcolor: 'grey.50' }}
          />
        </Card>
      )}
    </Stack>
  );
}