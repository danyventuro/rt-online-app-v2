import type { TransitionProps } from '@mui/material/transitions';
import type { ShareRt, TunggakanWarga } from '../types';

import dayjs from 'dayjs';
import { varAlpha } from 'minimal-shared/utils';
import { useId, useRef, useMemo, useState, useEffect, forwardRef } from 'react';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Slide from '@mui/material/Slide';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import { useTheme } from '@mui/material/styles';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import GlobalStyles from '@mui/material/GlobalStyles';
import DialogContent from '@mui/material/DialogContent';
import useMediaQuery from '@mui/material/useMediaQuery';

import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/shared/config';
import { Label } from 'src/shared/ui/label';
import { fRupiah } from 'src/shared/utils/format-number';

import { parseMonth } from '../api';
import { waPakRtUrl } from '../data/beranda';
import { WargaIdentity } from './warga-identity';
import { ShareReportIcon } from './share-report-icon';
import { SHARE_ROW_PY, SHARE_CARD_PAD } from './share-report-shell';

// ----------------------------------------------------------------------
// Struk detail tunggakan per warga, dibaca sebagai tagihan: kop penerbit, siapa
// yang ditagih, posisi data, rincian per bulan, total, dan kaki dokumen.
// Warga tidak bisa memverifikasi angka lewat sistem — jadi yang bikin dokumen ini
// dipercaya adalah informasi yang bisa dicocokkan sendiri: RT mana yang menagih,
// kode rumah lengkap, dan sampai bulan mana ia tercatat sudah bayar.

const AMOUNT_SX = {
  flexShrink: 0,
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums',
} as const;

// ----------------------------------------------------------------------
// Dekorasi "struk cetak" (referensi: bukti transaksi e-wallet). Takik samping harus
// benar-benar melubangi kertas — warna backdrop tidak bisa ditebak — jadi dipakai CSS
// mask, bukan lingkaran berwarna. Konsekuensinya background pindah dari Paper ke tiap
// blok anak: mask cuma butuh koordinat relatif terhadap bloknya sendiri (50% / 100%),
// tidak perlu mengukur tinggi header.
// Semua dekorasi ini hilang saat cetak (displayPrint) — gigi dan perforasi itu bahasa
// struk termal, bukan bahasa lembar tagihan A4.

// Gigi scallop tepi bawah. Pusat lingkaran sengaja diturunkan di bawah tepi kertas
// supaya yang tergigit cuma busur dangkalnya: kalau pusatnya pas di tepi, dua gigitan
// bersinggungan di cusp dan ujungnya jadi lancip. Jarak antar gigi juga dibikin lebih
// lebar dari tali busurnya, jadi ada dataran rata di antara gigi, bukan ujung runcing.
const TOOTH_R = 10; // radius lingkaran pemotong
const TOOTH_DROP = 4; // seberapa jauh pusatnya turun di bawah tepi bawah
const TOOTH_TILE = 28; // jarak antar gigi
const TOOTH_EDGE = 14; // sisa kertas rata di sudut kiri & kanan sebelum gigi pertama
const TOOTH_DEPTH = TOOTH_R - TOOTH_DROP; // dalam gigitan ke dalam kertas

const NOTCH = 9; // radius takik perforasi kiri/kanan

// ----------------------------------------------------------------------
// Detail masuk meluncur dari tepi bawah layar, bukan mengembang di tempat: halaman ini
// hampir selalu dibuka warga dari link WhatsApp di HP, dan arah gerak dari bawah bikin
// struknya terbaca "ditarik keluar", bukan pop-up desktop.

// Slide menghitung jarak lontarnya dari bounding rect elemennya sendiri, jadi struk
// selalu mulai persis di bawah viewport berapa pun tingginya — tidak ada angka jarak
// yang perlu ditebak. Wajib forwardRef + module scope: kalau referensi komponennya
// berubah tiap render, Dialog menganggapnya tipe baru dan me-remount Paper, bikin
// animasi masuk retrigger di tengah jalan (lihat catatan di shared/ui/animate/motion-dialog.tsx).
// ponytail: tanpa swipe-to-dismiss — tutupnya lewat X, tap celah atas, Esc, dan tombol
// back HP (lihat useDialogBackButton). Kalau ternyata warga mencari gesture, ganti Slide
// dengan Paper motion drag="y".
const SlideUpTransition = forwardRef<
  HTMLDivElement,
  TransitionProps & { children: React.ReactElement<unknown, any> }
