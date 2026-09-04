import { useParams } from 'react-router';
import { useRef, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import InputAdornment from '@mui/material/InputAdornment';
import CircularProgress from '@mui/material/CircularProgress';

import { toast } from 'src/shared/ui/snackbar';
import { Iconify } from 'src/shared/ui/iconify';

import { useAdminAuth } from '../../auth/hooks/use-admin-auth';
import {
  getQr,
  HubungError,
  isConnected,
  createChannel,
  deleteChannel,
  restartChannel,
  normalizeWaPhone,
  getChannelStatus,
  requestPairingCode,
  MIN_LOCAL_PHONE_DIGITS,
} from '../api';

// ----------------------------------------------------------------------

type Phase = 'loading' | 'idle' | 'connecting' | 'connected';
type TabKey = 'qr' | 'pairing';
type ReconnectReason = 'error' | 'gone';

const POLL_MS = 2500;
const QR_REFRESH_MS = 10000;
const MAX_RECONNECT = 3;
const QR_TOAST_AT_FAILURE = 4;

const cardSx = {
  borderRadius: 2,
  border: '1px solid',
  borderColor: 'divider',
  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
  overflow: 'hidden',
} as const;

const cardHeaderSx = { px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' } as const;

// Ditampilkan di fase idle. Sengaja hanya memuat yang SUDAH benar-benar jalan
// hari ini (notifikasi pembayaran per-RT + putus kapan saja). Chatbot tanya
// tagihan lewat chat belum dijanjikan di sini karena masih menunggu agent
// template khusus RT Online — jangan menjanjikan yang belum menyala.
const MANFAAT = [
  {
    icon: 'solar:bell-bing-bold',
    title: 'Notifikasi pembayaran otomatis',
    desc: 'Warga langsung dapat konfirmasi lewat WhatsApp begitu iurannya tercatat lunas.',
  },
  {
    icon: 'solar:smartphone-2-bold',
    title: 'Pakai nomor WhatsApp RT sendiri',
    desc: 'Pesan datang dari nomor RT, bukan nomor bersama — warga tahu itu resmi.',
  },
  {
    icon: 'solar:shield-check-bold',
    title: 'Bisa diputus kapan saja',
    desc: 'Sambungan bisa dihentikan sendiri dari halaman ini tanpa menghubungi siapa pun.',
  },
] as const;

const QR_STEPS = [
  'Buka WhatsApp di HP pengurus RT.',
  'Masuk ke menu Perangkat Tertaut.',
  'Ketuk Tautkan Perangkat.',
  'Arahkan kamera ke QR Code di atas.',
  'Tunggu sebentar — halaman ini mendeteksi sendiri saat sudah terhubung.',
];

const PAIRING_STEPS = [
  'Isi nomor WhatsApp RT lalu tekan Request Kode.',
  'Buka WhatsApp di HP tersebut.',
  'Masuk ke Perangkat Tertaut lalu Tautkan Perangkat.',
  'Pilih Tautkan dengan nomor telepon, masukkan kode di atas.',
  'Tunggu sebentar — halaman ini mendeteksi sendiri saat sudah terhubung.',
];

function errMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

function StepList({ steps }: { steps: string[] }) {
  return (
    <Stack component="ol" spacing={1.25} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {steps.map((text, index) => (
        <Box key={text} component="li" sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
          <Box
            aria-hidden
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
            {index + 1}
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.5 }}>
            {text}
          </Typography>
        </Box>
      ))}
    </Stack>
  );
}

// ----------------------------------------------------------------------

