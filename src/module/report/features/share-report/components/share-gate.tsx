import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';

import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';
import { Iconify } from 'src/shared/ui/iconify';

import { unlockShareReport } from '../constant';
import { ShareReportFirstLoad, ShareReportMotionItem } from './share-report-motion';

// ----------------------------------------------------------------------
// Password gate di depan semua halaman share. Warga wajib masuk sebelum
// melihat data keuangan / warga RT. Full-screen, senada ShareReportShell.

type ShareGateProps = {
  onUnlock: () => void;
};

export function ShareGate({ onUnlock }: ShareGateProps) {
  const { t } = useTranslate('share-report');

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // ponytail: gate sandi belum aktif — apa pun yang disubmit (termasuk
    // kosong / random) lolos. Aktifkan validasi asli di sini saat BE /
    // kata sandi sudah siap, mis. `if (password !== expected) { setError(); return; }`
    unlockShareReport();
    onUnlock();
  };

  return (
    <Box
      component="main"
      data-share-report-root
      sx={{
        // 100dvh + overflow hidden: fit viewport, no scroll di mobile (dvh ikut
        // bar browser yang muncul/hilang, beda dari 100vh yang overflow).
        height: '100dvh',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.neutral',
        p: { xs: 2, sm: 3 },
      }}
    >
      <ShareReportFirstLoad sx={{ width: 1, maxWidth: 440, minWidth: 0 }}>
        <Card sx={{ width: 1, maxWidth: 440, minWidth: 0, overflow: 'hidden' }}>
          {/* Kolom form */}
          <Box sx={{ minWidth: 0, p: { xs: 3, sm: 5 } }}>
            <ShareReportMotionItem sx={{ minWidth: 0 }}>
              <Stack spacing={3} component="form" onSubmit={handleSubmit}>
                <Box
                  component="img"
                  alt="RT Online"
                  src={`${CONFIG.assetsDir}/logo/rtonline-logo.png`}
                  sx={{ height: 40, alignSelf: 'center' }}
                />

                <Stack spacing={1} sx={{ textAlign: 'center' }}>
                  <Typography component="h1" variant="h5">
                    {t('gate.title')}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {t('gate.subtitle')}
                  </Typography>
                </Stack>

                <TextField
                  autoFocus
                  fullWidth
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  type={showPassword ? 'text' : 'password'}
                  label={t('gate.passwordLabel')}
                  placeholder={t('gate.passwordPlaceholder')}
                  slotProps={{
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            edge="end"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={t(showPassword ? 'gate.hidePassword' : 'gate.showPassword')}
                          >
                            <Iconify
                              icon={showPassword ? 'solar:eye-bold' : 'solar:eye-closed-bold'}
                            />
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                <Button
                  fullWidth
                  size="large"
                  type="submit"
                  variant="contained"
                  endIcon={<Iconify icon="solar:alt-arrow-right-linear" />}
                >
                  {t('gate.submit')}
                </Button>
              </Stack>
            </ShareReportMotionItem>
          </Box>
        </Card>
      </ShareReportFirstLoad>
    </Box>
  );
}