>(function SlideUpTransition(props, ref) {
  return <Slide direction="up" ref={ref} {...props} />;
});

// Watermark logo, dimiringkan ala struk e-wallet. `background-image` tidak dipakai:
// properti background tidak bisa diputar, dan tile-nya selalu sebesar gambarnya
// sendiri — tidak ada cara memberi jarak antar logo. SVG <pattern> memberi dua-duanya
// (patternTransform untuk miring, tile lebih besar dari logo untuk jarak) dan boleh
// mereferensi PNG eksternal selama SVG-nya inline di DOM, bukan data-URI background.
const WATERMARK_TILT = -20; // deg
const WATERMARK_LOGO_W = 116; // px
const WATERMARK_LOGO_H = Math.round((WATERMARK_LOGO_W * 66) / 247); // rasio asli PNG
const WATERMARK_TILE_W = 250; // jarak antar logo — sisa tile jadi ruang kosong
const WATERMARK_TILE_H = 165;

function ReceiptWatermark() {
  // Dipakai di beberapa blok struk sekaligus, jadi id pattern-nya tidak boleh kembar:
  // titik dua bawaan useId() dibuang karena tidak valid di dalam url(#...).
  const patternId = `receipt-watermark-${useId().replace(/:/g, '')}`;

  return (
    <Box
      component="svg"
      aria-hidden
      sx={(theme) => ({
        top: 0,
        left: 0,
        zIndex: 0,
        width: '100%',
        height: '100%',
        opacity: 0.05,
        position: 'absolute',
        pointerEvents: 'none',
        // Logonya navy — di paper gelap harus dibalik dulu, kalau tidak hilang total.
        ...theme.applyStyles('dark', { opacity: 0.12, filter: 'grayscale(1) invert(1)' }),
      })}
    >
      <defs>
        <pattern
          id={patternId}
          width={WATERMARK_TILE_W}
          height={WATERMARK_TILE_H}
          patternUnits="userSpaceOnUse"
          patternTransform={`rotate(${WATERMARK_TILT})`}
        >
          <image
            href={`${CONFIG.assetsDir}/logo/rtonline-logo.png`}
            x={(WATERMARK_TILE_W - WATERMARK_LOGO_W) / 2}
            y={(WATERMARK_TILE_H - WATERMARK_LOGO_H) / 2}
            width={WATERMARK_LOGO_W}
            height={WATERMARK_LOGO_H}
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </Box>
  );
}

const receiptSurfaceSx = {
  bgcolor: 'background.paper',
  position: 'relative',
  overflow: 'hidden',
  // Menahan isi struk tetap di atas lapisan watermark.
  '& > *:not(svg)': { position: 'relative' },
} as const;

// Tiap tile opaque penuh kecuali busur transparan di tengah-bawahnya, diulang
// horizontal — hasilnya deretan gigi bulat dangkal. `round` (bukan `repeat-x`)
// merenggangkan tile tipis-tipis supaya jumlahnya bulat: gigi pertama dan terakhir
// selalu utuh, tidak pernah kepotong separuh di ujung, berapa pun lebar dialognya.
const scallopEdgeSx = {
  mask: `radial-gradient(circle ${TOOTH_R}px at 50% calc(100% + ${TOOTH_DROP}px), transparent 98%, #000) 0 100% / ${TOOTH_TILE}px 100% round no-repeat`,
} as const;

// Dua lingkaran di titik tengah tepi kiri & kanan. `intersect` wajib: default
// composite `add` justru menyatukan area terlihat, bikin takiknya tidak memotong.
// WebKit lama menamai nilai yang sama `source-in`, jadi ditulis dua-duanya.
const notchSx = {
  mask: `radial-gradient(circle ${NOTCH}px at left 50%, transparent 98%, #000), radial-gradient(circle ${NOTCH}px at right 50%, transparent 98%, #000)`,
  maskComposite: 'intersect',
  WebkitMaskComposite: 'source-in',
} as const;

