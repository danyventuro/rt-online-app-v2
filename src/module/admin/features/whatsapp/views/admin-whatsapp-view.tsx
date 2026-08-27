import { useParams } from 'react-router';
import { useRef, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { Iconify } from 'src/shared/ui/iconify';

import { useAdminAuth } from '../../auth/hooks/use-admin-auth';

export function AdminWhatsappView() {
  const { slug } = useParams() as { slug?: string };
  const { entry } = useAdminAuth(slug);
  const [phase, setPhase] = useState<'idle' | 'connecting' | 'connected'>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  const isConnected = !!entry?.waAdmin;

  if (isConnected) {
    return (
      <Stack spacing={3}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
            WhatsApp
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Status koneksi WhatsApp RT.
          </Typography>
        </Box>

        <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Box
              sx={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                bgcolor: 'success.lighter',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mx: 'auto',
                mb: 2,
              }}
            >
              <Iconify icon="solar:check-circle-bold" width={40} sx={{ color: 'success.main' }} />
            </Box>

            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.5,
                px: 2,
                py: 0.75,
                borderRadius: 1,
                bgcolor: 'success.lighter',
                color: 'success.main',
                fontSize: 12,
                fontWeight: 600,
                mb: 2,
              }}
            >
              TERHUBUNG
            </Box>

            <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.primary', mb: 0.5 }}>
              WhatsApp Terhubung
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
              Nomor WhatsApp RT dan siap menerima notifikasi otomatis.
            </Typography>

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1,
                p: 2,
                bgcolor: 'action.hover',
                borderRadius: 2,
              }}
            >
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Nomor WhatsApp
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary', fontFamily: 'monospace' }}>
                {entry?.waAdmin}
              </Typography>
            </Box>
          </Box>
        </Card>
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
          WhatsApp
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Hubungkan nomor WhatsApp RT untuk mengaktifkan notifikasi otomatis.
        </Typography>
      </Box>

      <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <Box sx={{ p: 4, textAlign: 'center' }}>
          <Box
            sx={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              bgcolor: 'primary.lighter',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 2,
            }}
          >
            <Iconify icon="solar:smartphone-2-bold" width={36} sx={{ color: 'primary.main' }} />
          </Box>

          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.5,
              px: 2,
              py: 0.75,
              borderRadius: 1,
              bgcolor: 'error.lighter',
              color: 'error.main',
              fontSize: 12,
              fontWeight: 600,
              mb: 2,
            }}
          >
            BELUM TERHUBUNG
          </Box>

          <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.primary', mb: 0.5 }}>
            Hubungkan WhatsApp
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
            Hubungkan nomor WhatsApp RT untuk mengaktifkan notifikasi otomatis.
          </Typography>

          <Button
            variant="contained"
            fullWidth
            onClick={() => {
              setPhase('connecting');
              if (timerRef.current) clearTimeout(timerRef.current);
              timerRef.current = setTimeout(() => setPhase('connected'), 2000);
            }}
            disabled={phase === 'connecting'}
            startIcon={phase === 'connecting' ? <CircularProgress size={16} sx={{ color: 'white' }} /> : <Iconify icon="solar:smartphone-2-bold" width={18} />}
            sx={{
              bgcolor: 'primary.main',
              color: 'common.white',
              borderRadius: 2,
              py: 1.5,
              fontWeight: 600,
              textTransform: 'none',
              '&:hover': { bgcolor: 'primary.dark' },
              '&:disabled': { bgcolor: 'grey.200', color: 'grey.500' },
            }}
          >
            {phase === 'connecting' ? 'Menghubungkan...' : 'Hubungkan WhatsApp'}
          </Button>

          {phase === 'connected' && (
            <Box
              sx={{
                mt: 2,
                p: 2,
                bgcolor: 'success.lighter',
                borderRadius: 2,
                display: 'flex',
                alignItems: 'center',
                gap: 1,
              }}
            >
              <Iconify icon="solar:check-circle-bold" width={18} sx={{ color: 'success.main', flexShrink: 0 }} />
              <Typography variant="caption" sx={{ color: 'success.main' }}>
                Simulasi terhubung — integrasi hubung.id menyusul di BE.
              </Typography>
            </Box>
          )}
        </Box>
      </Card>

      <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <Box sx={{ p: 2.5 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', mb: 1 }}>
            Langkah Hubungkan
          </Typography>
          <Stack spacing={1.5}>
            {[
              { step: '1', title: 'Masukkan nomor WhatsApp', desc: 'Nomor yang akan digunakan untuk notifikasi' },
              { step: '2', title: 'Scan QR / Pairing Code', desc: 'Ikuti instruksi yang muncul di layar' },
              { step: '3', title: 'Terhubung', desc: 'WhatsApp RT siap menerima notifikasi' },
            ].map((item) => (
              <Box key={item.step} sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                <Box
                  sx={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    bgcolor: 'primary.lighter',
                    color: 'primary.main',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 12,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {item.step}
                </Box>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 500, color: 'text.primary' }}>
                    {item.title}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {item.desc}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Stack>
        </Box>
      </Card>
    </Stack>
  );
}