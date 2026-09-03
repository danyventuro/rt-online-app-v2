import type { TunggakanWarga } from '../types';

import dayjs from 'dayjs';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { useTranslate } from 'src/locales';
import { Label } from 'src/shared/ui/label';

// ----------------------------------------------------------------------

// Kode rumah dari BE ikut bawa prefix bloknya ("Blok-A-02"). Di list yang sudah digrup
// per blok, prefix itu cuma pengulangan header — chip cukup "A-02". Prefix lain
// (mis. "BER-A-113") dibiarkan apa adanya karena bukan pengulangan.
// Di struk kode rumah TIDAK dipendekkan: dokumennya berdiri sendiri (di-screenshot,
// diteruskan, dicetak), tidak ada header blok yang memberi konteks huruf bloknya.
export const shortHouseCode = (code: string) => code.replace(/^blok-/i, '');

type Translate = (key: string, options?: Record<string, unknown>) => string;

/** "Terakhir bayar Jun 2026" — jangkar yang bikin daftar bulan tertunggak bisa dicek warga. */
export function formatLastPayment(warga: TunggakanWarga, t: Translate): string | null {
  if (warga.lastPaymentDate) {
    return t('tunggakan.list.lastPayment', {
      month: dayjs(warga.lastPaymentDate).format('D MMM YYYY'),
    });
  }
  if (warga.lastPaymentMonth) {
    return t('tunggakan.list.lastPayment', {
      month: dayjs(`${warga.lastPaymentMonth}-01`).format('MMM YYYY'),
    });
  }
  if (warga.lastPaymentLabel) {
    return t('tunggakan.list.lastPayment', { month: warga.lastPaymentLabel });
  }
  return null;
}

// ----------------------------------------------------------------------

type Props = {
  warga: TunggakanWarga;
  /** Mode struk: tanpa chip kode rumah — struk memasangnya di kop, di bawah judul dokumen. */
  receipt?: boolean;
  /** Dipasang di nama — struk memakainya sebagai `aria-labelledby` dialog. */
  nameId?: string;
};

// Kode rumah duluan, baru nama ("[Blok-A-04] Bambang Halimah") — di list yang sudah
// digrup per blok, nomor rumah yang dipakai warga buat scan baris, bukan nama.
// Terakhir bayar nempel di sini juga (bukan cuma di tagihan): itu konteks yang bikin
// angka tunggakan masuk akal, jadi harus kebaca tanpa buka detail. Yang lunas tidak
// dapat baris ini sama sekali — tidak ada tunggakan, tidak ada yang perlu dijelaskan.
// Struk memakai susunan dan skala yang sama persis, cuma chip kode rumahnya pindah ke
// kop: kepala dialog tidak boleh terbaca sebagai layout lain dari baris yang barusan
// ditap warga.
export function WargaIdentity({ warga, receipt, nameId }: Props) {
  const { t } = useTranslate('share-report');

  const lastPayment = warga.totalAmount === 0 ? null : formatLastPayment(warga, t);

  return (
    <Stack direction="row" sx={{ gap: 1, alignItems: 'center', minWidth: 0 }}>
      {/* Di struk chip kode rumah dipasang pemanggilnya di ujung kanan baris, dengan kode
          utuh (tidak dipendekkan) — jadi tidak ikut di sini. */}
      {!receipt && warga.houseCode ? (
        <Label
          variant="soft"
          color="primary"
          sx={{ height: 18, px: 0.5, fontSize: 10, flexShrink: 0 }}
        >
          {shortHouseCode(warga.houseCode)}
        </Label>
      ) : null}

      {/* Nama + terakhir bayar satu kolom, jadi caption rata kiri di bawah nama —
          bukan di bawah chip kode rumah. */}
      <Box sx={{ minWidth: 0 }}>
        <Typography
          id={nameId}
          variant="subtitle2"
          sx={receipt ? { overflowWrap: 'anywhere' } : undefined}
        >
          {warga.name}
        </Typography>
        {lastPayment ? (
          <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary' }}>
            {lastPayment}
          </Typography>
        ) : null}
      </Box>
    </Stack>
  );
}