// Pita perforasi: garis dashed + takik setengah lingkaran di kedua tepi.
// Tinggi harus > 2×NOTCH supaya takik tidak menyentuh tepi atas/bawah pita.
function PerforationBand() {
  return (
    <Box
      sx={{
        height: 20,
        flexShrink: 0,
        displayPrint: 'none',
        position: 'relative',
        bgcolor: 'background.paper',
        ...notchSx,
      }}
    >
      <Box
        sx={{
          top: '50%',
          position: 'absolute',
          left: NOTCH + 6,
          right: NOTCH + 6,
          borderTop: '1px dashed',
          borderColor: 'divider',
        }}
      />
    </Box>
  );
}

// ----------------------------------------------------------------------
// Cetak. Dialog MUI hidup di portal `body` dengan container `position: fixed`:
// tanpa aturan di bawah, Ctrl+P menghasilkan halaman laporan penuh DITAMBAH struk
// yang terpotong setinggi satu layar. GlobalStyles ini cuma ter-mount selama struk
// terbuka, jadi cetak halaman laporan (struk tertutup) tidak ikut berubah.
//
// Cetakan sengaja monokrom di atas kertas putih: halaman share ikut tema, dan warga
// bertema gelap kalau tidak dipaksa akan mencetak lembar hitam. Warna yang memang
// perlu dibedakan (status) dikembalikan lewat border, bukan latar.
//
// `@page` tidak disentuh — shell sudah memasang `@page { margin: 0 }` supaya Chrome
// tidak menempelkan header/footer sendiri, dan urutan injeksi dua GlobalStyles tidak
// dijamin. Margin kertas dipasang sebagai padding pada paper.
const PRINT_INK = '#1c252e';

const receiptPrintStyles = {
  '@media print': {
    body: { overflow: 'visible !important' },
    '[data-share-report-root]': { display: 'none !important' },
    '.MuiDialog-root': { position: 'static !important' },
    '.MuiDialog-root .MuiBackdrop-root': { display: 'none !important' },
    '.MuiDialog-container': { display: 'block !important', height: 'auto !important' },
    '.MuiDialog-paper': {
      margin: '0 !important',
      padding: '10mm !important',
      width: '100% !important',
      maxWidth: 'none !important',
      maxHeight: 'none !important',
      overflow: 'visible !important',
      boxShadow: 'none !important',
      filter: 'none !important',
      background: '#fff !important',
      printColorAdjust: 'exact',
    },
    '.MuiDialog-paper *': {
      color: `${PRINT_INK} !important`,
      background: 'transparent !important',
      borderColor: '#919eab !important',
    },
    '.MuiDialogContent-root': { overflow: 'visible !important' },
  },
} as const;

// ----------------------------------------------------------------------

type Translate = (key: string, options?: Record<string, unknown>) => string;

// ----------------------------------------------------------------------
// Rincian iuran ditulis sebagai rentang bulan, bukan satu baris per bulan: tunggakan
// 14 bulan bernominal sama menghasilkan 14 baris identik yang tidak menambah informasi
// apa pun, cuma bikin strukyya harus di-scroll. Rentangnya justru lebih gampang dicek
// warga — tinggal dicocokkan dengan "terakhir bayar" di kepala dokumen.

type DuesRow = { label: string; note?: string; amount: number };

/** "Jul 2026" · "Feb – Jul 2026" (tahun sama, ditulis sekali) · "Jun 2025 – Jan 2026". */
function formatMonthRange(start: dayjs.Dayjs, end: dayjs.Dayjs): string {
  if (start.isSame(end, 'month')) return start.format('MMM YYYY');
  const from = start.isSame(end, 'year') ? start.format('MMM') : start.format('MMM YYYY');
  return `${from} – ${end.format('MMM YYYY')}`;
}

