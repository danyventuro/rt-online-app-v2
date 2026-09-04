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
  addonLabel,
  formatAktifSampaiId,
} from 'src/module/admin/utils/subscription-status';
import {
  DURASI,
  type Mode,
  todayLocal,
  tambahBulan,
  formatRupiah,
  hitungPesanan,
  type PaketKey,
  hitungSisaHari,
  parseLocalDate,
  type DurasiKey,
  getDurasiOption,
} from 'src/module/admin/utils/paket-rt';

import { generateQr } from '../api';
import { usePaketProfile } from '../hooks/use-paket-profile';

const colors = {
  primary: {
    main: '#3878B8',
    dark: '#2E6399',
    light: '#E8F0FA',
  },
  background: {
    page: '#F4F6F8',
    card: '#FFFFFF',
  },
  text: {
    primary: '#1A1D21',
    secondary: '#5E6C84',
    muted: '#8B95A5',
  },
  border: '#DFE3E8',
  divider: '#E9ECEF',
};

export function AdminPaketView() {
  const { slug } = useParams() as { slug?: string };
  const navigate = useNavigate();
  const location = useLocation();
  const { data: profile, loading: profileLoading, status: subStatus } = usePaketProfile(slug);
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
  const addonAktif = useMemo(() => subStatus.addons as PaketKey[], [subStatus.addons]);
  const aktifSampai = subStatus.activeUntil ?? langganan?.aktifSampai ?? null;
  const hargaMap = useMemo(() => langganan?.harga ?? {}, [langganan?.harga]);
  // Durasi dinamis dari backend (opsi "masa aktif"); fallback default 1/6/12 bila kosong.
  const durasiOptions = langganan?.durasiOptions;

  const sisaHari = useMemo(() => hitungSisaHari(aktifSampai, hariIni), [aktifSampai, hariIni]);
  const bisaTambah = sisaHari > 0 && addonAktif.length < 2;

  useEffect(() => {
    if (!profileLoading) {
      setMode(bisaTambah ? 'tambah' : 'perpanjang');
    }
  }, [bisaTambah, profileLoading]);

  useEffect(() => {
    setPaket([]);
  }, [mode]);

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
        durasiOptions,
      }),
    [paket, mode, durasi, aktifSampai, hariIni, hargaMap, addonAktif, durasiOptions]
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
      const err = e as Error & { status?: number; trx_id?: string };
      const status = err.status;

      if (status === 401) {
        setAuthError(true);
        setErrorMsg('Sesi Anda telah berakhir. Silakan masuk kembali untuk melanjutkan pembayaran.');
        setErrorTrxId(null);
        setErrorOpen(true);
        return;
      }

      const maybeTrxId = err.trx_id || null;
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
      price: 5000,
    },
    {
      key: 'chatbot_wa',
      icon: 'solar:smartphone-2-bold',
      title: 'Chatbot WhatsApp',
      description: 'Layanan chatbot WhatsApp untuk membantu komunikasi RT.',
      price: 10000,
    },
  ];

  if (profileLoading) {
    return (
      <Box sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress sx={{ color: colors.primary.main }} size={28} />
      </Box>
    );
  }

  const calculateNextActiveDate = () => {
    if (!aktifSampai) return '';
    const cur = parseLocalDate(aktifSampai);
    const base = cur && cur > hariIni ? cur : hariIni;
    const next = tambahBulan(base, Number(durasi));
    return next.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const hasAktif = subStatus.isActive;

  return (
    <>
      <Stack spacing={0}>
        {/* 1. Informasi paket aktif */}
        <Card
          sx={{
            bgcolor: colors.background.card,
            border: `1px solid ${colors.border}`,
            borderRadius: 2,
            boxShadow: 'none',
            p: { xs: 1.5, sm: 2 }, // 12px/16px mobile, 16px/20px desktop
            mb: 2, // 16px
          }}
        >
          <Box sx={{ flexGrow: 1 }}>
            {hasAktif ? (
              <>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                    color: colors.text.primary,
                    fontSize: 16,
                    lineHeight: 1.3,
                    mb: 0.5, // 4px
                  }}
                >
                  {addonAktif.map((k) => addonLabel(k)).join(', ')}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: colors.text.secondary,
                    fontSize: 13,
                    lineHeight: 1.5,
                    mb: 0.25,
                  }}
                >
                  Aktif sampai {formatAktifSampaiId(subStatus.activeUntil)}
                  {sisaHari > 0 ? ` · ${sisaHari} hari lagi` : ''}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    color: colors.text.muted,
                    fontSize: 11,
                    lineHeight: 1.4,
                  }}
                >
                  Paket aktif. Pilih paket di bawah untuk menambah atau memperpanjang.
                </Typography>
              </>
            ) : (
              <>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                    color: colors.text.primary,
                    fontSize: 16,
                    lineHeight: 1.3,
                    mb: 0.5, // 4px
                  }}
                >
                  Free
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: colors.text.secondary,
                    fontSize: 13,
                    lineHeight: 1.5,
                    mb: 0,
                  }}
                >
                  Belum ada paket berbayar. Pilih paket di bawah untuk menambah layanan.
                </Typography>
              </>
            )}
          </Box>
        </Card>

