import type { Theme } from '@mui/material/styles';
import type { MarkElementProps } from '@mui/x-charts/LineChart';

import dayjs from 'dayjs';
import { useState } from 'react';
import { varAlpha } from 'minimal-shared/utils';
import { m, useReducedMotion } from 'framer-motion';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import { useTheme } from '@mui/material/styles';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { LineChart } from '@mui/x-charts/LineChart';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';
import { useSearchParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { toast } from 'src/shared/ui/snackbar';
import { fRupiah, fNumberID, fRupiahCompact } from 'src/shared/utils/format-number';

import { FitAmount } from '../components/fit-amount';
import { ShareReportIcon } from '../components/share-report-icon';
import { shareReportMotionItemVariants } from '../components/share-report-motion';
import { shareRtHeading, SharePhotoHeader } from '../components/share-photo-header';
import {
  CASH_YEAR,
  peraturan,
  monthlyCash,
  berandaSummary,
  CASH_RECENT_MONTHS,
} from '../data/beranda';
import {
  StatTile,
  STAT_AMOUNT_SX,
  STAT_AMOUNT_LG_SX,
  STAT_TILE_CLICKABLE_SX,
} from '../components/stat-tile';
import {
  SHARE_ROW_PY,
  SHARE_CARD_PAD,
  ShareReportShell,
  SHARE_CARD_SPACING,
} from '../components/share-report-shell';

// ----------------------------------------------------------------------

// titik chart selalu bulat & solid — default MUI membedakan bentuk per series (circle/square/diamond)
const CHART_MOTION_EASE = [0.66, 0, 0.34, 1] as const;
const MARK_REVEAL_EASE = [0.32, 0.72, 0, 1] as const;

function FilledMark({ x, y, color, hidden, dataIndex, skipAnimation }: MarkElementProps) {
  const finalState = {
    x,
    y,
    opacity: hidden ? 0 : 1,
    scale: hidden ? 0.9 : 1,
  };

  return (
    <m.circle
      className="share-chart-mark"
      cx={0}
      cy={0}
      r={4}
      fill={color}
      initial={skipAnimation ? false : { ...finalState, opacity: 0, scale: 0.9 }}
      animate={finalState}
      transition={
        skipAnimation
          ? { duration: 0 }
          : {
              x: { duration: 0.3, ease: CHART_MOTION_EASE },
              y: { duration: 0.3, ease: CHART_MOTION_EASE },
              opacity: {
                duration: 0.16,
                delay: dataIndex * 0.075,
                ease: MARK_REVEAL_EASE,
              },
              scale: {
                duration: 0.16,
                delay: dataIndex * 0.075,
                ease: MARK_REVEAL_EASE,
              },
            }
      }
      style={{ transformOrigin: '0 0' }}
      pointerEvents={hidden ? 'none' : undefined}
    />
  );
}

// Warna kategori chart dipisah dari palet semantik (success/error) — teal &
// rust kontras lebih baik berdampingan dan konsisten di light/dark mode.
const CHART_COLOR_PEMASUKAN = '#0D9488';
const CHART_COLOR_PENGELUARAN = '#C2410C';

// Step 5jt rata dari 0 — d3 bawaan sempat dicoba tapi skip tick tengah bikin
// jarak grid antar baris pincang. Step tetap sama di setiap baris = grid selalu rapi.
const Y_AXIS_STEP = 5_000_000;

function buildYAxisTicks(maxValue: number) {
  const niceMax = Math.max(Y_AXIS_STEP, Math.ceil(maxValue / Y_AXIS_STEP) * Y_AXIS_STEP);
  const ticks: number[] = [];
  for (let tick = 0; tick <= niceMax; tick += Y_AXIS_STEP) ticks.push(tick);
  return ticks;
}

// Pill segmented: default ToggleButton kotak & bergaris — di header kartu itu
// terbaca sebagai dua tombol terpisah, bukan satu pilihan.
const TOGGLE_SX = {
  px: 1.75,
  py: 0.5,
  border: 0,
  borderRadius: 1,
  typography: 'subtitle2',
  color: 'text.secondary',
  '&.Mui-selected': {
    color: 'text.primary',
    bgcolor: 'background.paper',
    boxShadow: (theme: Theme) => theme.vars.customShadows.z1,
    '&:hover': { bgcolor: 'background.paper' },
  },
} as const;

export function ShareHomeView() {
  const { t } = useTranslate('share-report');
  const theme = useTheme();
  const shouldReduceMotion = useReducedMotion();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const wargaHref = `${paths.share.warga}${query ? `?${query}` : ''}`;
  const saldoHref = `${paths.share.laporanKeuangan}${query ? `?${query}` : ''}`;

  // Dua mode saja: 3 bulan terakhir atau sepanjang tahun berjalan (Jan–bulan
  // laporan). Data fixed, jadi rentangnya cuma slice dari satu array.
  const [range, setRange] = useState<'recent' | 'year'>('recent');
  const points = range === 'recent' ? monthlyCash.slice(-CASH_RECENT_MONTHS) : monthlyCash;
  const monthLabels = points.map(({ period }) => dayjs(`${period}-01`).format('MMM'));

  const series = [
    {
      key: 'pemasukan',
      data: points.map((p) => p.pemasukan),
      color: CHART_COLOR_PEMASUKAN,
    },
    {
      key: 'pengeluaran',
      data: points.map((p) => p.pengeluaran),
      color: CHART_COLOR_PENGELUARAN,
    },
  ] as const;
  const yAxisTicks = buildYAxisTicks(Math.max(...series.flatMap((s) => s.data)));

  // Tanpa navigator.share (desktop) link cuma disalin — diam-diam. Warga tidak
  // punya cara tahu tombolnya jalan, jadi hasilnya selalu dikabari.
  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: berandaSummary.perumahan, url }).catch(() => {});
      return;
    }
    navigator.clipboard
      ?.writeText(url)
      .then(() => toast.success(t('shell.linkCopied')))
      .catch(() => toast.error(t('shell.linkCopyFailed')));
  };

  // Full-bleed photo banner (perumahan) + info top-left, replacing the shell's
  // default blue header. Saldo card below overlaps its lower edge.
  const hero = (
    <SharePhotoHeader
      {...shareRtHeading()}
      action={
        <IconButton
          onClick={handleShare}
          aria-label={t('shell.share')}
          sx={{
            color: 'common.white',
            bgcolor: 'rgba(255,255,255,0.16)',
            boxShadow: '0 8px 20px rgba(0,0,0,0.5)',
            '&:hover': { bgcolor: 'rgba(255,255,255,0.28)' },
          }}
        >
          <ShareReportIcon name="share" />
        </IconButton>
      }
    />
  );

  return (
    <ShareReportShell title={t('beranda.title')} rtName={berandaSummary.rtName} hero={hero}>
      <Stack spacing={SHARE_CARD_SPACING}>
        {/* Saldo / Hunian / Warga — overlaps the banner's lower edge */}
        <Card
          component={m.div}
          data-share-report-motion="item"
          variants={shareReportMotionItemVariants}
          sx={{
            // Kartu ini dua kolom (lebih pendek dari digest satu-tile di halaman
            // lain), jadi overlap standar (SHARE_HERO_OVERLAP_MT) menariknya terlalu
            // tinggi ke foto — separuh tingginya harus di atas tepi foto, separuh di
            // bawah, supaya kartu benar-benar "di antara" foto dan section berikutnya.
            mt: { xs: -8.25, sm: -11.5, md: -11.75 },
            position: 'relative',
            overflow: 'hidden',
            display: 'grid',
            // Give the saldo (blue) cell the room; warga (143) only needs a narrow column.
            gridTemplateColumns: 'minmax(0, 1fr) minmax(88px, max-content)',
          }}
        >
          <StatTile
            component={RouterLink}
            to={saldoHref}
            aria-label={t('navigation.financialReport')}
            label={t('beranda.saldoKas')}
            // Tanpa ornamen (beda dari digest Keuangan/Tunggakan): kartu ini sudah
            // dua kolom, ruang kanannya milik tile Warga — dot-grid di celahnya cuma
            // jadi noise di antara dua angka.
            sx={STAT_TILE_CLICKABLE_SX}
          >
            {/* Raw number — FitAmount shows the full nominal when it fits and only
                shrinks to compact if the column is too tight. */}
            <FitAmount value={berandaSummary.saldoKas} variant="h2" sx={STAT_AMOUNT_LG_SX} />
          </StatTile>

          {/* Simetri datang dari padding & garis atas yang sama, bukan dari lebar
              kolom yang identik — kolom warga sengaja jauh lebih sempit. */}
          <StatTile
            component={RouterLink}
            to={wargaHref}
            aria-label={t('warga.title')}
            label={t('beranda.warga')}
            sx={[STAT_TILE_CLICKABLE_SX, { borderLeft: '1px dashed', borderLeftColor: 'divider' }]}
          >
            <Typography
              variant="h3"
              noWrap
              sx={{ fontWeight: 600, color: 'primary.main', ...STAT_AMOUNT_SX }}
            >
              {fNumberID(berandaSummary.warga)}
            </Typography>
          </StatTile>
        </Card>

        {/* Chart */}
        {/* overflow/zIndex so the hover tooltip escapes the card and paints above Pengumuman */}
        <Card
          component={m.div}
          data-share-report-motion="item"
          variants={shareReportMotionItemVariants}
          sx={{ overflow: 'visible', position: 'relative', zIndex: 2 }}
        >
          <CardHeader
            title={t('beranda.chart.title')}
            action={
              <ToggleButtonGroup
                exclusive
                size="small"
                value={range}
                aria-label={t('beranda.range.label')}
                // Segmented, bukan dropdown: cuma dua pilihan, keduanya layak
                // terbaca sekaligus tanpa membuka apa pun.
                onChange={(_, value: 'recent' | 'year' | null) => value && setRange(value)}
                sx={{ bgcolor: 'background.neutral', p: 0.5, borderRadius: 1.5, border: 0 }}
              >
                <ToggleButton value="recent" sx={TOGGLE_SX}>
                  {t('beranda.range.recent', { count: CASH_RECENT_MONTHS })}
                </ToggleButton>
                <ToggleButton value="year" sx={TOGGLE_SX}>
                  {CASH_YEAR}
                </ToggleButton>
              </ToggleButtonGroup>
            }
            sx={{
              px: SHARE_CARD_PAD,
              pt: SHARE_CARD_PAD,
              pb: 0,
              gap: 1.5,
              flexWrap: 'wrap',
              // ml auto: kalau judulnya panjang dan toggle turun baris, toggle tetap
              // menempel ke tepi kanan kartu, bukan balik ke kiri di bawah judul.
              '& .MuiCardHeader-action': { m: 0, ml: 'auto', alignSelf: 'center' },
            }}
          />
          <Box sx={{ px: 1, pt: 1, pb: 2 }}>
            <LineChart
              height={240}
              skipAnimation={!!shouldReduceMotion}
              xAxis={[
                {
                  data: monthLabels,
                  scaleType: 'band',
                  categoryGapRatio: 0.4,
                  disableLine: true,
                  disableTicks: true,
                },
              ]}
              // min: 0 — sumbu selalu mulai dari nol, biar tinggi garis merepresentasikan
              // nominal sebenarnya, bukan cuma rentang data terkini. width: 'auto' —
              // lebar default axis lebih sempit dari label "RpXX jt", kalau mepet MUI
              // memotongnya jadi "…".
              yAxis={[
                {
                  min: 0,
                  width: 'auto',
                  // Array eksplisit, bukan tickNumber — pada linear scale MUI x-charts
                  // cuma menghormati tickInterval kalau berupa array, bukan predicate.
                  tickInterval: yAxisTicks,
                  valueFormatter: fRupiahCompact,
                  disableLine: true,
                  disableTicks: true,
                },
              ]}
              series={series.map((s) => ({
                id: s.key,
                data: [...s.data],
                label: t(`beranda.chart.${s.key}`),
                color: s.color,
                showMark: true,
                curve: 'monotoneX',
                valueFormatter: (v: number | null) => (v == null ? '' : fRupiah(v)),
              }))}
              grid={{ horizontal: true }}
              slots={{ mark: FilledMark, legend: () => null }}
              // right kasih ruang buat label bulan terakhir (kalau mepet, MUI potong);
              // left tidak perlu — yAxis width: 'auto' sudah menghitung sendiri.
              margin={{ right: 28, top: 16, bottom: 24 }}
              sx={{
                '& .MuiLineChart-line': { strokeWidth: 2 },
                // pengeluaran diputus-putus — bedanya kebaca tanpa mengandalkan warna
                '& .MuiLineChart-line[data-series-id="pengeluaran"]': { strokeDasharray: '6 6' },
                '& .MuiChartsGrid-horizontalLine': {
                  stroke: varAlpha(theme.vars.palette.grey['500Channel'], 0.16),
                },
                '& .share-chart-mark': {
                  filter: `drop-shadow(0 0 3px ${varAlpha(theme.vars.palette.grey['500Channel'], 0.5)})`,
                },
              }}
            />

            {/* Legend custom: swatch garis polos (bukan mark bawaan MUI) biar
                bentuknya sama persis dengan garis pada chart. */}
            <Stack direction="row" spacing={3} justifyContent="center" sx={{ mt: 1 }}>
              {series.map((s) => (
                <Stack key={s.key} direction="row" spacing={1} alignItems="center">
                  <Box
                    sx={{
                      width: 20,
                      height: 2,
                      borderRadius: 1,
                      bgcolor: s.key === 'pengeluaran' ? 'transparent' : s.color,
                      ...(s.key === 'pengeluaran' && {
                        backgroundImage: `repeating-linear-gradient(90deg, ${s.color} 0 6px, transparent 6px 12px)`,
                      }),
                    }}
                  />
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {t(`beranda.chart.${s.key}`)}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Box>
        </Card>

        {/* Peraturan Warga — daftar ringkas, isi lengkapnya di halaman detail */}
        <Card
          component={m.div}
          data-share-report-motion="item"
          variants={shareReportMotionItemVariants}
        >
          <CardHeader
            title={t('beranda.peraturan.title')}
            sx={{ px: SHARE_CARD_PAD, pt: SHARE_CARD_PAD, pb: 0 }}
          />

          <Stack divider={<Divider flexItem />} sx={{ px: SHARE_CARD_PAD, py: 0.5 }}>
            {peraturan.map((p) => (
              // Seluruh baris jadi target tap — di HP tautan judul saja terlalu kecil
              <ButtonBase
                key={p.id}
                component={RouterLink}
                href={`${paths.share.peraturanDetail(p.id)}${query ? `?${query}` : ''}`}
                sx={{
                  width: 1,
                  gap: 2,
                  py: SHARE_ROW_PY,
                  textAlign: 'left',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                }}
              >
                <Box
                  component="img"
                  alt=""
                  src={p.image}
                  loading="lazy"
                  sx={{
                    width: 72,
                    height: 72,
                    flexShrink: 0,
                    borderRadius: 1.5,
                    objectFit: 'cover',
                  }}
                />

                <Stack spacing={0.25} sx={{ minWidth: 0, flexGrow: 1 }}>
                  <Typography variant="subtitle2" noWrap>
                    {p.title}
                  </Typography>
                  {/* Dipotong 2 baris: isi utuhnya ada di halaman detail, jadi baris
                      cukup jadi ringkasan yang tingginya seragam. */}
                  <Typography
                    variant="body2"
                    sx={{
                      color: 'text.secondary',
                      display: '-webkit-box',
                      WebkitBoxOrient: 'vertical',
                      WebkitLineClamp: 2,
                      overflow: 'hidden',
                    }}
                  >
                    {p.excerpt}
                  </Typography>
                </Stack>

                <ShareReportIcon
                  name="alt-arrow-right"
                  width={18}
                  sx={{ flexShrink: 0, color: 'text.disabled', displayPrint: 'none' }}
                />
              </ButtonBase>
            ))}
          </Stack>
        </Card>
      </Stack>
    </ShareReportShell>
  );
}