// Bulan berurutan dengan nominal sama dilebur jadi satu baris; tarif per bulannya turun
// jadi sub-baris. Nominal di kanan tetap subtotal rentang, bukan tarif — lembar tagihan
// yang barisnya tidak menjumlah ke totalnya sendiri bikin warga yang menghitung ulang
// dapat angka lain.
// Run diputus dua sebab: tarifnya berubah (iuran naik hasil rapat warga), atau bulannya
// bolong. Bolong tidak boleh dijembatani — rentang yang menyeberangi bulan yang tidak
// ditagihkan menagih warga untuk bulan yang tidak ada di daftarnya.
function groupMonthRuns(months: { month: string; amount: number }[], t: Translate): DuesRow[] {
  const sorted = [...months].sort((a, b) => a.month.localeCompare(b.month));
  const rows: DuesRow[] = [];
  let i = 0;

  while (i < sorted.length) {
    const start = dayjs(`${sorted[i].month}-01`);
    const { amount } = sorted[i];
    let count = 1;

    while (
      i + count < sorted.length &&
      sorted[i + count].amount === amount &&
      dayjs(`${sorted[i + count].month}-01`).isSame(start.add(count, 'month'), 'month')
    ) {
      count += 1;
    }

    rows.push({
      label: t('tunggakan.detail.monthlyItem', {
        month: formatMonthRange(start, start.add(count - 1, 'month')),
      }),
      note:
        count > 1
          ? t('tunggakan.detail.monthlyRate', { months: count, amount: fRupiah(amount) })
          : undefined,
      amount: amount * count,
    });

    i += count;
  }

  return rows;
}

// Baris iuran bulanan, tiga sumber berurutan dari yang paling bisa dipertanggungjawabkan.
// Yang dijaga di tiap jalur sama: jangan menampilkan tarif yang tidak pernah ditagihkan.
function buildDuesRows(warga: TunggakanWarga, period: string, t: Translate): DuesRow[] {
  if (warga.monthlyAmount <= 0) return [];

  // 1. Rincian per bulan dari BE. `monthlyDetails` dipakai bersama untuk agregat tahunan,
  //    jadi yang membedakan cuma labelnya: "Jun 2025" terparse jadi bulan, "2025" tidak.
  //    Dipakai hanya kalau SEMUA barisnya bulan dan jumlahnya sama dengan totalnya sendiri.
  const monthly = warga.monthlyDetails
    .map((detail) => {
      const month = parseMonth(detail.label);
      return month ? { month, amount: detail.amount } : null;
    })
    .filter((row): row is { month: string; amount: number } => row !== null);

  if (
    monthly.length > 0 &&
    monthly.length === warga.monthlyDetails.length &&
    monthly.reduce((sum, row) => sum + row.amount, 0) === warga.monthlyAmount
  ) {
    return groupMonthRuns(monthly, t);
  }

  // 2. Turunan dari jangkar `lastPaymentMonth`: bulan setelah pembayaran terakhir sampai
  //    periode laporan, `monthlyAmount` dibagi rata. Cuma sah kalau pembagiannya eksak —
  //    sisa pembulatan berarti tarifnya bukan seragam, dan "Rp8.571/bulan" bukan angka
  //    yang pernah ditagihkan. Tarif berubah di tengah rentang tidak bisa dideteksi dari
  //    sini; itu butuh jalur 1.
  if (warga.lastPaymentMonth) {
    const start = dayjs(`${warga.lastPaymentMonth}-01`).add(1, 'month');
    const count = dayjs(`${period}-01`).diff(start, 'month') + 1;

    if (count > 0 && warga.monthlyAmount % count === 0) {
      const rate = warga.monthlyAmount / count;
      return groupMonthRuns(
        Array.from({ length: count }, (_, index) => ({
          month: start.add(index, 'month').format('YYYY-MM'),
          amount: rate,
        })),
        t
      );
    }
  }

  // 3. Agregat per tahun dari BE — dipakai cuma kalau jumlahnya benar-benar sama dengan
  //    `monthlyAmount`. Selisih apa pun jatuh ke satu baris tanpa rincian: kurang rinci
  //    lebih baik daripada mengarang.
  const detailsSum = warga.monthlyDetails.reduce((sum, detail) => sum + detail.amount, 0);
  const yearly =
    warga.monthlyDetails.length && detailsSum === warga.monthlyAmount
      ? warga.monthlyDetails
      : [{ year: null, label: period.slice(0, 4), amount: warga.monthlyAmount }];

  return yearly.map((detail) => ({
    label: t('tunggakan.detail.monthlyItem', {
      month: detail.label ?? String(detail.year ?? ''),
    }),
    amount: detail.amount,
  }));
}

