import type { BuktiPembayaran } from '../types';

import { useId } from 'react';
import { m } from 'framer-motion';
import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useTranslate } from 'src/locales';
import { Label } from 'src/shared/ui/label';
import { fRupiah } from 'src/shared/utils/format-number';

import { ShareReportIcon } from '../components/share-report-icon';
import { SharePhotoHeader } from '../components/share-photo-header';
import { BuktiRouteSkeleton } from '../components/share-report-skeleton';
import { shareReportMotionItemVariants } from '../components/share-report-motion';
import {
  ScallopEdge,
  PerforationBand,
  ReceiptWatermark,
  receiptSurfaceSx,
} from '../components/receipt-paper';
import {
  SHARE_ROW_PY,
  SHARE_CARD_PAD,
  ShareReportShell,
  ShareReportMessage,
} from '../components/share-report-shell';

// ----------------------------------------------------------------------
// Bukti pembayaran iuran satu transaksi, dibuka warga dari hyperlink di Google
// Sheet yang diteruskan lewat WhatsApp. Pembacanya sering BUKAN warga yang
// membayar (bendahara meneruskan buktinya ke grup), jadi dokumen ini harus
// berdiri sendiri: RT mana yang menerima, siapa yang membayar, bulan apa saja
// yang lunas, berapa, dan nomor bukti yang bisa dicocokkan ke catatan RT.
//
// Bahasa visualnya sengaja sama dengan struk tunggakan (components/receipt-paper.tsx):
// warga yang sama menerima kedua dokumen — satu menagih, satu melunasi — dan
// keduanya harus terbaca sebagai keluaran aplikasi yang sama.

const AMOUNT_SX = {
  flexShrink: 0,
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums',
} as const;

// Struk dibatasi selebar kertas termal, bukan selebar Container: di desktop,
// bukti pembayaran yang melar 1200px berhenti terbaca sebagai struk.
const RECEIPT_MAX_W = 460;

type Props = {
  /** Kode ref dari URL — dipakai sebagai nomor bukti di layar "tidak ditemukan". */
  kodeRef: string;
  data: BuktiPembayaran | null;
  loading: boolean;
  error: string | null;
  notFound: boolean;
  onRetry: () => void;
  /** Slug dari URL; jadi tujuan tombol kembali saat payload BE belum/tidak ada. */
  slug?: string;
};