{/* Mode toggle — hanya bila bisaTambah */}
        {bisaTambah && (
          <Box
            sx={{
              borderRadius: 2,
              border: 'none',
              bgcolor: 'common.white',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              p: 1.5,
              mb: 2,
            }}
          >
            <ToggleButtonGroup
              exclusive
              fullWidth
              value={mode}
              onChange={(_, v) => v && setMode(v)}
              sx={{
                bgcolor: 'transparent',
                p: 0,
                '& .MuiToggleButton-root': {
                  flex: 1,
                  borderRadius: 2,
                  border: 'none',
                  py: 0.875,
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: 13,
                  color: colors.text.secondary,
                  '&.Mui-selected': {
                    bgcolor: colors.primary.main,
                    color: '#FFFFFF',
                    '&:hover': { bgcolor: colors.primary.dark },
                  },
                  '&:hover': {
                    bgcolor: colors.background.page,
                  },
                },
              }}
            >
              <ToggleButton value="tambah">Tambah paket</ToggleButton>
              <ToggleButton value="perpanjang">Perpanjang</ToggleButton>
            </ToggleButtonGroup>
            <Box sx={{ px: 1, pt: 1 }}>
              <Typography variant="caption" sx={{ color: colors.text.secondary, fontSize: 11 }}>
                {mode === 'tambah'
                  ? 'Paket baru ikut masa aktif yang berjalan, dihitung pro-rata.'
                  : 'Semua paket aktif ikut diperpanjang, berlaku diskon durasi.'}
              </Typography>
            </Box>
          </Box>
        )}

        {/* 2. Pilih paket */}
        <Typography
          variant="subtitle1"
          sx={{
            fontWeight: 600,
            color: colors.text.primary,
            fontSize: 16,
            mb: 1, // 8px
            mt: 0,
            lineHeight: 1.3,
          }}
        >
          Pilih paket
        </Typography>

        <Stack spacing={1} mb={2}> {/* 8px gap, 16px after last card */}
          {packages.map((pkg) => {
            const isAktif = addonAktif.includes(pkg.key);
            const isSelected = paket.includes(pkg.key);
            const terkunci = mode === 'tambah' && isAktif;

            return (
              <Box
                key={pkg.key}
                onClick={() => !terkunci && togglePaket(pkg.key)}
                sx={{
                  bgcolor: colors.background.card,
                  border: `1px solid ${isSelected ? colors.primary.main : colors.border}`,
                  borderWidth: isSelected ? 2 : 1,
                  borderRadius: 1.5,
                  p: 1.5, // 12px
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5, // 12px icon to content
                  cursor: terkunci ? 'not-allowed' : 'pointer',
                  opacity: terkunci ? 0.6 : 1,
                  transition: 'all 0.15s',
                  '&:hover': {
                    bgcolor: terkunci ? colors.background.card : isSelected ? colors.primary.light : '#FAFAFA',
                    borderColor: terkunci ? colors.border : isSelected ? colors.primary.main : colors.divider,
                  },
                  boxShadow: isSelected ? `0 0 0 2px ${colors.primary.light}` : 'none',
                }}
                role="button"
                tabIndex={terkunci ? -1 : 0}
                onKeyDown={(e) => {
                  if (!terkunci && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    togglePaket(pkg.key);
                  }
                }}
              >
                <Box
                  sx={{
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    bgcolor: colors.primary.light,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Iconify icon={pkg.icon as any} width={20} sx={{ color: colors.primary.main }} />
                </Box>
                <Box sx={{ flexGrow: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.25 }}>
                    <Typography
                      variant="body1"
                      sx={{
                        fontWeight: 600,
                        color: colors.text.primary,
                        fontSize: 15,
                        lineHeight: 1.3,
                      }}
                    >
                      {pkg.title}
                    </Typography>
                    {isAktif && (
                      <Box
                        sx={{
                          px: 1,
                          py: 0.15,
                          borderRadius: 99,
                          bgcolor: colors.divider,
                          color: colors.text.muted,
                          fontSize: 10,
                          fontWeight: 600,
                        }}
                      >
                        Sudah aktif
                      </Box>
                    )}
                  </Box>
                  <Typography
                    variant="caption"
                    sx={{
                      color: colors.text.secondary,
                      fontSize: 12,
                      lineHeight: 1.4,
                      display: 'block',
                      mb: 0.5, // 4px
                    }}
                  >
                    {pkg.description}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 600,
                      color: colors.primary.main,
                      fontSize: 12,
                      fontVariantNumeric: 'tabular-nums',
                      lineHeight: 1.3,
                    }}
                  >
                    {formatRupiah(pkg.price)} / bulan
                  </Typography>
                </Box>
                {!terkunci && (
                  <Box
                    sx={{
                      width: 24,
                      height: 24,
                      borderRadius: 4,
                      border: `2px solid ${isSelected ? colors.primary.main : colors.border}`,
                      bgcolor: isSelected ? colors.primary.main : colors.background.card,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      transition: 'all 0.15s',
                    }}
                  >
                    {isSelected && (
                      <Iconify icon="solar:check-circle-bold" width={14} sx={{ color: '#FFFFFF' }} />
                    )}
                  </Box>
                )}
              </Box>
            );
          })}
        </Stack>

        {/* 3. Masa aktif */}
        {mode === 'perpanjang' && (
          <>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 600,
                color: colors.text.primary,
                fontSize: 16,
                mb: 1, // 8px
                mt: 0,
                lineHeight: 1.3,
              }}
            >
              Masa aktif
            </Typography>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 1, // 8px
                mb: 2, // 16px
              }}
            >
              {(Object.keys(durasiOptions ?? DURASI) as string[]).map((d) => {
                const opt = getDurasiOption(d, durasiOptions);
                const diskonPct = opt.diskon ? Math.round(opt.diskon * 100) : 0;
                return (
                <Button
                  key={d}
                  variant="outlined"
                  fullWidth
                  disabled={false}
                  onClick={() => setDurasi(d as DurasiKey)}
                  sx={{
                    py: 1, // 8px (with minHeight 56px ensures 56px total)
                    minHeight: 56,
                    borderRadius: 1.5,
                    borderColor: durasi === d ? colors.primary.main : colors.border,
                    bgcolor: durasi === d ? colors.primary.dark : colors.background.card,
                    color: durasi === d ? '#FFFFFF' : colors.text.primary,
                    fontWeight: 600,
                    fontSize: 13,
                    textTransform: 'none',
                    px: 1, // 8px horizontal padding
                    transition: 'all 0.15s',
                    '&:hover': {
                      bgcolor: durasi === d ? colors.primary.main : '#FAFAFA',
                      borderColor: durasi === d ? colors.primary.main : colors.divider,
                    },
                    '&.Mui-focused': {
                      boxShadow: `0 0 0 2px ${colors.primary.light}`,
                    },
                  }}
                >
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, fontSize: 13, lineHeight: 1.3 }}>
                      {d} bulan
                    </Typography>
                    {diskonPct > 0 && (
                      <Typography
                        variant="caption"
                        sx={{
                          color: durasi === d ? 'rgba(255,255,255,0.8)' : colors.primary.main,
                          fontWeight: 600,
                          fontSize: 10,
                          lineHeight: 1.3,
                          mt: 0.25,
                          display: 'block',
                        }}
                      >
                        Hemat {diskonPct}%
                      </Typography>
                    )}
                  </Box>
                </Button>
                );
              })}
            </Box>
          </>
        )}

        {/* 4. Rincian pembayaran */}
        <Card
          sx={{
            bgcolor: colors.background.card,
            border: `1px solid ${colors.border}`,
            borderRadius: 2,
            boxShadow: 'none',
            p: 2, // 16px
            mb: 1.5, // 12px
          }}
        >
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              color: colors.text.primary,
              fontSize: 16,
              mb: 1, // 8px
              lineHeight: 1.3,
            }}
          >
            Rincian pembayaran
          </Typography>

          {pesanan.lines.length === 0 ? (
            <Typography
              variant="body2"
              sx={{
                color: colors.text.secondary,
                textAlign: 'center',
                py: 3, // 24px
                fontSize: 13,
                mt: 0.5, // 4px
              }}
            >
              Pilih minimal satu paket untuk melihat rincian.
            </Typography>
          ) : (
            <Stack spacing={1}> {/* 8px gap between items */}
              {pesanan.lines.map((line) => (
                <Box key={line.key} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography
                      variant="body2"
                      sx={{
                        color: colors.text.primary,
                        fontWeight: 600,
                        fontSize: 14,
                        lineHeight: 1.4,
                        mb: 0.25, // 2px
                      }}
                    >
                      {line.label}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        color: colors.text.secondary,
                        fontSize: 12,
                        fontFamily: 'monospace',
                        lineHeight: 1.4,
                        display: 'block',
                        mt: 0,
                      }}
                    >
                      {line.detail}
                    </Typography>
                  </Box>
                  <Typography
                    variant="body2"
                    sx={{
                      color: colors.text.primary,
                      fontWeight: 600,
                      fontSize: 14,
                      fontFamily: 'monospace',
                      fontVariantNumeric: 'tabular-nums',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {formatRupiah(line.harga)}
                  </Typography>
                </Box>
              ))}

              <Box sx={{ borderTop: `1px solid ${colors.divider}`, my: 1 }} /> {/* 8px before/after */}

              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" sx={{ color: colors.text.secondary, fontSize: 14 }}>
                  Subtotal
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: colors.text.secondary,
                    fontWeight: 600,
                    fontSize: 14,
                    fontFamily: 'monospace',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formatRupiah(pesanan.subtotal)}
                </Typography>
              </Box>

              {pesanan.diskon > 0 && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}> {/* 8px */}
                  <Typography
                    variant="body2"
                    sx={{
                      color: colors.primary.main,
                      fontSize: 14,
                      fontWeight: 500,
                    }}
                  >
                    Diskon {DURASI[durasi].diskon * 100}% ({durasi} bulan)
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      color: colors.primary.main,
                      fontWeight: 600,
                      fontSize: 14,
                      fontFamily: 'monospace',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    -{formatRupiah(pesanan.diskon)}
                  </Typography>
                </Box>
              )}

              <Box sx={{ borderTop: `1px solid ${colors.border}`, pt: 1, mt: 1 }}> {/* 8px before/after divider */}
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 700,
                      color: colors.text.primary,
                      fontSize: 15,
                      lineHeight: 1.3,
                    }}
                  >
                    Total
                  </Typography>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 700,
                      color: colors.primary.dark,
                      fontSize: 17,
                      fontFamily: 'monospace',
                      fontVariantNumeric: 'tabular-nums',
                      lineHeight: 1.3,
                    }}
                  >
                    {formatRupiah(pesanan.total)}
                  </Typography>
                </Box>
              </Box>

              {mode === 'perpanjang' && aktifSampai && (
                <Box
                  sx={{
                    bgcolor: colors.background.page,
                    borderRadius: 1,
                    px: 1.5, // 12px horizontal
                    py: 1.25, // 10px vertical
                    mt: 1, // 8px
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1, // 8px
                  }}
                >
                  <Iconify icon="solar:calendar-date-bold" width={18} sx={{ color: colors.text.secondary }} />
                  <Typography
                    variant="caption"
                    sx={{
                      color: colors.text.secondary,
                      fontSize: 11,
                      lineHeight: 1.4,
                    }}
                  >
                    Semua paket aktif sampai{' '}
                    <Box component="span" sx={{ fontWeight: 600, color: colors.text.primary }}>
                      {calculateNextActiveDate()}
                    </Box>
                  </Typography>
                </Box>
              )}

                <Typography
                  variant="caption"
                  sx={{
                    color: colors.text.muted,
                    fontSize: 11,
                    lineHeight: 1.5,
                    mt: 1, // 8px
                    display: 'block',
                  }}
                >
                Harga di atas perkiraan. Total akhir dan cara pembayaran dikonfirmasi setelah QR dibuat.
              </Typography>
            </Stack>
          )}
        </Card>

        {/* 5. Tombol Lanjutkan Pembayaran */}
        <Button
          ref={triggerRef}
          variant="contained"
          fullWidth
          disabled={!hasPaket || saving}
          onClick={onLanjutkan}
          sx={{
            bgcolor: hasPaket ? colors.primary.main : colors.divider,
            color: hasPaket ? '#FFFFFF' : colors.text.muted,
            borderRadius: 1.5,
            py: 1.75, // 14px
            fontWeight: 700,
            textTransform: 'none',
            fontSize: 14,
            mt: 1.5, // 12px from card
            minHeight: 52,
            '&:hover': {
              bgcolor: hasPaket ? colors.primary.dark : colors.divider,
            },
            '&:disabled': {
              bgcolor: colors.divider,
              color: colors.text.muted,
            },
          }}
        >
          {saving ? (
            <CircularProgress size={20} sx={{ color: '#FFFFFF' }} />
          ) : hasPaket ? (
            'Lanjutkan Pembayaran'
          ) : (
            'Pilih paket dulu'
          )}
        </Button>
      </Stack>

      {/* Modal error */}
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
            borderRadius: 2,
            mx: 1.5,
            p: 3,
            textAlign: 'center',
            bgcolor: colors.background.card,
          },
        }}
      >
        <Box>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: '50%',
              bgcolor: authError ? colors.divider : '#FEECEC',
              color: authError ? colors.text.secondary : '#D93025',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 1.5,
            }}
          >
            <Iconify icon="solar:danger-bold" width={24} />
          </Box>
          <Typography
            id="paket-error-title"
            variant="subtitle1"
            sx={{ fontWeight: 700, color: colors.text.primary, mb: 1 }}
          >
            {authError ? 'Sesi Berakhir' : 'Terjadi Kesalahan'}
          </Typography>
          <Typography
            id="paket-error-desc"
            variant="body2"
            sx={{ color: colors.text.secondary, mb: 3, fontSize: 13, lineHeight: 1.5 }}
          >
            {errorMsg}
          </Typography>
          <Stack direction="column" spacing={1.5} sx={{ width: '100%' }}>
            {authError ? (
              <Button
                variant="contained"
                fullWidth
                onClick={handleLoginAgain}
                sx={{
                  bgcolor: colors.primary.main,
                  color: '#FFFFFF',
                  borderRadius: 1.5,
                  py: 1.25,
                  minHeight: 48,
                  textTransform: 'none',
                  fontWeight: 600,
                  '&:hover': { bgcolor: colors.primary.dark },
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
                  bgcolor: colors.primary.main,
                  color: '#FFFFFF',
                  borderRadius: 1.5,
                  py: 1.25,
                  minHeight: 48,
                  textTransform: 'none',
                  fontWeight: 600,
                  '&:hover': { bgcolor: colors.primary.dark },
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
                borderColor: colors.border,
                color: colors.text.primary,
                borderRadius: 1.5,
                py: 1.25,
                minHeight: 48,
                textTransform: 'none',
                fontWeight: 600,
                '&:hover': { bgcolor: '#FAFAFA', borderColor: colors.divider },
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