// MUI Dialog tidak menyentuh history, jadi tombol back HP membuang warga keluar dari
// laporan padahal yang mau ditutup cuma struknya. Satu entri history didorong saat
// struk terbuka: back memicu popstate (tutup, entri sudah hilang), sedangkan tutup
// lewat X/Esc/backdrop memanggil history.back() supaya entri itu tidak tertinggal.
function useDialogBackButton(open: boolean, onClose: () => void) {
  const pushed = useRef(false);
  // onClose datang sebagai arrow inline dari pemanggil; kalau ikut jadi dependency,
  // efeknya jalan ulang tiap render dan mendorong entri history baru terus-menerus.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;

    window.history.pushState({ shareReportDialog: true }, '');
    pushed.current = true;

    const handlePop = () => {
      pushed.current = false;
      closeRef.current();
    };

    window.addEventListener('popstate', handlePop);
    return () => {
      window.removeEventListener('popstate', handlePop);
      if (pushed.current) {
        pushed.current = false;
        window.history.back();
      }
    };
  }, [open]);
}

// ----------------------------------------------------------------------

type Props = {
  warga: TunggakanWarga | null;
  rt: ShareRt | null;
  /** Periode laporan (YYYY-MM) — dipakai sebagai batas "posisi per". */
  period: string;
  onClose: () => void;
};

