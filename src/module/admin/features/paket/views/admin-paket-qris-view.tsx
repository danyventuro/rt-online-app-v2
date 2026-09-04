import { useRef, useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { paths } from 'src/routes/paths';

import { Iconify } from 'src/shared/ui/iconify';
import { formatAktifSampaiId } from 'src/module/admin/utils/subscription-status';
import { todayLocal, formatRupiah, hitungPesanan, parseLocalDate } from 'src/module/admin/utils/paket-rt';

import { usePaketProfile } from '../hooks/use-paket-profile';
import { getStatus, getQrisImageBlob, type PaketStatus } from '../api';

const POLL_INTERVAL = 3000;
const MAX_ERROR_STREAK = 3;

export function AdminPaketQrisView() {
  const { slug } = useParams() as { slug?: string };
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const trxId = searchParams.get('trx') || '';

  const { refresh: refreshProfile, status: subStatus, loading: profileLoading } = usePaketProfile(slug);

  const [status, setStatus] = useState<PaketStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qrisUrl, setQrisUrl] = useState<string | null>(null);
  const [qrisError, setQrisError] = useState<string | null>(null);
  const [profileReady, setProfileReady] = useState(false);
  const errorStreak = useRef(0);
  const pollCount = useRef(0);

  const fetchStatus = useCallback(async () => {
    if (!trxId) {
      setError('trx_id tidak ada di URL');
      setLoading(false);
      return;
    }
    try {
      const res = await getStatus(trxId);
      setStatus(res);
      setError(null);
      errorStreak.current = 0;
      // Jika success, pakai profile dari response BE (atomic read) atau fallback ke refresh
      if (res.status === 'success') {
        if (res.profile) {
          setProfileReady(true);
        } else {
          await refreshProfile();
          setProfileReady(true);
        }
      }
    } catch (e) {
      const msg = (e as Error).message;
      setError(msg);
      errorStreak.current += 1;
      if (errorStreak.current >= MAX_ERROR_STREAK) {
        // Stop polling after 3 errors
      }
    } finally {
      setLoading(false);
    }
  }, [trxId, refreshProfile]);

  const fetchQris = useCallback(async () => {
    if (!trxId) return;
    try {
      const url = await getQrisImageBlob(trxId);
      setQrisUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch (e) {
      setQrisError((e as Error).message);
    }
  }, [trxId]);

  useEffect(() => {
    fetchStatus();
    fetchQris();
    return () => {
      if (qrisUrl) URL.revokeObjectURL(qrisUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchStatus, fetchQris]);

  // Polling
  useEffect(() => {
    if (!status || status.status !== 'pending') return undefined;
    if (errorStreak.current >= MAX_ERROR_STREAK) return undefined;
    if (pollCount.current >= 28800) return undefined;
    const timer = setTimeout(() => {
      pollCount.current += 1;
      fetchStatus();
    }, POLL_INTERVAL);
    return () => clearTimeout(timer);
  }, [status, fetchStatus]);

  // Cleanup blob on unmount
  useEffect(
    () => () => {
      if (qrisUrl) URL.revokeObjectURL(qrisUrl);
    },
    [qrisUrl]
  );

  const handleDownload = () => {
    if (!qrisUrl || !status) return;
    const a = document.createElement('a');
    a.href = qrisUrl;
    a.download = `qris-paket-${status.nominal}.png`;
    a.click();
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 8, gap: 2 }} aria-busy>
        <CircularProgress sx={{ color: 'primary.main' }} />
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Memuat pembayaran…
        </Typography>
      </Box>
    );
  }

  if (error && !status) {
    return (
      <Stack spacing={2} sx={{ py: 4, alignItems: 'center' }}>
        <Box sx={{ width: 48, height: 48, borderRadius: '50%', bgcolor: 'error.lighter', color: 'error.main', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Iconify icon="solar:danger-bold" width={24} />
        </Box>
        <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center' }}>
          Gagal memuat pembayaran: {error}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button variant="contained" onClick={fetchStatus} sx={{ bgcolor: 'primary.main', textTransform: 'none' }}>
            Coba lagi
          </Button>
          <Button variant="outlined" onClick={() => navigate(slug ? paths.admin.paket(slug) : '/admin/paket')} sx={{ textTransform: 'none', borderColor: 'divider' }}>
            Kembali ke pilih paket
          </Button>
        </Stack>
      </Stack>
    );
  }

  if (!status) {
    return (
      <Box sx={{ py: 8, textAlign: 'center' }}>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Tagihan tidak ditemukan
        </Typography>
      </Box>
    );
  }

  // Hitung rincian sahih
  const hariIni = todayLocal();
  const isAddon = typeof status.paket !== 'string' && status.paket?.type === 'addon';
  const paketKeys = isAddon ? (status.paket as { keys: string[] }).keys : [];
  const paketMode = isAddon ? (status.paket as { mode: string }).mode as 'tambah' | 'perpanjang' : 'perpanjang';
  const paketBulan = isAddon ? (status.paket as { bulan: number }).bulan : 0;
  const addonAktif = subStatus.addons as string[];
  const aktifSampai = subStatus.activeUntil ?? null;
  const hargaMap = subStatus.prices;

  const pesanan = isAddon
    ? hitungPesanan({
        pilihan: paketKeys as never,
        mode: paketMode,
        durasi: String(paketBulan) as never,
        aktifSampai: status.tanggalTagihan || aktifSampai,
        hariIni: status.tanggalTagihan ? (parseLocalDate(status.tanggalTagihan) ?? hariIni) : hariIni,
        hargaMap,
        addonAktif: addonAktif as never,
      })
    : null;

  const kodeUnik = pesanan ? status.nominal - pesanan.total : 0;
  const rincianSahih = kodeUnik >= 0 && kodeUnik <= 999;

  // Success
  if (status.status === 'success') {
    return (
      <Stack spacing={2} sx={{ py: 2 }}>
        <Card sx={{ p: 4, textAlign: 'center', borderRadius: 3, border: '1px solid', borderColor: 'divider' }} role="status" aria-live="polite">
          <Box sx={{ width: 56, height: 56, borderRadius: '50%', bgcolor: 'success.lighter', color: 'success.main', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 1.5 }}>
            <Iconify icon="solar:check-circle-bold" width={32} />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main', mb: 0.5 }}>
            Pembayaran berhasil
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
            Paket Anda sudah aktif. Terima kasih
          </Typography>
          <Box sx={{ borderTop: '1px dashed', borderColor: 'divider', pt: 2, mt: 2, textAlign: 'left' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', mb: 1 }}>
              Rincian pembayaran
            </Typography>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: 13 }}>Total</Typography>
              <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 600, fontSize: 13 }}>{formatRupiah(status.nominal)}</Typography>
            </Box>
            {profileReady && subStatus.activeUntil ? (
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: 11 }}>
                Aktif sampai {formatAktifSampaiId(subStatus.activeUntil)}
              </Typography>
            ) : !profileReady ? (
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: 11 }}>
                Memuat masa aktif…
              </Typography>
            ) : null}
          </Box>
        </Card>
        <Button
          variant="contained"
          fullWidth
          onClick={() => navigate(slug ? paths.admin.home(slug) : '/admin')}
          sx={{ bgcolor: 'primary.main', borderRadius: 2, py: 1.5, textTransform: 'none', fontWeight: 600 }}
        >
          Kembali ke Kelola Organisasi
        </Button>
      </Stack>
    );
  }

  // Expired / Canceled
  if (status.status === 'expired' || status.status === 'canceled') {
    return (
      <Stack spacing={2} sx={{ py: 2 }}>
        <Card sx={{ p: 4, textAlign: 'center', borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ width: 48, height: 48, borderRadius: '50%', bgcolor: 'grey.100', color: 'text.secondary', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 1.5 }}>
            <Iconify icon="solar:danger-bold" width={24} />
          </Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'text.primary' }}>
            {status.status === 'expired' ? 'Tagihan sudah kadaluarsa' : 'Tagihan dibatalkan'}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2, fontSize: 13 }}>
            QRIS ini tidak bisa dipakai lagi. Buat tagihan baru untuk melanjutkan.
          </Typography>
          <Box sx={{ borderTop: '1px dashed', borderColor: 'divider', pt: 2, mt: 2, textAlign: 'left' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', mb: 1 }}>
              Rincian pembayaran
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: 13 }}>
              Total {formatRupiah(status.nominal)}
            </Typography>
          </Box>
        </Card>
        <Button
          variant="contained"
          fullWidth
          onClick={() => navigate(slug ? paths.admin.paket(slug) : '/admin/paket')}
          sx={{ bgcolor: 'primary.main', borderRadius: 2, py: 1.5, textTransform: 'none', fontWeight: 600 }}
        >
          Buat tagihan baru
        </Button>
      </Stack>
    );
  }

  // Pending — §6.2 A
  return (
    <Stack spacing={2} sx={{ pb: 2 }}>
      <Card sx={{ p: 2, borderRadius: 3, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        {/* QRIS */}
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5 }}>
          {qrisUrl && !qrisError ? (
            <Box
              component="img"
              src={qrisUrl}
              alt="QRIS"
              sx={{ width: '100%', maxWidth: 280, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}
            />
          ) : (
            <Box sx={{ width: '100%', maxWidth: 280, height: 280, borderRadius: 2, bgcolor: 'grey.100', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {qrisError ? (
                <Typography variant="caption" sx={{ color: 'error.main', textAlign: 'center', px: 2 }}>
                  Gagal memuat QRIS: {qrisError}
                </Typography>
              ) : (
                <CircularProgress size={32} sx={{ color: 'primary.main' }} />
              )}
            </Box>
          )}
          <Box sx={{ width: '100%', maxWidth: 280, bgcolor: 'primary.lighter', borderRadius: 2, p: 1.5, textAlign: 'center' }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: 10, letterSpacing: '0.08em', fontWeight: 600, textTransform: 'uppercase' }}>
              Nominal
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, color: 'primary.main', fontVariantNumeric: 'tabular-nums' }}>
              {formatRupiah(status.nominal)}
            </Typography>
          </Box>
          <Button
            variant="outlined"
            fullWidth
            onClick={handleDownload}
            disabled={!qrisUrl}
            startIcon={<Iconify icon="solar:download-bold" width={16} />}
            sx={{ maxWidth: 280, borderColor: 'primary.light', color: 'primary.main', borderRadius: 2, textTransform: 'none' }}
          >
            Unduh QRIS
          </Button>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main', animation: 'pulse 1.5s infinite' }} aria-hidden />
            <Typography variant="caption" sx={{ fontSize: 11 }} aria-live="polite">
              Menunggu pembayaran…
            </Typography>
          </Box>
        </Box>
      </Card>

      {/* Rincian — bentuk sama persis dengan /admin/paket */}
      <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>
            Rincian pembayaran
          </Typography>
        </Box>
        <Box sx={{ p: 2 }}>
          {rincianSahih && pesanan ? (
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
                  <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 500, fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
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
                    Hemat {pesanan.bulan} bulan ({Math.round((pesanan.diskon / pesanan.subtotal) * 100)}%)
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'primary.main', fontWeight: 500, fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
                    -{formatRupiah(pesanan.diskon)}
                  </Typography>
                </Box>
              )}
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: 13 }}>Kode unik</Typography>
                <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 500, fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
                  +{formatRupiah(kodeUnik)}
                </Typography>
              </Box>
              <Box sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 1, display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', fontSize: 13 }}>Total</Typography>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main', fontSize: 14, fontVariantNumeric: 'tabular-nums' }}>
                  {formatRupiah(status.nominal)}
                </Typography>
              </Box>
            </Stack>
          ) : (
            <Stack spacing={1}>
              {isAddon &&
                (paketKeys as string[]).map((k) => (
                  <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" sx={{ color: 'text.primary', fontSize: 13 }}>
                      {k === 'auto_payment' ? 'Auto Payment' : 'Chatbot WA'}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'success.main', fontWeight: 600 }}>
                      ✓
                    </Typography>
                  </Box>
                ))}
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: 11 }}>
                {paketMode === 'tambah' ? 'Paket baru ikut masa aktif yang berjalan.' : `Perpanjang ${paketBulan} bulan untuk semua paket aktif.`}
              </Typography>
              <Box sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 1, display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>Total</Typography>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>
                  {formatRupiah(status.nominal)}
                </Typography>
              </Box>
            </Stack>
          )}
        </Box>
      </Card>
    </Stack>
  );
}
