import { useState } from 'react';
import { useParams, useNavigate } from 'react-router';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Typography from '@mui/material/Typography';
import Container from '@mui/material/Container';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import FormControlLabel from '@mui/material/FormControlLabel';

import { paths } from 'src/routes/paths';

import { PAKET_HARGA, DURASI, hitungTotal, hitungDiskon, formatRupiah, buildPaketRingkasan, type PaketKey, type DurasiKey } from 'src/module/admin/utils/paket-rt';
import { useAdminAuth } from '../../auth/hooks/use-admin-auth';

export function AdminPaketView() {
  const { slug } = useParams() as { slug?: string };
  const navigate = useNavigate();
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
    // Venturo admin number dari env atau fallback waAdmin RT; normalisasi digits only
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
    <Container maxWidth="sm" sx={{ py: 3 }}>
      <Stack spacing={2}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Button onClick={() => navigate(slug ? paths.admin.home(slug) : paths.share.root)}>{'←'}</Button>
          <Typography variant="h6" sx={{ flexGrow: 1, textAlign: 'center' }}>
            Pilih Paket
          </Typography>
          <Box sx={{ width: 64 }} />
        </Box>

        <Card sx={{ p: 2 }}>
          <Typography variant="overline" color="text.secondary">
            Paket Aktif
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.5 }}>
            Free — Belum ada paket berbayar. Pilih paket di bawah untuk menambah layanan.
          </Typography>
        </Card>

        <Typography variant="subtitle2">Pilih paket</Typography>

        <Card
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
            border: '1px solid',
            borderColor: paket.includes('auto_payment') ? 'primary.main' : 'divider',
            bgcolor: paket.includes('auto_payment') ? 'primary.lighter' : 'background.paper',
            '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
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
        </Card>

        <Card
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
            border: '1px solid',
            borderColor: paket.includes('chatbot_wa') ? 'primary.main' : 'divider',
            bgcolor: paket.includes('chatbot_wa') ? 'primary.lighter' : 'background.paper',
            '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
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
        </Card>

        <Typography variant="subtitle2">Masa aktif</Typography>
        <ToggleButtonGroup
          exclusive
          fullWidth
          value={durasi}
          onChange={(_, v) => v && setDurasi(v)}
          sx={{ '& .MuiToggleButton-root': { flex: 1, flexDirection: 'column', py: 1 } }}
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

        <Card sx={{ p: 2 }}>
          <Typography variant="subtitle2">Rincian pembayaran</Typography>
          {!hasPaket ? (
            <Typography variant="caption" color="text.secondary">
              Belum ada paket dipilih. Centang minimal satu paket di atas.
            </Typography>
          ) : (
            <Stack spacing={0.5} sx={{ mt: 1 }}>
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
        </Card>

        <Button variant="contained" fullWidth disabled={!hasPaket} onClick={onLanjutkan}>
          {hasPaket ? 'Lanjutkan via WhatsApp' : 'Pilih paket dulu'}
        </Button>
      </Stack>
    </Container>
  );
}