export function TunggakanInvoiceDialog({ warga, rt, period, onClose }: Props) {
  const { t } = useTranslate('share-report');
  const theme = useTheme();
  const shouldReduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  // Di HP kertasnya dibesarkan mendekati seluruh layar. Sengaja BUKAN `fullScreen`:
  // begitu kertas menempel ke empat tepi layar, siluet dokumennya hilang — yang
  // tersisa cuma halaman putih. Sisa 12px di tiap sisi cukup untuk menjaga bentuk
  // lembarannya (sudut atas membulat, gigi sobek di bawah) tetap terbaca sebagai
  // kertas, sekaligus jadi target tap untuk menutup.
  const compact = useMediaQuery(theme.breakpoints.down('sm'));
  const titleId = useId();
  const [lastWarga, setLastWarga] = useState<TunggakanWarga | null>(warga);

  useDialogBackButton(!!warga, onClose);

  useEffect(() => {
    if (warga) {
      setLastWarga(warga);
    }
  }, [warga]);

  const dialogWarga = warga ?? lastWarga;

  // Bulanan dan insidentil dijadikan satu list — baris bulanan dikasih prefix "Iuran"
  // supaya tetap kebaca sebagai iuran bulan, bukan cuma tanggal, saat berdampingan
  // dengan baris insidentil ("Kas Kematian").
  const detailRows = useMemo(() => {
    if (!dialogWarga) return [];

    return [
      ...buildDuesRows(dialogWarga, period, t),
      ...dialogWarga.incidentalDetails.map((detail) => ({
        label: detail.label ?? String(detail.year ?? ''),
        amount: detail.amount,
      })),
    ];
  }, [dialogWarga, period, t]);

  const paid = !dialogWarga || dialogWarga.totalAmount === 0;

  return (
    <Dialog
      open={!!warga}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby={titleId}
      // Bukan `paper` (default): mode itu memaku tinggi kertas ke layar dan menyuruh
      // rincian scroll sendiri di dalamnya — scrollbar di tengah dokumen bikin struk
      // berhenti terbaca sebagai selembar kertas. `body` memindahkan scroll ke
      // container dialog: kertas tumbuh setinggi isinya dan yang bergulir seluruh
      // lembar, dari kop sampai gigi sobek.
      scroll="body"
      slots={{ transition: SlideUpTransition }}
      // Jarak tempuhnya setinggi layar, jadi `shortest` (150ms) bikin sheet terasa
      // menyentak; durasi baku masuk/keluar layar pas untuk jarak segini.
      transitionDuration={
        shouldReduceMotion
          ? 0
          : {
              enter: theme.transitions.duration.enteringScreen,
              exit: theme.transitions.duration.leavingScreen,
            }
      }
      slotProps={{
        transition: { onExited: () => setLastWarga(null) },
        // Kertasnya sendiri transparan — background dipegang tiap blok di bawah supaya
        // lubang hasil mask tembus ke backdrop. box-shadow harus mati (halo-nya tetap
        // persegi di luar siluet); drop-shadow membaca alpha hasil render, jadi
        // bayangannya ikut bergigi.
        paper: {
          sx: {
            boxShadow: 'none',
            borderRadius: 0,
            bgcolor: 'transparent',
            // Paper bawaan MUI selalu `overflow-y: auto`. Tanpa maxHeight dia memang
            // tidak akan scroll, tapi `visible` mematikan scrollport latennya sekalian
            // — satu-satunya yang boleh scroll di sini container dialog.
            overflow: 'visible',
            filter: `drop-shadow(0 12px 24px ${varAlpha(theme.vars.palette.common.blackChannel, 0.24)})`,
            // Margin bawaan Dialog (32px) menyisakan lebar 296px di layar 360px —
            // rincian tagihan jadi terlalu sempit. Dipangkas ke 12px: kertas hampir
            // selebar layar tapi tetap mengambang, dan gutter tipisnya masih jadi
            // target tap untuk menutup.
            ...(compact && {
              m: 1.5,
              width: 'calc(100% - 24px)',
            }),
          },
        },
      }}
    >
      {warga ? <GlobalStyles styles={receiptPrintStyles} /> : null}

      {dialogWarga ? (
        <>
          {/* Kepala tagihan: kop penerbit, judul dokumen, lalu siapa yang ditagih.
              Struk yang di-screenshot dan diteruskan ke grup WhatsApp harus
              tetap menyebut RT mana yang menagih — itu satu-satunya hal yang bikin
              angkanya bisa dipercaya di luar halaman ini. */}
          <Box
            sx={{
              ...receiptSurfaceSx,
              flexShrink: 0,
              borderRadius: '16px 16px 0 0',
            }}
          >
            <ReceiptWatermark />

            <Stack
              direction="row"
              sx={{ pt: 1.5, pl: SHARE_CARD_PAD, pr: 2, gap: 1, alignItems: 'flex-start' }}
            >
              <Stack direction="row" sx={{ flexGrow: 1, gap: 1.25, minWidth: 0 }}>
                {rt?.logoUrl ? (
                  <Box
                    component="img"
                    alt=""
                    src={rt.logoUrl}
                    sx={{ height: 36, width: 'auto', flexShrink: 0, borderRadius: 0.5 }}
                  />
                ) : null}
                {/* Tanpa fallback: kop kosong lebih jujur daripada menyebut RT lain sebagai
                    penerbit tagihan. */}
                <Box sx={{ minWidth: 0 }}>
                  {rt?.housingName ? (
                    <Typography variant="subtitle2" sx={{ overflowWrap: 'anywhere' }}>
                      {rt.housingName}
                    </Typography>
                  ) : null}
                  {rt?.address ? (
                    <Typography
                      variant="caption"
                      sx={{ display: 'block', color: 'text.secondary' }}
                    >
                      {rt.address}
                    </Typography>
                  ) : null}
                </Box>
              </Stack>

              <IconButton
                onClick={onClose}
                aria-label={t('tunggakan.detail.close')}
                sx={{ flexShrink: 0, mr: -1, color: 'text.secondary', displayPrint: 'none' }}
              >
                <ShareReportIcon name="close-circle" />
              </IconButton>
            </Stack>

            <Box
              sx={{ mx: SHARE_CARD_PAD, mt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}
            />

            {/* Judul dokumen rata tengah mengikuti sumbu kertas, lalu identitas warga
                dalam susunan yang sama persis dengan barisnya di list — kepala struk
                tidak boleh terbaca sebagai layout lain dari baris yang barusan ditap.
                Tanpa chip status: statusnya sudah dinyatakan isi struknya sendiri —
                yang lunas dapat blok centang, yang belum dapat rincian + total. */}
            <Stack sx={{ px: SHARE_CARD_PAD, pt: 2, pb: 1.5, gap: 1.5 }}>
              {/* Judul dokumen yang paling besar, bukan nama warga: yang dibaca duluan
                  harus "ini tagihan apa", nama cuma menjawab tagihan siapa. */}
              <Typography
                variant="h5"
                sx={{
                  fontSize: '1rem',
                  textAlign: 'center',
                  letterSpacing: 1.2,
                  textTransform: 'uppercase',
                }}
              >
                {t('tunggakan.detail.docTitle')}
              </Typography>

              <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <WargaIdentity warga={dialogWarga} receipt nameId={titleId} />
                </Box>
                {/* Kode rumah di kanan baris nama, bukan di bawah judul: dia identitas
                    objek yang ditagih, jadi tempatnya di baris "siapa yang ditagih".
                    Tidak dipendekkan seperti di list — struk berdiri sendiri, tidak ada
                    header blok yang memberi konteks huruf bloknya. */}
                {dialogWarga.houseCode ? (
                  <Label variant="soft" color="primary" sx={{ flexShrink: 0 }}>
                    {dialogWarga.houseCode}
                  </Label>
                ) : null}
              </Stack>
            </Stack>
          </Box>

          <PerforationBand />

          {/* Watermark menempel di blok isi, bukan di DialogContent: tiap blok memegang
              background-nya sendiri (kertas transparan supaya lubang mask tembus ke
              backdrop), dan blok isi tingginya persis setinggi konten — jadi watermark
              ikut sampai baris terakhir tanpa menambah ruang kosong di bawah.
              `overflow: visible` mematikan scroll bawaan DialogContent: yang scroll
              cuma container dialog. */}
          <DialogContent sx={{ p: 0, overflow: 'visible', bgcolor: 'background.paper' }}>
            {paid ? (
              <Stack
                sx={{
                  ...receiptSurfaceSx,
                  px: SHARE_CARD_PAD,
                  py: 4,
                  gap: 1,
                  alignItems: 'center',
                  textAlign: 'center',
                }}
              >
                <ReceiptWatermark />

                <ShareReportIcon name="check-circle" width={48} sx={{ color: 'success.main' }} />
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {t('tunggakan.detail.paidNote')}
                </Typography>
              </Stack>
            ) : (
              <Stack sx={{ ...receiptSurfaceSx, px: SHARE_CARD_PAD, pt: 0.5, pb: 1 }}>
                <ReceiptWatermark />

                <DetailSection rows={detailRows} />
              </Stack>
            )}
          </DialogContent>

          {/* Total blok sendiri, di luar DetailSection: kalau ikut di dalamnya, dia
              kebagian border dashed antar baris dan terbaca sebagai item terakhir, bukan
              jumlah. Tetap tanpa pemisah dari daftar di atasnya — bgcolor sama dan tidak
              ada garis, jadi masih satu kertas. `breakInside: avoid` menjaga blok total
              tidak terbelah dua halaman saat dicetak.
              Sticky ke tepi bawah viewport: tunggakan 20 bulan bikin totalnya jauh di
              bawah lipatan, padahal itu satu-satunya angka yang dicari warga. Yang jadi
              scrollport-nya `.MuiDialog-container` (konsekuensi scroll="body"), dan Paper
              sudah `overflow: visible`, jadi sticky-nya nempel ke layar tanpa wrapper
              tambahan. Kaki dokumen dipisah ke blok sendiri supaya yang terpaku cuma
              barisnya, bukan seluruh footer. Saat cetak dikembalikan static — kertas tidak
              punya tepi bawah viewport untuk dipaku. */}
          {paid ? null : (
            <Stack
              sx={{
                ...receiptSurfaceSx,
                px: SHARE_CARD_PAD,
                pt: 2,
                pb: 2,
                bottom: 0,
                flexShrink: 0,
                position: 'sticky',
                breakInside: 'avoid',
                '@media print': { position: 'static' },
              }}
            >
              <ReceiptWatermark />

              <Stack
                direction="row"
                sx={{ gap: 1, justifyContent: 'space-between', alignItems: 'center' }}
              >
                {/* "Total" saja — status sudah distempel badge di kepala dokumen, tidak
                    seperti footer tabel yang harus beda dari tab Lunas. */}
                <Typography variant="subtitle1" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                  {t('tunggakan.detail.total')}
                </Typography>
                <Typography variant="h5" sx={{ color: 'primary.main', ...AMOUNT_SX }}>
                  {fRupiah(dialogWarga.totalAmount)}
                </Typography>
              </Stack>
            </Stack>
          )}

          <Stack
            sx={{
              ...receiptSurfaceSx,
              px: SHARE_CARD_PAD,
              pb: 3,
              flexShrink: 0,
              breakInside: 'avoid',
            }}
          >
            <ReceiptWatermark />

            {/* Jalur sanggah, bukan aksi utama — jadi teks caption di kaki dokumen, bukan
                tombol. Tujuannya sama dengan "Halo RT" di bottom nav, tetap tanpa pesan
                prefill supaya tidak ada data warga yang ikut ke URL WhatsApp. */}
            <Typography variant="caption" sx={{ textAlign: 'center', color: 'text.secondary' }}>
              {t('tunggakan.detail.help')}{' '}
              <Link
                href={waPakRtUrl}
                target="_blank"
                rel="noopener"
                underline="hover"
                sx={{ fontWeight: 600 }}
              >
                {t('tunggakan.detail.helpContact')}
              </Link>
            </Typography>

            {/* Asal dokumen + kapan snapshot-nya diambil: dua lembar dengan angka berbeda
                harus bisa dibedakan warga tanpa bertanya mana yang terbaru. */}
            <Typography
              variant="caption"
              sx={{ mt: 0.5, textAlign: 'center', color: 'text.disabled' }}
            >
              {t('tunggakan.detail.generated', {
                datetime: dayjs().format('D MMM YYYY HH:mm'),
              })}
            </Typography>
          </Stack>

          {/* Tepi sobek, dipecah tiga. Sudut kiri/kanan dapat sisa kertas rata selebar
              TOOTH_EDGE; mask sendiri tidak bisa dijamin berhenti sebelum tepi karena
              lebar dialog ikut lebar layar. Pita terpisah (bukan mask di DialogContent)
              juga bikin gigi tidak lagi menggigit konten yang lagi di-scroll. */}
          <Stack direction="row" sx={{ flexShrink: 0, height: TOOTH_DEPTH, displayPrint: 'none' }}>
            <Box sx={{ width: TOOTH_EDGE, bgcolor: 'background.paper' }} />
            <Box sx={{ flexGrow: 1, bgcolor: 'background.paper', ...scallopEdgeSx }} />
            <Box sx={{ width: TOOTH_EDGE, bgcolor: 'background.paper' }} />
          </Stack>
        </>
      ) : null}
    </Dialog>
  );
}

// ----------------------------------------------------------------------

// Tanpa judul seksi ("Keterangan") dan tanpa header kolom: rincian iuran sudah kebaca
// sebagai rincian dari posisinya di antara kepala tagihan dan total, dan tiap sel kanan
// sudah berformat Rupiah.
function DetailSection({ rows }: { rows: DuesRow[] }) {
  return (
    <Box>
      <Stack>
        {rows.map((row, index) => (
          <Stack
            key={index}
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
            {/* Tarif per bulan jadi sub-baris, bukan kolom sendiri: dia keterangan cara
                subtotal di kanan terbentuk, bukan angka yang ikut dijumlah. */}
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                {row.label}
              </Typography>
              {row.note ? (
                <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary' }}>
                  {row.note}
                </Typography>
              ) : null}
            </Box>
            <Typography variant="subtitle2" sx={AMOUNT_SX}>
              {fRupiah(row.amount)}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </Box>
  );
}