export function BuktiView({ kodeRef, data, loading, error, notFound, onRetry, slug }: Props) {
  const { t } = useTranslate('share-report');
  const titleId = useId();

  const rtSlug = data?.rt?.slug ?? slug ?? null;
  const berandaHref = rtSlug ? paths.share.bySlug.beranda(rtSlug) : paths.share.root;

  const backButton = (
    <IconButton
      component={RouterLink}
      href={berandaHref}
      size="small"
      color="inherit"
      aria-label={t('bukti.back')}
      sx={{
        width: 36,
        height: 36,
        borderRadius: 99,
        bgcolor: 'rgba(8,25,42,0.12)',
        border: '1px solid',
        borderColor: 'rgba(255,255,255,0.48)',
        '&:hover': { bgcolor: 'rgba(255,255,255,0.16)', borderColor: 'rgba(255,255,255,0.72)' },
        '@media print': { display: 'none' },
      }}
    >
      <ShareReportIcon name="alt-arrow-left" />
    </IconButton>
  );

  const hero = (
    <SharePhotoHeader
      loading={loading}
      title={t('bukti.title')}
      subtitle={
        data?.rt?.namaRt ? (
          <Typography variant="body2" sx={{ mt: 0.5, opacity: 0.9 }}>
            {data.rt.namaRt}
          </Typography>
        ) : undefined
      }
      leadingAction={backButton}
    />
  );

  return (
    <ShareReportShell
      title={t('bukti.title')}
      rtName={data?.rt?.namaRt}
      hero={hero}
      contentReady={!loading}
    >
      {loading ? (
        <BuktiRouteSkeleton />
      ) : !data ? (
        // Dua jalan buntu yang berbeda buat warga: kode ref asing tidak akan
        // pernah berhasil kalau diulang (jadi tanpa tombol coba lagi), sedangkan
        // gangguan jaringan justru cuma butuh diulang.
        <Box sx={{ mt: { xs: -8, sm: -9, md: -11 }, position: 'relative', zIndex: 1 }}>
          <ShareReportMessage
            icon={notFound ? 'info-circle' : 'danger'}
            color={notFound ? 'info' : 'error'}
            title={notFound ? t('bukti.notFound') : t('shell.loadFailed')}
            detail={notFound ? t('bukti.notFoundDetail', { kodeRef }) : error}
            onRetry={notFound ? undefined : onRetry}
          />
        </Box>
      ) : (
        <Box
          component={m.div}
          data-share-report-motion="item"
          variants={shareReportMotionItemVariants}
          sx={(theme) => ({
            mx: 'auto',
            maxWidth: RECEIPT_MAX_W,
            mt: { xs: -8, sm: -9, md: -11 },
            zIndex: 1,
            position: 'relative',
            // Kertasnya sendiri transparan supaya lubang hasil mask (takik &
            // gigi sobek) tembus ke latar halaman. box-shadow tidak bisa dipakai
            // — halonya tetap persegi di luar siluet; drop-shadow membaca alpha
            // hasil render, jadi bayangannya ikut bergigi.
            filter: `drop-shadow(0 12px 24px ${varAlpha(theme.vars.palette.common.blackChannel, 0.24)})`,
            '@media print': { filter: 'none', maxWidth: 'none' },
          })}
        >
          {/* Kepala: kop penerbit, judul dokumen, status, lalu siapa yang membayar. */}
          <Box sx={{ ...receiptSurfaceSx, borderRadius: '16px 16px 0 0' }}>
            <ReceiptWatermark />

            <Stack sx={{ px: SHARE_CARD_PAD, pt: 2, gap: 0.25, alignItems: 'center' }}>
              {data.rt?.namaRt ? (
                <Typography variant="subtitle2" sx={{ textAlign: 'center' }}>
                  {data.rt.namaRt}
                </Typography>
              ) : null}
              <KopDetail value={data.rt?.profilRt} />
              <KopDetail value={data.rt?.profilRw} />
            </Stack>

            <Box
              sx={{ mx: SHARE_CARD_PAD, mt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}
            />

            <Stack sx={{ px: SHARE_CARD_PAD, pt: 2, pb: 1.5, gap: 1.5, alignItems: 'center' }}>
              <Typography
                id={titleId}
                variant="h5"
                sx={{
                  fontSize: '1rem',
                  textAlign: 'center',
                  letterSpacing: 1.2,
                  textTransform: 'uppercase',
                }}
              >
                {t('bukti.docTitle')}
              </Typography>

              {/* Status distempel besar: satu-satunya hal yang dicari warga saat
                  bukti ini diteruskan ke grup adalah "sudah lunas atau belum". */}
              {data.status ? (
                <Label
                  variant="soft"
                  color={/lunas/i.test(data.status) ? 'success' : 'warning'}
                  startIcon={<ShareReportIcon name="check-circle" />}
                >
                  {data.status}
                </Label>
              ) : null}

              {data.wargaLabel ? (
                <Typography
                  variant="subtitle1"
                  sx={{ textAlign: 'center', overflowWrap: 'anywhere' }}
                >
                  {data.wargaLabel}
                </Typography>
              ) : null}
            </Stack>
          </Box>

          <PerforationBand />

          {/* Keterangan transaksi. `bulan` dan `tanggal_tampil` sudah berupa label
              siap tampil dari BE — TIDAK diformat ulang di sini: memparse ulang
              tanggal lokal Indonesia cuma menambah cara baru untuk salah. */}
          <Stack sx={{ ...receiptSurfaceSx, px: SHARE_CARD_PAD, pt: 1, pb: 1 }}>
            <ReceiptWatermark />

            <Stack>
              <MetaRow label={t('bukti.tanggal')} value={data.tanggalTampil} />
              <MetaRow label={t('bukti.waktu')} value={data.waktu} />
              <MetaRow label={t('bukti.kegiatan')} value={data.kegiatan} />
              <MetaRow label={t('bukti.perihal')} value={data.perihal} />
            </Stack>
          </Stack>

          {/* Rincian alokasi per bulan. Boleh kosong (pembayaran yang tidak
              dipecah per bulan) — blok ini hilang seluruhnya, totalnya tetap sah. */}
          {data.alokasi.length > 0 ? (
            <Stack sx={{ ...receiptSurfaceSx, px: SHARE_CARD_PAD, pt: 1.5, pb: 1 }}>
              <ReceiptWatermark />

              <Typography variant="overline" sx={{ color: 'text.disabled' }}>
                {t('bukti.rincian')}
              </Typography>
              <Stack>
                {data.alokasi.map((item, index) => (
                  <Stack
                    key={`${item.bulan}-${index}`}
                    direction="row"
                    sx={{
                      py: SHARE_ROW_PY,
                      gap: 1,
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      breakInside: 'avoid',
                      borderBottom: '1px dashed',
                      borderColor: 'divider',
                    }}
                  >
                    <Typography variant="body2" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                      {item.bulan}
                    </Typography>
                    <Typography variant="subtitle2" sx={AMOUNT_SX}>
                      {fRupiah(item.bayar)}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </Stack>
          ) : null}

          {/* Total. Kode unik (sufiks) dipajang terpisah kalau ada: warga
              mentransfer angka yang tidak bulat dan harus bisa melihat bahwa
              selisihnya memang penanda transfer, bukan tagihan tambahan. */}
          <Stack
            sx={{ ...receiptSurfaceSx, px: SHARE_CARD_PAD, pt: 2, pb: 2, breakInside: 'avoid' }}
          >
            <ReceiptWatermark />

            {data.sufiks !== null ? (
              <Stack sx={{ mb: 1 }}>
                <MetaRow label={t('bukti.nominal')} value={fRupiah(data.base)} />
                <MetaRow label={t('bukti.kodeUnik')} value={fRupiah(data.sufiks)} />
              </Stack>
            ) : null}

            <Stack
              direction="row"
              sx={{ gap: 1, justifyContent: 'space-between', alignItems: 'center' }}
            >
              <Typography variant="subtitle1" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                {t('bukti.total')}
              </Typography>
              <Typography variant="h5" sx={{ color: 'primary.main', ...AMOUNT_SX }}>
                {fRupiah(data.total)}
              </Typography>
            </Stack>
          </Stack>

          {/* Kaki: nomor bukti. Ini satu-satunya pegangan warga saat menanyakan
              pembayaran ini ke pengurus, jadi dipajang utuh dan bisa diseleksi —
              bukan dipendekkan dengan ellipsis. */}
          <Stack
            sx={{
              ...receiptSurfaceSx,
              px: SHARE_CARD_PAD,
              pb: 3,
              gap: 0.5,
              breakInside: 'avoid',
              alignItems: 'center',
            }}
          >
            <ReceiptWatermark />

            <Divider flexItem sx={{ borderStyle: 'dashed', mb: 1 }} />
            <Typography variant="caption" sx={{ color: 'text.disabled' }}>
              {t('bukti.nomorBukti')}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                textAlign: 'center',
                fontWeight: 600,
                overflowWrap: 'anywhere',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {data.kodeRef}
            </Typography>
            <Typography variant="caption" sx={{ textAlign: 'center', color: 'text.disabled' }}>
              {t('bukti.footnote')}
            </Typography>
          </Stack>

          <ScallopEdge />
        </Box>
      )}
    </ShareReportShell>
  );
}

// ----------------------------------------------------------------------

function MetaRow({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;

  return (
    <Stack
      direction="row"
      sx={{ py: SHARE_ROW_PY / 2, gap: 2, justifyContent: 'space-between', alignItems: 'baseline' }}
    >
      <Typography variant="body2" sx={{ flexShrink: 0, color: 'text.secondary' }}>
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{ minWidth: 0, textAlign: 'right', overflowWrap: 'anywhere' }}
      >
        {value}
      </Typography>
    </Stack>
  );
}

// `profil_rt` / `profil_rw` bisa berupa URL gambar (kop/stempel yang diunggah
// pengurus) atau teks bebas — kontrak BE tidak mengunci salah satunya, dan
// keduanya boleh null. Menampilkan URL mentah sebagai teks bikin kop struk
// penuh alamat http, jadi yang terlihat seperti URL dirender sebagai gambar.
function KopDetail({ value }: { value?: string | null }) {
  if (!value) return null;

  if (/^https?:\/\//i.test(value)) {
    return (
      <Box
        component="img"
        alt=""
        src={value}
        sx={{ height: 40, width: 'auto', maxWidth: 1, objectFit: 'contain' }}
      />
    );
  }

  return (
    <Typography variant="caption" sx={{ textAlign: 'center', color: 'text.secondary' }}>
      {value}
    </Typography>
  );
}
