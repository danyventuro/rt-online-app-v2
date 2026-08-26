import { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Container from '@mui/material/Container';

import { paths } from 'src/routes/paths';

import { useAdminAuth } from '../../auth/hooks/use-admin-auth';

export function AdminWhatsappView() {
  const { slug } = useParams() as { slug?: string };
  const navigate = useNavigate();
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
      <Container maxWidth="sm" sx={{ py: 3 }}>
        <Stack spacing={2}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Button onClick={() => navigate(slug ? paths.admin.home(slug) : paths.share.root)}>{'←'}</Button>
            <Typography variant="h6" sx={{ flexGrow: 1, textAlign: 'center' }}>
              Sambungkan WhatsApp
            </Typography>
            <Box sx={{ width: 64 }} />
          </Box>
          <Card sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="subtitle1" color="success.main">
              Terhubung ke WhatsApp
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Nomor {entry?.waAdmin} terhubung. Notifikasi akan terkirim otomatis.
            </Typography>
            <Button sx={{ mt: 2 }} onClick={() => navigate(slug ? paths.admin.home(slug) : paths.share.root)}>
              Kembali ke Menu
            </Button>
          </Card>
        </Stack>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ py: 3 }}>
      <Stack spacing={2}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Button onClick={() => navigate(slug ? paths.admin.home(slug) : paths.share.root)}>{'←'}</Button>
          <Typography variant="h6" sx={{ flexGrow: 1, textAlign: 'center' }}>
            Sambungkan WhatsApp
          </Typography>
          <Box sx={{ width: 64 }} />
        </Box>

        <Card sx={{ p: 3, textAlign: 'center' }}>
          <Box
            sx={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              bgcolor: 'background.neutral',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 2,
            }}
          >
            <Typography variant="h4">📱</Typography>
          </Box>
          <Typography variant="subtitle1">Belum Terhubung ke WhatsApp</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Sambungkan nomor WhatsApp RT supaya notifikasi infaq & wakaf bisa terkirim otomatis ke donatur.
          </Typography>
          <Button
            variant="contained"
            fullWidth
            sx={{ mt: 2 }}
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
        </Card>

        <Button variant="text" onClick={() => navigate(slug ? paths.admin.home(slug) : paths.share.root)}>
          Kembali ke Menu
        </Button>
      </Stack>
    </Container>
  );
}
