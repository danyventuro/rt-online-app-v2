import type { RtProfile } from '../types';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';

import { useTranslate } from 'src/locales';
import { Iconify } from 'src/shared/ui/iconify';

import { loginRtProfile } from '../api';
import { shareRtFallback } from '../data/beranda';
import { SharePhotoHeader } from './share-photo-header';
import { setActiveRt, markShareUnlocked } from '../hooks/use-active-rt';
import { ShareReportShell, ShareReportMessage, SHARE_HERO_OVERLAP_MT } from './share-report-shell';

// ----------------------------------------------------------------------
// Halaman share tetap bisa dibuka siapa saja, tapi isinya digembok: hero foto
// perumahan tetap tampil, konten diganti kartu berisi form password yang
// dibagikan pengurus RT. Submit -> resolve RT lewat POST /api/rt-profile/login
// (RTOnline-Express) -> onEnter(profile) membuka konten untuk page load ini
// saja (state di share routes, refresh = gembok lagi). Sengaja tidak
// bercabang pada `authenticated`: mode local data auto sign-in, jadi gate
// berbasis auth tidak akan pernah kelihatan.
//
// Login sukses juga menandai flag sesi tab (markShareUnlocked) supaya
// refresh halaman ber-gate tidak melempar balik ke /login — flag ini TIDAK
// ditulis oleh jalur slug publik, jadi link /:slug/beranda tetap tidak bisa
// membuka halaman lain.

export function ShareAuthGate({ onEnter }: { onEnter: (profile: RtProfile) => void }) {
  const { t } = useTranslate('share-report');

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const { profile, token } = await loginRtProfile(password.trim());
      markShareUnlocked(profile, token);
      setActiveRt(profile);
      onEnter(profile);
    } catch {
      setError(t('gate.invalidPassword'));
      setSubmitting(false);
    }
  };

  const hero = <SharePhotoHeader title="" />;

  return (
    <ShareReportShell title={shareRtFallback.housingName} hero={hero} nav={false}>
      <Box sx={{ mt: SHARE_HERO_OVERLAP_MT, position: 'relative', zIndex: 1 }}>
        <ShareReportMessage
          icon="lock"
          color="info"
          title={t('gate.title')}
          detail={t('gate.subtitle')}
          action={
            <Stack
              spacing={2}
              component="form"
              onSubmit={handleSubmit}
              sx={{ maxWidth: 360, mx: 'auto', textAlign: 'left' }}
            >
              {error ? <Alert severity="error">{error}</Alert> : null}

              <TextField
                autoFocus
                fullWidth
                name="password"
                autoComplete="current-password"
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
                loading={submitting}
                disabled={!password.trim()}
                endIcon={<Iconify icon="solar:alt-arrow-right-linear" />}
              >
                {t('gate.submit')}
              </Button>
            </Stack>
          }
        />
      </Box>
    </ShareReportShell>
  );
}
