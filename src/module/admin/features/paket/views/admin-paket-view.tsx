import { useRef, useMemo, useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Typography from '@mui/material/Typography';
import ToggleButton from '@mui/material/ToggleButton';
import CircularProgress from '@mui/material/CircularProgress';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { paths } from 'src/routes/paths';

import { Iconify } from 'src/shared/ui/iconify';
import { useAdminAuth } from 'src/module/admin/features/auth/hooks/use-admin-auth';
import {
  DURASI,
  type Mode,
  todayLocal,
  PAKET_HARGA,
  tambahBulan,
  formatRupiah,
  hitungPesanan,
  type PaketKey,
  hitungSisaHari,
  parseLocalDate,
  type DurasiKey,
} from 'src/module/admin/utils/paket-rt';

import { generateQr } from '../api';
import { usePaketProfile } from '../hooks/use-paket-profile';

export function AdminPaketView() {
  const { slug } = useParams() as { slug?: string };
  const navigate = useNavigate();
  const location = useLocation();
  const { data: profile, loading: profileLoading } = usePaketProfile();
  const { logout } = useAdminAuth(slug);

  const [mode, setMode] = useState<Mode>('perpanjang');
  const [paket, setPaket] = useState<PaketKey[]>([]);
  const [durasi, setDurasi] = useState<DurasiKey>('6');
  const [hariIni, setHariIni] = useState<Date>(() => todayLocal());
  const [saving, setSaving] = useState(false);
  const [errorOpen, setErrorOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorTrxId, setErrorTrxId] = useState<string | null>(null);
  const [authError, setAuthError] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const langganan = profile?.langganan;
  const addonAktif = useMemo(() => (langganan?.addon ?? []) as PaketKey[], [langganan?.addon]);
  const aktifSampai = langganan?.aktifSampai ?? null;
  const hargaMap = useMemo(() => langganan?.harga ?? {}, [langganan?.harga]);

  const sisaHari = useMemo(() => hitungSisaHari(aktifSampai, hariIni), [aktifSampai, hariIni]);
  const bisaTambah = sisaHari > 0 && addonAktif.length < 2;

  // Default mode: tambah jika bisa, else perpanjang
  useEffect(() => {
    if (!profileLoading) {
      setMode(bisaTambah ? 'tambah' : 'perpanjang');
    }
  }, [bisaTambah, profileLoading]);

  // Reset pilihan saat ganti mode
  useEffect(() => {
    setPaket([]);
  }, [mode]);

  // Refresh hariIni saat tab kembali terlihat (identitas objek dipertahankan jika tanggal sama)
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        const now = todayLocal();
        setHariIni((prev) => (prev.getTime() === now.getTime() ? prev : now));
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  const pesanan = useMemo(
    () =>
      hitungPesanan({
        pilihan: paket,
        mode,
        durasi,
        aktifSampai,
        hariIni,
        hargaMap,
        addonAktif,
      }),
    [paket, mode, durasi, aktifSampai, hariIni, hargaMap, addonAktif]
  );

  const hasPaket = pesanan.lines.length > 0 && pesanan.total > 0;

  const togglePaket = (key: PaketKey) => {
    setPaket((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const onLanjutkan = async () => {
    if (!hasPaket || saving) return;
    setSaving(true);
    setErrorMsg(null);
    setErrorTrxId(null);
    setAuthError(false);
    setErrorOpen(false);
    try {
      const paketStr = paket.join(',');
      const bulanNum = mode === 'tambah' ? 0 : Number(durasi);
      const res = await generateQr({ paket: paketStr, bulan: bulanNum, mode });
      navigate(slug ? `${paths.admin.paket(slug)}/qris?trx=${encodeURIComponent(res.trx_id)}` : `/admin/paket/qris?trx=${encodeURIComponent(res.trx_id)}`);
    } catch (e) {
      const err = e as Error & { status?: number };
      const status = err.status;
      const payload = (e as unknown as { response?: { data?: Record<string, unknown> } })?.response?.data ?? {};

      if (status === 401) {
        // Token invalid/expired — jangan tampilkan pesan teknis.
        setAuthError(true);
        setErrorMsg('Sesi Anda telah berakhir. Silakan masuk kembali untuk melanjutkan pembayaran.');
        setErrorTrxId(null);
        setErrorOpen(true);
        return;
      }

      const maybeTrxId = (payload.trx_id as string) || (e as unknown as { trx_id?: string })?.trx_id || null;
      setErrorMsg(err.message || 'Gagal membuat tagihan');
      setErrorTrxId(maybeTrxId);
      setAuthError(false);
      setErrorOpen(true);
    } finally {
      setSaving(false);
    }
  };

  const closeError = () => {
    setErrorOpen(false);
    setErrorMsg(null);
    setErrorTrxId(null);
    setAuthError(false);
    triggerRef.current?.focus();
  };

  const handleLoginAgain = () => {
    // Hapus sesi non-valid lalu arahkan ke login, simpan URL saat ini agar bisa kembali.
    logout();
    const current = encodeURIComponent(location.pathname + location.search);
    const loginPath = slug ? `${paths.admin.login(slug)}?returnTo=${current}` : `/admin/login?returnTo=${current}`;
    window.location.href = loginPath;
  };

  const packages: { key: PaketKey; icon: string; title: string; description: string; price: number }[] = [
    {
      key: 'auto_payment',
      icon: 'solar:wallet-2-bold',
      title: 'Auto Payment',
      description: 'Otomatiskan proses pembayaran dan pencatatan.',
      price: (hargaMap.auto_payment ?? PAKET_HARGA.auto_payment) as number,
    },
    {
      key: 'chatbot_wa',
      icon: 'solar:smartphone-2-bold',
      title: 'Chatbot WhatsApp',
      description: 'Layanan chatbot WhatsApp untuk membantu komunikasi RT.',
      price: (hargaMap.chatbot_wa ?? PAKET_HARGA.chatbot_wa) as number,
    },
  ];

  if (profileLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress sx={{ color: 'primary.main' }} />
      </Box>
    );
  }

  const formatAktifSampai = aktifSampai
    ? new Date(aktifSampai).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
    : '-';

  return (
    <>
      <Stack spacing={2} sx={{ pb: 10 }}>
        {/* Paket Aktif — §6.1 ① */}
        <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <Box sx={{ px: 2, py: 1.25, borderBottom: '1px solid', borderColor: 'divider' }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: 10, letterSpacing: '0.12em', fontWeight: 700, textTransform: 'uppercase' }}>
              Paket Aktif
            </Typography>
          </Box>
          <Box sx={{ px: 2, py: 1.5 }}>
            {addonAktif.length === 0 ? (
              <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: 13 }}>
                Belum ada layanan tambahan aktif.
              </Typography>
            ) : (
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1 }}>
                {addonAktif.map((k) => (
                  <Box
                    key={k}
                    sx={{
                      px: 1.25,
                      py: 0.5,
                      borderRadius: 99,
                      bgcolor: 'primary.lighter',
                      border: '1px solid',
                      borderColor: 'primary.light',
                      color: 'primary.main',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  >
                    {k === 'auto_payment' ? 'Auto Payment' : 'Chatbot WA'}
                  </Box>
                ))}
              </Box>
            )}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: sisaHari > 0 ? 'text.secondary' : 'error.main' }}>
              <Iconify icon="solar:clock-circle-bold" width={14} sx={{ color: sisaHari > 0 ? 'text.secondary' : 'error.main' }} />
              <Typography variant="caption" sx={{ fontSize: 11, color: sisaHari > 0 ? 'text.secondary' : 'error.main', fontWeight: sisaHari === 0 ? 700 : 400 }}>
                {aktifSampai ? `Aktif sampai ${formatAktifSampai} · ${sisaHari > 0 ? `${sisaHari} hari lagi` : 'Habis'}` : 'Belum ada masa aktif'}
              </Typography>
            </Box>
          </Box>
        </Card>

        {/* Mode toggle — hanya bila bisaTambah */}
        {bisaTambah && (
          <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
            <Box sx={{ p: 1 }}>
              <ToggleButtonGroup
                exclusive
                fullWidth
                value={mode}
                onChange={(_, v) => v && setMode(v)}
                sx={{
                  bgcolor: 'grey.100',
                  borderRadius: 99,
                  p: 0.5,
                  '& .MuiToggleButton-root': {
                    flex: 1,
                    borderRadius: 99,
                    border: 'none',
                    py: 0.75,
                    textTransform: 'none',
                    fontWeight: 600,
                    fontSize: 12,
                    color: 'text.secondary',
                    '&.Mui-selected': {
                      bgcolor: 'primary.main',
                      color: 'common.white',
                      '&:hover': { bgcolor: 'primary.dark' },
                    },
                  },
                }}
              >
                <ToggleButton value="tambah">Tambah paket</ToggleButton>
                <ToggleButton value="perpanjang">Perpanjang</ToggleButton>
              </ToggleButtonGroup>
            </Box>
            <Box sx={{ px: 2, pb: 1.5 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: 11 }}>
                {mode === 'tambah'
                  ? 'Paket baru ikut masa aktif yang berjalan, dihitung pro-rata.'
                  : 'Semua paket aktif ikut diperpanjang, berlaku diskon durasi.'}
              </Typography>
            </Box>
          </Card>
        )}

        {/* Pilih paket — §6.1 ③ */}
        <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>
              Pilih paket
            </Typography>
          </Box>
          <Stack spacing={0}>
            {packages.map((pkg) => {
              const isAktif = addonAktif.includes(pkg.key);
              const isSelected = paket.includes(pkg.key);
              const terkunci = mode === 'tambah' && isAktif;
              return (
                <Box
                  key={pkg.key}
                  onClick={() => !terkunci && togglePaket(pkg.key)}
                  sx={{
                    p: 2,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    cursor: terkunci ? 'not-allowed' : 'pointer',
                    bgcolor: terkunci ? 'grey.50' : isSelected ? 'primary.lighter' : 'transparent',
                    border: '1px solid',
                    borderColor: isSelected ? 'primary.main' : 'divider',
                    borderRadius: 2,
                    mx: 1,
                    my: 0.75,
                    opacity: terkunci ? 0.6 : 1,
                    transition: 'all 0.15s',
                    '&:hover': { bgcolor: terkunci ? 'grey.50' : isSelected ? 'primary.lighter' : 'action.hover' },
                  }}
                >
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: 2,
                      bgcolor: isSelected ? 'primary.main' : 'primary.lighter',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Iconify icon={pkg.icon as any} width={22} sx={{ color: isSelected ? 'common.white' : 'primary.main' }} />
                  </Box>
                  <Box sx={{ flexGrow: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', fontSize: 13 }}>
                        {pkg.title}
                      </Typography>
                      {isAktif && (
                        <Box sx={{ px: 0.75, py: 0.15, borderRadius: 0.75, bgcolor: 'grey.200', color: 'text.secondary', fontSize: 10, fontWeight: 600 }}>
                          Sudah aktif
                        </Box>
                      )}
                    </Box>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: 11 }}>
                      {pkg.description}
                    </Typography>
                    <Typography variant="caption" sx={{ fontWeight: 600, color: 'primary.main', display: 'block', mt: 0.25, fontSize: 11 }}>
                      {formatRupiah(pkg.price)} / bulan
                    </Typography>
                  </Box>
                  {!terkunci && (
                    <Box
                      sx={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        border: '2px solid',
                        borderColor: isSelected ? 'primary.main' : 'divider',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {isSelected && <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: 'primary.main' }} />}
                    </Box>
                  )}
                </Box>
              );
            })}
          </Stack>
        </Card>

        {/* Masa aktif — hanya mode perpanjang — §6.1 ④ */}
        {mode === 'perpanjang' && (
          <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
            <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                Masa aktif
              </Typography>
            </Box>
            <Box sx={{ p: 2 }}>
              <ToggleButtonGroup
                exclusive
                fullWidth
                value={durasi}
                onChange={(_, v) => v && setDurasi(v as DurasiKey)}
                sx={{
                  '& .MuiToggleButton-root': {
                    flex: 1,
                    flexDirection: 'column',
                    py: 1.25,
                    minHeight: 56,
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'divider',
                    textTransform: 'none',
                    '&.Mui-selected': {
                      bgcolor: 'primary.lighter',
                      borderColor: 'primary.main',
                      color: 'primary.main',
                      '&:hover': { bgcolor: 'primary.lighter' },
                    },
                  },
                }}
              >
                <ToggleButton value="1">
                  <Typography variant="body2" sx={{ fontWeight: 600, fontSize: 13 }}>1 bulan</Typography>
                </ToggleButton>
                <ToggleButton value="6">
                  <Typography variant="body2" sx={{ fontWeight: 600, fontSize: 13 }}>6 bulan</Typography>
                  <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 600, fontSize: 10 }}>
                    Hemat 10%
                  </Typography>
                </ToggleButton>
                <ToggleButton value="12">
                  <Typography variant="body2" sx={{ fontWeight: 600, fontSize: 13 }}>12 bulan</Typography>
                  <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 600, fontSize: 10 }}>
                    Hemat 20%
                  </Typography>
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>
          </Card>
        )}

        {/* Rincian pembayaran — §6.1 ⑤ — bentuk sama persis dengan halaman QRIS */}
        <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>
              Rincian pembayaran
            </Typography>
          </Box>
          <Box sx={{ p: 2 }}>
            {pesanan.lines.length === 0 ? (
              <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center', py: 1.5, fontSize: 13 }}>
                Pilih minimal satu paket untuk melihat rincian.
              </Typography>
            ) : (
              <Stack spacing={1}>
                {pesanan.lines.map((line) => (
                  <Box key={line.key} sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Box>
                      <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 500, fontSize: 13 }}>
                        {line.label}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: 11, fontFamily: 'monospace' }}>
                        {line.detail}
                      </Typography>
                    </Box>
                    <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 500, fontSize: 13, fontFamily: 'monospace', fontVariantNumeric: 'tabular-nums' }}>
                      {formatRupiah(line.harga)}
                    </Typography>
                  </Box>
                ))}
                <Box sx={{ borderTop: '1px dashed', borderColor: 'divider', my: 1 }} />
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: 13 }}>Subtotal</Typography>
                  <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 500, fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
                    {formatRupiah(pesanan.subtotal)}
                  </Typography>
                </Box>
                {pesanan.diskon > 0 && (
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" sx={{ color: 'primary.main', fontSize: 13 }}>
                      Hemat {DURASI[durasi].diskon * 100}% ({durasi} bulan)
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'primary.main', fontWeight: 500, fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
                      -{formatRupiah(pesanan.diskon)}
                    </Typography>
                  </Box>
                )}
                <Box sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 1, display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', fontSize: 13 }}>Total</Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main', fontSize: 14, fontVariantNumeric: 'tabular-nums' }}>
                    {formatRupiah(pesanan.total)}
                  </Typography>
                </Box>
                {mode === 'perpanjang' && aktifSampai && (
                  <Box sx={{ bgcolor: 'grey.50', borderRadius: 1.5, p: 1.25, mt: 0.5 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: 11, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Iconify icon="solar:clock-circle-bold" width={12} /> Semua paket aktif sampai{' '}
                      {(() => {
                        const cur = parseLocalDate(aktifSampai);
                        const base = cur && cur > hariIni ? cur : hariIni;
                        const next = tambahBulan(base, Number(durasi));
                        return next.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
                      })()}
                    </Typography>
                  </Box>
                )}
                <Typography variant="caption" sx={{ color: 'text.disabled', fontSize: 10 }}>
                  Harga di atas perkiraan. Total akhir dan cara pembayaran dikonfirmasi setelah QR dibuat.
                </Typography>
              </Stack>
            )}
          </Box>
        </Card>
      </Stack>

      {/* CTA bar — di luar scroll, §6.1 */}
      <Box
        sx={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
          px: 2,
          pb: 'calc(1rem + env(safe-area-inset-bottom))',
          pt: 2,
          bgcolor: 'background.paper',
          borderTop: '1px solid',
          borderColor: 'divider',
          zIndex: 10,
          pointerEvents: 'none',
        }}
      >
        <Box
          sx={{
            width: '100%',
            maxWidth: 460,
            mx: 'auto',
            pointerEvents: 'auto',
          }}
        >
          <Button
            ref={triggerRef}
            variant="contained"
            fullWidth
            disabled={!hasPaket || saving}
            onClick={onLanjutkan}
            sx={{
              bgcolor: hasPaket ? 'primary.main' : 'grey.300',
              color: hasPaket ? 'common.white' : 'text.disabled',
              borderRadius: 3,
              py: 1.75,
              fontWeight: 700,
              textTransform: 'none',
              fontSize: 14,
              display: 'inline-flex',
              justifyContent: 'center',
              textAlign: 'center',
              '&:hover': { bgcolor: hasPaket ? 'primary.dark' : 'grey.300' },
            }}
          >
            {saving ? (
              <CircularProgress size={20} sx={{ color: 'white' }} />
            ) : hasPaket ? (
              `Lanjutkan Pembayaran › ${formatRupiah(pesanan.total)}`
            ) : (
              'Pilih paket dulu'
            )}
          </Button>
        </Box>
      </Box>

      {/* Modal error — portal ke body, fixed overlay centered, fokus trap via MUI Modal */}
      <Dialog
        open={errorOpen}
        onClose={closeError}
        aria-labelledby="paket-error-title"
        aria-describedby="paket-error-desc"
        maxWidth="xs"
        fullWidth
        slotProps={{
          backdrop: { sx: { bgcolor: 'rgba(0,0,0,0.4)' } },
        }}
        PaperProps={{
          sx: {
            width: '100%',
            maxWidth: 380,
            borderRadius: 3,
            mx: 2,
            p: 3,
            textAlign: 'center',
          },
        }}
      >
        <Box>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: '50%',
              bgcolor: authError ? 'grey.100' : 'error.lighter',
              color: authError ? 'text.secondary' : 'error.main',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 1.5,
            }}
          >
            <Iconify icon="solar:danger-bold" width={24} />
          </Box>
          <Typography id="paket-error-title" variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary', mb: 1 }}>
            {authError ? 'Sesi Berakhir' : 'Terjadi Kesalahan'}
          </Typography>
          <Typography id="paket-error-desc" variant="body2" sx={{ color: 'text.secondary', mb: 3, fontSize: 13, lineHeight: 1.5 }}>
            {errorMsg}
          </Typography>
          <Stack direction="column" spacing={1.5} sx={{ width: '100%' }}>
            {authError ? (
              <Button
                variant="contained"
                fullWidth
                onClick={handleLoginAgain}
                sx={{
                  bgcolor: 'primary.main',
                  color: 'common.white',
                  borderRadius: 2,
                  py: 1.4,
                  minHeight: 48,
                  textTransform: 'none',
                  fontWeight: 600,
                  display: 'inline-flex',
                  justifyContent: 'center',
                  '&:hover': { bgcolor: 'primary.dark' },
                }}
              >
                Masuk Kembali
              </Button>
            ) : errorTrxId ? (
              <Button
                variant="contained"
                fullWidth
                onClick={() => {
                  closeError();
                  navigate(slug ? `${paths.admin.paket(slug)}/qris?trx=${encodeURIComponent(errorTrxId)}` : `/admin/paket/qris?trx=${encodeURIComponent(errorTrxId)}`);
                }}
                sx={{
                  bgcolor: 'primary.main',
                  color: 'common.white',
                  borderRadius: 2,
                  py: 1.4,
                  minHeight: 48,
                  textTransform: 'none',
                  fontWeight: 600,
                  display: 'inline-flex',
                  justifyContent: 'center',
                  '&:hover': { bgcolor: 'primary.dark' },
                }}
              >
                Lanjutkan Pembayaran
              </Button>
            ) : null}
            <Button
              variant="outlined"
              fullWidth
              onClick={closeError}
              sx={{
                borderColor: 'divider',
                color: 'text.primary',
                borderRadius: 2,
                py: 1.4,
                minHeight: 48,
                textTransform: 'none',
                fontWeight: 600,
                display: 'inline-flex',
                justifyContent: 'center',
                '&:hover': { bgcolor: 'action.hover', borderColor: 'divider' },
              }}
            >
              Tutup
            </Button>
          </Stack>
        </Box>
      </Dialog>
    </>
  );
}


