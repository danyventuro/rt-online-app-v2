import { useState } from 'react';
import { useParams } from 'react-router';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Typography from '@mui/material/Typography';
import ToggleButton from '@mui/material/ToggleButton';
import FormControlLabel from '@mui/material/FormControlLabel';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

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

  const handleCardKeyDown = (e: React.KeyboardEvent, key: PaketKey) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      togglePaket(key);
    }
  };

  return (
    <Stack spacing={2}>
      <Card sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none', overflow: 'hidden' }}>
        <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="subtitle1" fontWeight={700}>
            Paket Aktif
          </Typography>
        </Box>
        <Box sx={{ p: 2 }}>
          <Typography variant="body2" color="text.secondary">
            Free — Belum ada paket berbayar. Pilih paket di bawah untuk menambah layanan.
          </Typography>
        </Box>
      </Card>

      <Card sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none', overflow: 'hidden' }}>
        <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="subtitle1" fontWeight={700}>
            Pilih Paket
          </Typography>
        </Box>
        <Stack spacing={0}>
          <Box
            role="checkbox"
            aria-checked={paket.includes('auto_payment')}
            tabIndex={0}
            onClick={() => togglePaket('auto_payment')}
            onKeyDown={(e) => handleCardKeyDown(e, 'auto_payment')}
            sx={{
              p: 2,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              cursor: 'pointer',
              borderBottom: '1px solid',
              borderColor: 'divider',
              bgcolor: paket.includes('auto_payment') ? 'primary.lighter' : 'transparent',
              '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
              '&:hover': { bgcolor: 'grey.50' },
            }}
          >
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="subtitle2">Auto Payment</Typography>
              <Typography variant="caption" color="text.secondary">
                Layanan tambahan berbayar; rincian manfaatnya dikonfirmasi tim RT sebelum aktivasi.
              </Typography>
              <Typography variant="caption" fontWeight={700} sx={{ display: 'block', mt: 0.5 }}>
                {formatRupiah(PAKET_HARGA.auto_payment)} / bulan
              </Typography>
            </Box>
            <FormControlLabel
              control={
                <Checkbox
                  checked={paket.includes('auto_payment')}
                  onChange={() => togglePaket('auto_payment')}
                  onClick={(e) => e.stopPropagation()}
                  inputProps={{ 'aria-label': 'Pilih Auto Payment' }}
                />
              }
              label=""
              sx={{ m: 0 }}
            />
          </Box>
          <Box
            role="checkbox"
            aria-checked={paket.includes('chatbot_wa')}
            tabIndex={0}
            onClick={() => togglePaket('chatbot_wa')}
            onKeyDown={(e) => handleCardKeyDown(e, 'chatbot_wa')}
            sx={{
              p: 2,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              cursor: 'pointer',
              bgcolor: paket.includes('chatbot_wa') ? 'primary.lighter' : 'transparent',
              '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
              '&:hover': { bgcolor: 'grey.50' },
            }}
          >
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="subtitle2">Chatbot WA</Typography>
              <Typography variant="caption" color="text.secondary">
                Layanan tambahan berbayar; rincian manfaatnya dikonfirmasi tim RT sebelum aktivasi.
              </Typography>
              <Typography variant="caption" fontWeight={700} sx={{ display: 'block', mt: 0.5 }}>
                {formatRupiah(PAKET_HARGA.chatbot_wa)} / bulan
              </Typography>
            </Box>
            <FormControlLabel
              control={
                <Checkbox
                  checked={paket.includes('chatbot_wa')}
                  onChange={() => togglePaket('chatbot_wa')}
                  onClick={(e) => e.stopPropagation()}
                  inputProps={{ 'aria-label': 'Pilih Chatbot WA' }}
                />
              }
              label=""
              sx={{ m: 0 }}
            />
          </Box>
        </Stack>
      </Card>

      <Card sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none', overflow: 'hidden' }}>
        <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="subtitle1" fontWeight={700}>
            Masa Aktif
          </Typography>
        </Box>
        <Box sx={{ p: 2 }}>
          <ToggleButtonGroup
            exclusive
            fullWidth
            value={durasi}
            onChange={(_, v) => v && setDurasi(v)}
            sx={{ '& .MuiToggleButton-root': { flex: 1, flexDirection: 'column', py: 1.5 } }}
          >
            <ToggleButton value="1">
              <Typography variant="body2">1 bulan</Typography>
            </ToggleButton>
            <ToggleButton value="6">
              <Typography variant="body2">6 bulan</Typography>
              <Typography variant="caption" color="success.main">
                Hemat 10%
              </Typography>
            </ToggleButton>
            <ToggleButton value="12">
              <Typography variant="body2">12 bulan</Typography>
              <Typography variant="caption" color="success.main">
                Hemat 20%
              </Typography>
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
      </Card>

      <Card sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none', overflow: 'hidden' }}>
        <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="subtitle1" fontWeight={700}>
            Rincian Pembayaran
          </Typography>
        </Box>
        <Box sx={{ p: 2 }}>
          {!hasPaket ? (
            <Typography variant="body2" color="text.secondary">
              Belum ada paket dipilih. Centang minimal satu paket di atas.
            </Typography>
          ) : (
            <Stack spacing={1}>
              {paket.includes('auto_payment') ? (
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2">Auto Payment</Typography>
                  <Typography variant="body2">
                    {formatRupiah(PAKET_HARGA.auto_payment)} × {durasi} bln
                  </Typography>
                </Box>
              ) : null}
              {paket.includes('chatbot_wa') ? (
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2">Chatbot WA</Typography>
                  <Typography variant="body2">
                    {formatRupiah(PAKET_HARGA.chatbot_wa)} × {durasi} bln
                  </Typography>
                </Box>
              ) : null}
              {DURASI[durasi].diskon > 0 ? (
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" color="success.main">
                    Diskon {DURASI[durasi].diskon * 100}%
                  </Typography>
                  <Typography variant="caption" color="success.main">
                    -{formatRupiah(diskon)}
                  </Typography>
                </Box>
              ) : null}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', pt: 1, borderTop: '1px dashed', borderColor: 'divider' }}>
                <Typography variant="subtitle2">Total</Typography>
                <Typography variant="subtitle2">{formatRupiah(total)}</Typography>
              </Box>
              <Typography variant="caption" color="text.secondary">
                Harga di atas perkiraan. Total akhir dan cara pembayaran dikonfirmasi tim RT sebelum paket diaktifkan.
              </Typography>
            </Stack>
          )}
        </Box>
      </Card>

      <Button
        variant="contained"
        fullWidth
        disabled={!hasPaket}
        onClick={onLanjutkan}
        sx={{ py: 1.2, bgcolor: 'primary.main', '&:hover': { bgcolor: 'primary.dark' } }}
      >
        {hasPaket ? 'Lanjutkan via WhatsApp' : 'Pilih paket dulu'}
      </Button>
    </Stack>
  );
}