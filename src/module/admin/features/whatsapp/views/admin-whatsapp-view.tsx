import { useParams } from 'react-router';
import { useRef, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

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
      <Stack spacing={2}>
        <Card sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none', overflow: 'hidden' }}>
          <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider', textAlign: 'center' }}>
            <Typography variant="subtitle1" fontWeight={700} color="success.main">
              Terhubung ke WhatsApp
            </Typography>
          </Box>
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Nomor {entry?.waAdmin} terhubung. Notifikasi akan terkirim otomatis.
            </Typography>
          </Box>
        </Card>
      </Stack>
    );
  }

  return (
    <Stack spacing={2}>
      <Card sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none', overflow: 'hidden' }}>
        <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider', textAlign: 'center' }}>
          <Typography variant="subtitle1" fontWeight={700}>
            Sambungkan WhatsApp
          </Typography>
        </Box>
        <Box sx={{ p: 3, textAlign: 'center' }}>
          <Box
            sx={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              bgcolor: 'grey.100',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 2,
            }}
          >
            <Typography variant="h4">📱</Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Sambungkan nomor WhatsApp RT supaya notifikasi infaq & wakaf bisa terkirim otomatis ke donatur.
          </Typography>
          <Button
            variant="contained"
            fullWidth
            sx={{ py: 1.2, bgcolor: 'primary.main', '&:hover': { bgcolor: 'primary.dark' } }}
            onClick={() => {
              setPhase('connecting');
              if (timerRef.current) clearTimeout(timerRef.current);
              timerRef.current = setTimeout(() => setPhase('connected'), 1500);
            }}
            disabled={phase === 'connecting'}
          >
            {phase === 'connecting' ? 'Menghubungkan...' : 'Mulai Hubungkan'}
          </Button>
          {phase === 'connected' ? (
            <Typography variant="caption" color="success.main" sx={{ mt: 1, display: 'block' }}>
              Simulasi terhubung — integrasi hubung.id menyusul di BE.
            </Typography>
          ) : null}
        </Box>
      </Card>
    </Stack>
  );
}