export function AdminWhatsappView() {
  const [phase, setPhase] = useState<Phase>('loading');
  const [tab, setTab] = useState<TabKey>('qr');
  const [account, setAccount] = useState<{ identifier: string | null; displayName: string | null }>({
    identifier: null,
    displayName: null,
  });

  const [starting, setStarting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [qrLoading, setQrLoading] = useState(false);

  const [localPhone, setLocalPhone] = useState('');
  const [pairingCode, setPairingCode] = useState('');
  const [pairingLoading, setPairingLoading] = useState(false);

  // Semua nilai "hidup" dipegang di ref supaya callback bisa stabil (deps kosong)
  // dan interval tidak dibongkar-pasang tiap render.
  const unmountedRef = useRef(false);
  const tabRef = useRef<TabKey>('qr');
  const qrUrlRef = useRef<string | null>(null);
  const qrFailRef = useRef(0);
  const reconnectCountRef = useRef(0);
  const reconnectingRef = useRef(false);
  // Memutus ketergantungan melingkar fetchQr <-> reconnect.
  const fetchQrRef = useRef<(() => Promise<void>) | null>(null);

  const { slug } = useParams() as { slug?: string };
  const { entry, setEntry } = useAdminAuth(slug);

  useEffect(() => {
    tabRef.current = tab;
  }, [tab]);

  const clearQr = useCallback(() => {
    if (qrUrlRef.current) URL.revokeObjectURL(qrUrlRef.current);
    qrUrlRef.current = null;
    setQrUrl(null);
  }, []);

  function syncEntry(noHubung: string) {
    setEntry({
      id: entry?.id ?? null,
      nama: entry?.nama ?? '',
      alamat: entry?.alamat ?? '',
      bannerUrl: entry?.bannerUrl ?? '',
      waAdmin: entry?.waAdmin ?? '',
      noHubung,
      slug: entry?.slug ?? '',
      sheetId: entry?.sheetId ?? null,
    });
  }

  const resetToIdle = useCallback(() => {
    clearQr();
    reconnectCountRef.current = 0;
    qrFailRef.current = 0;
    setPairingCode('');
    setAccount({ identifier: null, displayName: null });
    setPhase('idle');
    syncEntry('');
  }, [clearQr]);

  const fetchQr = useCallback(async () => {
    setQrLoading(true);
    try {
      const blob = await getQr();
      if (unmountedRef.current) return;
      const next = URL.createObjectURL(blob);
      if (qrUrlRef.current) URL.revokeObjectURL(qrUrlRef.current);
      qrUrlRef.current = next;
      setQrUrl(next);
      qrFailRef.current = 0;
    } catch {
      if (unmountedRef.current) return;
      qrFailRef.current += 1;
      if (qrFailRef.current === QR_TOAST_AT_FAILURE) {
        toast.info('QR belum bisa dimuat — tetap mencoba di latar belakang.');
      }
    } finally {
      if (!unmountedRef.current) setQrLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQrRef.current = fetchQr;
  }, [fetchQr]);

  const reconnect = useCallback(
    async (reason: ReconnectReason) => {
      if (reconnectingRef.current) return;
      reconnectingRef.current = true;
      try {
        if (reconnectCountRef.current >= MAX_RECONNECT) throw new Error('reconnect limit');
        reconnectCountRef.current += 1;

        // 'error' -> channel/agent/API key masih hidup, cukup restart.
        // 'gone'  -> pointer sudah dihapus BE, harus bikin channel baru.
        if (reason === 'error') await restartChannel();
        else await createChannel();
        if (unmountedRef.current) return;

        const alreadyOnQr = tabRef.current === 'qr';
        tabRef.current = 'qr';
        setTab('qr');
        // Kalau tab pindah, effect QR yang fetch; kalau sudah di QR, fetch manual.
        if (alreadyOnQr) await fetchQrRef.current?.();
      } catch {
        if (unmountedRef.current) return;
        resetToIdle();
        toast.error('Gagal menyambungkan otomatis — tekan Mulai Hubungkan untuk coba lagi.');
      } finally {
        reconnectingRef.current = false;
      }
    },
    [resetToIdle]
  );

  const pollStatus = useCallback(async () => {
    if (reconnectingRef.current) return;
    try {
      const status = await getChannelStatus();
      if (unmountedRef.current) return;
      if (isConnected(status)) {
        reconnectCountRef.current = 0;
        clearQr();
        setAccount({ identifier: status.identifier, displayName: status.displayName });
        setPhase('connected');
        if (status.identifier) syncEntry(status.identifier);
        return;
      }
      if (status.status === 'error') void reconnect('error');
    } catch (err) {
      if (unmountedRef.current) return;
      if (err instanceof HubungError && err.code === 'channel-gone') void reconnect('gone');
    }
  }, [clearQr, reconnect]);

  // Mount: status selalu ditanya ke BE. Cache lokal tidak dipercaya supaya RT yang
  // sudah terhubung tidak pernah melihat layar "Mulai Hubungkan".
  useEffect(() => {
    unmountedRef.current = false;

    (async () => {
      try {
        const status = await getChannelStatus();
        if (unmountedRef.current) return;
        if (isConnected(status)) {
          setAccount({ identifier: status.identifier, displayName: status.displayName });
          setPhase('connected');
          if (status.identifier) syncEntry(status.identifier);
        } else {
          setPhase('connecting');
        }
      } catch {
        if (!unmountedRef.current) setPhase('idle');
      }
    })();

    return () => {
      unmountedRef.current = true;
      if (qrUrlRef.current) URL.revokeObjectURL(qrUrlRef.current);
      qrUrlRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (phase !== 'connecting') return undefined;
    qrFailRef.current = 0;
    const id = setInterval(() => {
      void pollStatus();
    }, POLL_MS);
    return () => clearInterval(id);
  }, [phase, pollStatus]);

  useEffect(() => {
    if (phase !== 'connecting' || tab !== 'qr') return undefined;
    void fetchQr();
    const id = setInterval(() => {
      void fetchQr();
    }, QR_REFRESH_MS);
    return () => clearInterval(id);
  }, [phase, tab, fetchQr]);

  const handleStart = async () => {
    setStarting(true);
    try {
      await createChannel();
      if (unmountedRef.current) return;
      reconnectCountRef.current = 0;
      qrFailRef.current = 0;
      clearQr();
      setPairingCode('');
      tabRef.current = 'qr';
      setTab('qr');
      setPhase('connecting');
    } catch (err) {
      if (unmountedRef.current) return;
      // Create boleh kelihatan "gagal" padahal channel SUDAH ke-persist di Hubung
      // (mis. response timeout/5xx setelah channel dibuat, parsing envelope gagal).
      // Jangan langsung tampil error — cek status dulu. Kalau channel benar ada
      // (status tidak lempar), lanjut ke fase connecting (QR + poll) persis seperti
      // jalur reuse saat refresh; baru kalau status mengonfirmasi tidak ada channel
      // (no-channel/channel-gone) tampilkan error yang sebenarnya.
      try {
        await getChannelStatus();
        if (unmountedRef.current) return;
        setPhase('connecting');
      } catch {
        if (unmountedRef.current) return;
        toast.error(errMessage(err, 'Gagal memulai koneksi WhatsApp.'));
      }
    } finally {
      if (!unmountedRef.current) setStarting(false);
    }
  };

  const handleDisconnect = async () => {
    setDisconnecting(true);
    try {
      await deleteChannel();
      if (unmountedRef.current) return;
      setConfirmOpen(false);
      resetToIdle();
      toast.success('WhatsApp berhasil diputuskan.');
    } catch (err) {
      if (unmountedRef.current) return;
      if (err instanceof HubungError && (err.code === 'channel-gone' || err.status === 404)) {
        setConfirmOpen(false);
        resetToIdle();
        return;
      }
      toast.error(errMessage(err, 'Gagal memutuskan sambungan.'));
    } finally {
      if (!unmountedRef.current) setDisconnecting(false);
    }
  };

  const handlePairing = async () => {
    setPairingLoading(true);
    try {
      const code = await requestPairingCode(normalizeWaPhone(localPhone), 'sms');
      if (unmountedRef.current) return;
      setPairingCode(code);
    } catch (err) {
      if (unmountedRef.current) return;
      toast.error(errMessage(err, 'Gagal meminta kode pairing.'));
    } finally {
      if (!unmountedRef.current) setPairingLoading(false);
    }
  };

  // ----------------------------------------------------------------------

  if (phase === 'loading') {
    return (
      <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress sx={{ color: 'primary.main' }} size={28} />
      </Box>
    );
  }

  if (phase === 'idle') {
    return (
      <Stack spacing={1.5}>
      <Card sx={cardSx}>
        <Box sx={{ p: 3, textAlign: 'center' }}>
          <Box
            aria-hidden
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
            <Iconify icon="mdi:whatsapp" width={36} sx={{ color: 'primary.main' }} />
          </Box>

          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
            Belum Terhubung ke WhatsApp
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
            Setelah terhubung, notifikasi iuran dan informasi warga terkirim otomatis lewat WhatsApp
            RT.
          </Typography>

          <Button
            fullWidth
            variant="contained"
            onClick={handleStart}
            disabled={starting}
            startIcon={
              starting ? (
                <CircularProgress size={16} sx={{ color: 'inherit' }} />
              ) : (
                <Iconify icon="solar:smartphone-2-bold" width={18} />
              )
            }
            sx={{
              bgcolor: 'primary.main',
              color: 'common.white',
              borderRadius: 2,
              minHeight: 48,
              fontWeight: 600,
              textTransform: 'none',
              '&:hover': { bgcolor: 'primary.dark' },
            }}
          >
            {starting ? 'Memulai…' : 'Mulai Hubungkan'}
          </Button>
        </Box>
      </Card>

      <Card sx={cardSx}>
        <Box sx={cardHeaderSx}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>
            Kenapa perlu disambungkan?
          </Typography>
        </Box>
        <Stack spacing={0}>
          {MANFAAT.map((m, i) => (
            <Box
              key={m.title}
              sx={{
                display: 'flex',
                gap: 1.5,
                alignItems: 'flex-start',
                px: 2,
                py: 1.75,
                borderBottom: i < MANFAAT.length - 1 ? '1px solid' : 'none',
                borderColor: 'divider',
              }}
            >
              <Box
                aria-hidden
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 1.5,
                  bgcolor: 'primary.lighter',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Iconify icon={m.icon} width={20} sx={{ color: 'primary.main' }} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                  {m.title}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', lineHeight: 1.5 }}>
                  {m.desc}
                </Typography>
              </Box>
            </Box>
          ))}
        </Stack>
      </Card>

      <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', px: 0.5 }}>
        <Iconify
          icon="solar:info-circle-bold"
          width={16}
          aria-hidden
          sx={{ color: 'text.disabled', flexShrink: 0, mt: 0.25 }}
        />
        <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.5 }}>
          Siapkan HP pengurus yang WhatsApp-nya aktif. Menautkan perangkat tidak membuat pesan
          pribadi di HP itu terbaca oleh Sistem RT Online.
        </Typography>
      </Box>
      </Stack>
    );
  }

  if (phase === 'connected') {
    return (
      <>
        <Stack spacing={2}>
          <Card sx={cardSx}>
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Box
                aria-hidden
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
                  px: 1.5,
                  py: 0.5,
                  borderRadius: 1,
                  bgcolor: 'success.lighter',
                  color: 'success.main',
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  mb: 1.5,
                }}
              >
                TERHUBUNG
              </Box>

              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary', mb: 2 }}>
                WhatsApp Terhubung
              </Typography>

              <Stack spacing={1} sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2 }}>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                    Nomor WhatsApp
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ fontWeight: 700, color: 'text.primary', fontFamily: 'monospace' }}
                  >
                    {account.identifier ? `+${account.identifier}` : 'Tidak diketahui'}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                    Nama Akun
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                    {account.displayName || 'Tidak diketahui'}
                  </Typography>
                </Box>
              </Stack>
            </Box>
          </Card>

          <Button
            fullWidth
            onClick={() => setConfirmOpen(true)}
            startIcon={<Iconify icon="solar:close-circle-bold" width={18} />}
            sx={{
              bgcolor: 'error.lighter',
              color: 'error.main',
              borderRadius: 2,
              minHeight: 48,
              fontWeight: 600,
              textTransform: 'none',
              '&:hover': { bgcolor: 'error.light' },
            }}
          >
            Putuskan Sambungan
          </Button>
        </Stack>

        <Dialog
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          maxWidth="xs"
          fullWidth
        >
          <DialogTitle sx={{ fontWeight: 600 }}>Putuskan sambungan WhatsApp?</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary">
              Notifikasi iuran dan informasi warga berhenti terkirim sampai WhatsApp dihubungkan
              kembali.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button
              onClick={() => setConfirmOpen(false)}
              disabled={disconnecting}
              sx={{ textTransform: 'none', minHeight: 44 }}
            >
              Batal
            </Button>
            <Button
              variant="contained"
              onClick={handleDisconnect}
              disabled={disconnecting}
              sx={{
                bgcolor: 'error.main',
                textTransform: 'none',
                minHeight: 44,
                '&:hover': { bgcolor: 'error.dark' },
              }}
            >
              {disconnecting ? 'Memutuskan…' : 'Putuskan'}
            </Button>
          </DialogActions>
        </Dialog>
      </>
    );
  }

  // phase === 'connecting'
  const phoneDigits = localPhone.length;
  const canRequestPairing = phoneDigits >= MIN_LOCAL_PHONE_DIGITS && !pairingLoading;

  return (
    <Stack spacing={2}>
      <Tabs
        value={tab}
        onChange={(_, value: TabKey) => setTab(value)}
        variant="fullWidth"
        aria-label="Metode menghubungkan WhatsApp"
        sx={{
          minHeight: 52,
          p: 0.5,
          borderRadius: 999,
          bgcolor: 'action.hover',
          '& .MuiTabs-indicator': { display: 'none' },
          '& .MuiTab-root': {
            minHeight: 44,
            borderRadius: 999,
            textTransform: 'none',
            fontWeight: 600,
            color: 'text.secondary',
          },
          '& .MuiTab-root.Mui-selected': {
            bgcolor: 'common.white',
            color: 'primary.main',
            boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
          },
        }}
      >
        <Tab value="qr" label="QR Code" />
        <Tab value="pairing" label="Kode Pairing" />
      </Tabs>

      {tab === 'qr' ? (
        <>
          <Card sx={cardSx}>
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Box
                sx={{
                  width: '100%',
                  maxWidth: 240,
                  aspectRatio: '1 / 1',
                  mx: 'auto',
                  mb: 2,
                  p: 1.5,
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: 'common.white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                {qrUrl ? (
                  <Box
                    component="img"
                    src={qrUrl}
                    alt="QR Code untuk menautkan WhatsApp RT. Pindai lewat menu Perangkat Tertaut di aplikasi WhatsApp."
                    sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                ) : (
                  <Iconify
                    icon="mingcute:dot-grid-fill"
                    width={72}
                    aria-hidden
                    sx={{ color: 'text.disabled' }}
                  />
                )}
              </Box>

              <Typography
                variant="caption"
                aria-live="polite"
                sx={{
                  display: 'block',
                  fontWeight: 700,
                  fontSize: 11,
                  letterSpacing: '0.12em',
                  color: 'text.secondary',
                }}
              >
                {qrLoading && !qrUrl ? 'MEMUAT QR CODE…' : 'MENUNGGU PEMINDAIAN…'}
              </Typography>
            </Box>
          </Card>

          <Card sx={cardSx}>
            <Box sx={cardHeaderSx}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                Cara Memindai
              </Typography>
            </Box>
            <Box sx={{ p: 2 }}>
              <StepList steps={QR_STEPS} />
            </Box>
          </Card>
        </>
      ) : (
        <>
          <Card sx={cardSx}>
            <Box sx={{ p: 2 }}>
              <TextField
                fullWidth
                id="wa-local-phone"
                label="Nomor WhatsApp RT"
                placeholder="81234567890"
                value={localPhone}
                onChange={(e) =>
                  setLocalPhone(
                    e.target.value.replace(/\D/g, '').replace(/^0+/, '').replace(/^62/, '')
                  )
                }
                inputMode="numeric"
                autoComplete="tel-national"
                helperText={
                  phoneDigits > 0 && phoneDigits < MIN_LOCAL_PHONE_DIGITS
                    ? `Minimal ${MIN_LOCAL_PHONE_DIGITS} digit setelah +62.`
                    : 'Tanpa angka 0 di depan. Contoh: 81234567890'
                }
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                          +62
                        </Typography>
                      </InputAdornment>
                    ),
                  },
                }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5 } }}
              />

              <Button
                fullWidth
                variant="contained"
                onClick={handlePairing}
                disabled={!canRequestPairing}
                startIcon={
                  pairingLoading ? (
                    <CircularProgress size={16} sx={{ color: 'inherit' }} />
                  ) : (
                    <Iconify icon="solar:phone-bold" width={18} />
                  )
                }
                sx={{
                  mt: 2,
                  bgcolor: 'primary.main',
                  color: 'common.white',
                  borderRadius: 2,
                  minHeight: 48,
                  fontWeight: 600,
                  textTransform: 'none',
                  '&:hover': { bgcolor: 'primary.dark' },
                }}
              >
                {pairingLoading ? 'Meminta…' : 'Request Kode'}
              </Button>

              {pairingCode && (
                <Box
                  sx={{
                    mt: 2,
                    p: 2,
                    borderRadius: 2,
                    bgcolor: 'action.hover',
                    textAlign: 'center',
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      display: 'block',
                      fontWeight: 700,
                      fontSize: 11,
                      letterSpacing: '0.12em',
                      color: 'text.secondary',
                      mb: 0.5,
                    }}
                  >
                    KODE PAIRING
                  </Typography>
                  <Typography
                    aria-live="polite"
                    sx={{
                      fontFamily: 'monospace',
                      fontSize: 28,
                      fontWeight: 700,
                      letterSpacing: '0.28em',
                      color: 'text.primary',
                    }}
                  >
                    {pairingCode}
                  </Typography>
                </Box>
              )}
            </Box>
          </Card>

          <Card sx={cardSx}>
            <Box sx={cardHeaderSx}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                Cara Memakai Kode
              </Typography>
            </Box>
            <Box sx={{ p: 2 }}>
              <StepList steps={PAIRING_STEPS} />
            </Box>
          </Card>
        </>
      )}
    </Stack>
  );
}
