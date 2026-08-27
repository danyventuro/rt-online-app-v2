import { useState } from 'react';
import { useParams } from 'react-router';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { Iconify } from 'src/shared/ui/iconify';
import { DURASI, PAKET_HARGA, hitungTotal, hitungDiskon, formatRupiah, type PaketKey, type DurasiKey, buildPaketRingkasan } from 'src/module/admin/utils/paket-rt';

import { useAdminAuth } from '../../auth/hooks/use-admin-auth';

export function AdminPaketView() {
  const { slug } = useParams() as { slug?: string };
  const { entry } = useAdminAuth(slug);
  const [paket, setPaket] = useState<PaketKey[]>([]);
  const [durasi, setDurasi] = useState<DurasiKey>('6');

  const togglePaket = (key: PaketKey) => {
    setPaket((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const total = hitungTotal(paket, durasi);
  const diskon = hitungDiskon(paket, durasi);
  const hasPaket = paket.length > 0;

  const onLanjutkan = () => {
    const ringkasan = buildPaketRingkasan(paket, durasi, total);
    const rawTarget =
      (import.meta.env.VITE_VENTURO_WA as string) || entry?.waAdmin || '6281234567890';
    const target = rawTarget.replace(/\D/g, '');
    const text = encodeURIComponent(ringkasan);
    window.open(`https://wa.me/${target}?text=${text}`, '_blank');
  };

  const packages = [
    {
      key: 'auto_payment' as PaketKey,
      icon: 'solar:wallet-2-bold',
      title: 'Auto Payment',
      description: 'Otomatiskan proses pembayaran dan pencatatan.',
      price: PAKET_HARGA.auto_payment,
    },
    {
      key: 'chatbot_wa' as PaketKey,
      icon: 'solar:smartphone-2-bold',
      title: 'Chatbot WhatsApp',
      description: 'Layanan chatbot WhatsApp untuk membantu komunikasi RT.',
      price: PAKET_HARGA.chatbot_wa,
    },
  ];

  return (
    <Stack spacing={2}>
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 700, color: '#0F172A', mb: 0.5 }}>
          Paket
        </Typography>
        <Typography variant="body2" sx={{ color: '#64748B' }}>
          Kelola layanan tambahan dan langganan RT.
        </Typography>
      </Box>

      {/* Current Plan */}
      <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'grey.200', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'grey.100' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#0F172A' }}>
              Paket Aktif
            </Typography>
            <Box
              sx={{
                px: 1.5,
                py: 0.25,
                borderRadius: 1,
                bgcolor: '#EFF6FF',
                color: '#2563EB',
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              Free
            </Box>
          </Box>
        </Box>
        <Box sx={{ px: 2, py: 1.5 }}>
          <Typography variant="body2" sx={{ color: '#64748B', fontSize: 13 }}>
            Belum ada layanan tambahan aktif.
          </Typography>
        </Box>
      </Card>

      {/* Package Selection */}
      <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'grey.200', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'grey.100' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#0F172A' }}>
            Pilih Layanan
          </Typography>
        </Box>
        <Stack spacing={0}>
          {packages.map((pkg, index) => {
            const isSelected = paket.includes(pkg.key);
            return (
              <Box
                key={pkg.key}
                onClick={() => togglePaket(pkg.key)}
                sx={{
                  p: 2,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  cursor: 'pointer',
                  borderBottom: index < packages.length - 1 ? '1px solid' : 'none',
                  borderColor: isSelected ? '#BFDBFE' : 'grey.100',
                  bgcolor: isSelected ? '#EFF6FF' : 'transparent',
                  border: isSelected ? '1px solid' : 'none',
                  borderRadius: 2,
                  mx: 1,
                  my: 0.75,
                  transition: 'all 0.15s',
                  '&:hover': { bgcolor: isSelected ? '#EFF6FF' : 'grey.50' },
                }}
              >
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    bgcolor: isSelected ? '#2563EB' : '#EFF6FF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Iconify icon={pkg.icon as any} width={22} sx={{ color: isSelected ? 'common.white' : '#2563EB' }} />
                </Box>
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#0F172A', fontSize: 13 }}>
                    {pkg.title}
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#64748B', display: 'block', fontSize: 11 }}>
                    {pkg.description}
                  </Typography>
                  <Typography variant="caption" sx={{ fontWeight: 600, color: '#2563EB', display: 'block', mt: 0.25 }}>
                    {formatRupiah(pkg.price)} / bulan
                  </Typography>
                </Box>
                <Box
                  sx={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    border: '2px solid',
                    borderColor: isSelected ? '#2563EB' : 'grey.300',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {isSelected && (
                    <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#2563EB' }} />
                  )}
                </Box>
              </Box>
            );
          })}
        </Stack>
      </Card>

      {/* Billing Period */}
      <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'grey.200', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'grey.100' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#0F172A' }}>
            Masa Aktif
          </Typography>
        </Box>
        <Box sx={{ p: 2 }}>
          <ToggleButtonGroup
            exclusive
            fullWidth
            value={durasi}
            onChange={(_, v) => v && setDurasi(v)}
            sx={{
              '& .MuiToggleButton-root': {
                flex: 1,
                flexDirection: 'column',
                py: 1.5,
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'grey.200',
                textTransform: 'none',
                '&.Mui-selected': {
                  bgcolor: '#EFF6FF',
                  borderColor: '#BFDBFE',
                  color: '#2563EB',
                  '&:hover': { bgcolor: '#EFF6FF' },
                },
              },
            }}
          >
            <ToggleButton value="1">
              <Typography variant="body2" sx={{ fontWeight: 600, fontSize: 13 }}>1 bulan</Typography>
            </ToggleButton>
            <ToggleButton value="6">
              <Typography variant="body2" sx={{ fontWeight: 600, fontSize: 13 }}>6 bulan</Typography>
              <Typography variant="caption" sx={{ color: '#2563EB', fontWeight: 600, fontSize: 10 }}>
                Hemat 10%
              </Typography>
            </ToggleButton>
            <ToggleButton value="12">
              <Typography variant="body2" sx={{ fontWeight: 600, fontSize: 13 }}>12 bulan</Typography>
              <Typography variant="caption" sx={{ color: '#2563EB', fontWeight: 600, fontSize: 10 }}>
                Hemat 20%
              </Typography>
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
      </Card>

      {/* Payment Summary */}
      <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'grey.200', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'grey.100' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#0F172A' }}>
            Rincian Pembayaran
          </Typography>
        </Box>
        <Box sx={{ p: 2 }}>
          {!hasPaket ? (
            <Typography variant="body2" sx={{ color: '#64748B', textAlign: 'center', py: 1.5, fontSize: 13 }}>
              Pilih minimal satu layanan untuk melihat rincian pembayaran.
            </Typography>
          ) : (
            <Stack spacing={1}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" sx={{ color: '#64748B', fontSize: 13 }}>Layanan</Typography>
                <Typography variant="body2" sx={{ color: '#0F172A', fontWeight: 500, fontSize: 13 }}>
                  {paket.map((p) => p === 'auto_payment' ? 'Auto Payment' : 'Chatbot WA').join(', ')}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" sx={{ color: '#64748B', fontSize: 13 }}>Periode</Typography>
                <Typography variant="body2" sx={{ color: '#0F172A', fontWeight: 500, fontSize: 13 }}>
                  {durasi} bulan
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" sx={{ color: '#64748B', fontSize: 13 }}>Subtotal</Typography>
                <Typography variant="body2" sx={{ color: '#0F172A', fontWeight: 500, fontSize: 13 }}>
                  {formatRupiah(total + diskon)}
                </Typography>
              </Box>
              {diskon > 0 && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" sx={{ color: '#2563EB', fontSize: 13 }}>
                    Diskon {DURASI[durasi].diskon * 100}%
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#2563EB', fontWeight: 500, fontSize: 13 }}>
                    -{formatRupiah(diskon)}
                  </Typography>
                </Box>
              )}
              <Box sx={{ borderTop: '1px solid', borderColor: 'grey.100', pt: 1, display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#0F172A', fontSize: 13 }}>Total</Typography>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0F172A', fontSize: 13 }}>{formatRupiah(total)}</Typography>
              </Box>
              <Typography variant="caption" sx={{ color: '#64748B', fontSize: 11 }}>
                Harga di atas perkiraan. Total akhir dan cara pembayaran dikonfirmasi tim RT sebelum paket diaktifkan.
              </Typography>
            </Stack>
          )}
        </Box>
      </Card>

      {/* Checkout CTA */}
      <Button
        variant="contained"
        fullWidth
        disabled={!hasPaket}
        onClick={onLanjutkan}
        startIcon={!hasPaket ? undefined : <Iconify icon="solar:alt-arrow-right-bold" width={18} />}
        sx={{
          bgcolor: hasPaket ? '#2563EB' : 'grey.200',
          color: hasPaket ? 'common.white' : 'grey.400',
          borderRadius: 2,
          py: 1.2,
          fontWeight: 600,
          textTransform: 'none',
          '&:hover': { bgcolor: hasPaket ? '#1D4ED8' : 'grey.200' },
        }}
      >
        {hasPaket ? 'Lanjutkan Pembayaran' : 'Pilih layanan terlebih dahulu'}
      </Button>
    </Stack>
  );
}