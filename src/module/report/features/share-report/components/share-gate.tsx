import type { RtProfile } from '../types';

import { useRef, useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { useTranslate } from 'src/locales';
import { Iconify } from 'src/shared/ui/iconify';

import { loginRtProfile } from '../api';
import { shareRtFallback } from '../data/beranda';
import { SharePhotoHeader } from './share-photo-header';
import { setActiveRt, markShareUnlocked } from '../hooks/use-active-rt';
import { ShareReportShell, ShareReportMessage, SHARE_HERO_OVERLAP_MT } from './share-report-shell';

// ----------------------------------------------------------------------
// Halaman share tetap bisa dibuka siapa saja, tapi isinya digembok: hero foto
// perumahan tetap tampil, konten diganti kartu berisi form PIN 4 digit yang
// dibagikan pengurus RT. Submit -> resolve RT lewat POST /api/rt-profile/login
// (RTOnline-Express) -> onEnter(profile) membuka konten untuk page load ini
// saja (state di share routes, refresh = gembok lagi). Sengaja tidak
// bercabang pada `authenticated`: mode local data auto sign-in, jadi gate
// berbasis auth tidak akan pernah kelihatan.
//
// PIN dipakai WARGA (admin tetap login pakai password di halaman pengurus).
// Login sukses juga menandai flag sesi tab (markShareUnlocked) supaya
// refresh halaman ber-gate tidak melempar balik ke /login — flag ini TIDAK
// ditulis oleh jalur slug publik, jadi link /:slug/beranda tetap tidak bisa
// membuka halaman lain.

export function ShareAuthGate({ onEnter }: { onEnter: (profile: RtProfile) => void }) {
  const { t } = useTranslate('share-report');

  const [pin, setPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pinComplete = /^\d{4}$/.test(pin);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!pinComplete) return;
    setSubmitting(true);
    setError(null);
    try {
      const { profile, token } = await loginRtProfile(pin);
      markShareUnlocked(profile, token);
      setActiveRt(profile);
      onEnter(profile);
    } catch {
      setError(t('gate.invalidPin'));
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

              <PinInput
                value={pin}
                onChange={setPin}
                disabled={submitting}
                autoFocusDigit={0}
              />

              {/* Hint: PIN belum lengkap (bukan error keras) — form tidak bisa
                  disubmit sebelum 4 digit penuh. */}
              {pin.length > 0 && !pinComplete ? (
                <Typography variant="caption" sx={{ color: 'text.secondary', textAlign: 'center' }}>
                  {t('gate.pinInvalidLength')}
                </Typography>
              ) : (
                <Typography variant="caption" sx={{ color: 'text.disabled', textAlign: 'center' }}>
                  {t('gate.pinHint')}
                </Typography>
              )}

              <Button
                fullWidth
                size="large"
                type="submit"
                variant="contained"
                loading={submitting}
                disabled={!pinComplete}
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

// ----------------------------------------------------------------------
// Input PIN 4 kotak: tiap kotak 1 digit, auto-focus pindah ke digit berikutnya
// begitu terisi, keyboard kembali ke kotak sebelumnya saat Backspace kosong,
// dan paste 4 digit langsung terisi semua. type="password" menyamarkan isi;
// input numeric + filter non-angka menjaga harganya tetap 4 digit saja.

function PinInput({
  value,
  onChange,
  disabled,
  autoFocusDigit,
}: {
  value: string;
  onChange: (pin: string) => void;
  disabled?: boolean;
  autoFocusDigit?: number;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const setDigit = (index: number, digit: string) => {
    const clean = digit.replace(/\D/g, '').slice(0, 1);
    if (!clean) return;
    const next = (value.slice(0, index) + clean + value.slice(index + 1)).slice(0, 4);
    onChange(next);
    if (index < 3) refs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Backspace') {
      if (value[index]) {
        // Backspace pada kotak yang terisi: kosongkan digit itu.
        onChange(value.slice(0, index) + value.slice(index + 1));
        return;
      }
      if (index > 0) {
        // Backspace pada kotak kosong: hapus digit sebelumnya + fokus ke sana.
        event.preventDefault();
        onChange(value.slice(0, index - 1) + value.slice(index));
        refs.current[index - 1]?.focus();
        return;
      }
      return;
    }
    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      refs.current[index - 1]?.focus();
    }
    if (event.key === 'ArrowRight' && index < 3) {
      event.preventDefault();
      refs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    const text = (event.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 4);
    if (!text) return;
    event.preventDefault();
    onChange(text);
    refs.current[Math.min(text.length, 3)]?.focus();
  };

  return (
    <Stack direction="row" spacing={1.5} justifyContent="center" onPaste={handlePaste}>
      {[0, 1, 2, 3].map((index) => (
        <TextField
          key={index}
          inputRef={(el) => {
            refs.current[index] = el;
          }}
          autoFocus={autoFocusDigit === index}
          value={value[index] ?? ''}
          onChange={(event) => setDigit(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          type="password"
          autoComplete="one-time-code"
          disabled={disabled}
          inputProps={{
            maxLength: 1,
            inputMode: 'numeric',
            pattern: '[0-9]*',
            'aria-label': `Digit PIN ${index + 1}`,
            sx: { textAlign: 'center' },
          }}
          sx={{
            width: 64,
            '& .MuiOutlinedInput-root': {
              height: 60,
              borderRadius: 2,
              '& input': { fontSize: 22, fontWeight: 700, letterSpacing: 2 },
            },
          }}
        />
      ))}
    </Stack>
  );
}