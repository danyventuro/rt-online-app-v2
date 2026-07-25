import type { MarkElementProps } from '@mui/x-charts/LineChart';
import type { TypographyProps } from '@mui/material/Typography';
import type { AnnouncementCategory } from '../data/beranda';

import dayjs from 'dayjs';
import { varAlpha } from 'minimal-shared/utils';
import { m, useReducedMotion } from 'framer-motion';
import { useRef, useState, useLayoutEffect } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import { useTheme } from '@mui/material/styles';
import IconButton from '@mui/material/IconButton';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { BarChart } from '@mui/x-charts/BarChart';
import { LineChart } from '@mui/x-charts/LineChart';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';
import { useSearchParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { Label } from 'src/shared/ui/label';
import { fRupiah, fNumberID, fRupiahCompact } from 'src/shared/utils/format-number';

import { ShareReportIcon } from '../components/share-report-icon';
import { SharePhotoHeader } from '../components/share-photo-header';
import { ShareReportSwap, shareReportMotionItemVariants } from '../components/share-report-motion';
import {
  ShareReportShell,
  SHARE_CARD_SPACING,
  SHARE_HERO_OVERLAP_MT,
} from '../components/share-report-shell';
import {
  monthlyCash,
  announcements,
  berandaSummary,
  announcementCount,
  DEFAULT_CASH_PERIOD,
} from '../data/beranda';

// ----------------------------------------------------------------------

const AMOUNT_SX = {
  flexShrink: 0,
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums',
} as const;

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
      r={6}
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

// Show full nominal (Rp37.350.000) when it fits; fall back to compact (Rp37,4 jt) only
// when the column can't hold it. A hidden probe always measures the full string, so the
// visible choice never feeds back into the measurement (no shrink/grow oscillation).
function FitAmount({ value, sx, ...props }: { value: number } & TypographyProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const [compact, setCompact] = useState(false);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const probe = probeRef.current;
    if (!wrap || !probe) return undefined;
    const measure = () => setCompact(probe.scrollWidth > wrap.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [value]);

  return (
    <Box ref={wrapRef} sx={{ minWidth: 0, position: 'relative' }}>
      <Typography noWrap sx={sx} {...props}>
        {compact ? fRupiahCompact(value) : fRupiah(value)}
      </Typography>
      {/* off-screen probe measuring the full nominal width */}
      <Typography
        ref={probeRef}
        aria-hidden
        noWrap
        sx={{ ...sx, position: 'absolute', visibility: 'hidden', pointerEvents: 'none', top: 0 }}
        {...props}
      >
        {fRupiah(value)}
      </Typography>
    </Box>
  );
}

// Y-axis tick: angka ringkas tanpa "Rp" & tanpa spasi (Rp5,5 jt -> 5,5jt) biar nominal jelas terbaca
const fCompactAxis = (value: number) => fRupiahCompact(value).replace('Rp', '').replace(/\s/g, '');

const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);

const CATEGORY_COLOR: Record<AnnouncementCategory, 'info' | 'success' | 'warning' | 'primary'> = {
  kegiatan: 'info',
  keuangan: 'success',
  keamanan: 'warning',
  umum: 'primary',
};

export function ShareHomeView() {
  const { t } = useTranslate('share-report');
  const theme = useTheme();
  const shouldReduceMotion = useReducedMotion();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const wargaHref = `${paths.share.warga}${query ? `?${query}` : ''}`;
  const saldoHref = `${paths.share.laporanKeuangan}${query ? `?${query}` : ''}`;

  // Month selector — Juli stays the initial period while Agustus is available via next.
  const lastIdx = monthlyCash.length - 1;
  const defaultIdx = monthlyCash.findIndex(({ period }) => period === DEFAULT_CASH_PERIOD);
  const [idx, setIdx] = useState(defaultIdx >= 0 ? defaultIdx : lastIdx);
  const [monthDirection, setMonthDirection] = useState(0);
  const [isBar, setIsBar] = useState(false);
  const month = monthlyCash[idx];
  const monthLabel = dayjs(`${month.period}-01`).format('MMMM YYYY');

  const series = [
    { key: 'iuran', data: month.iuran, color: theme.palette.info.main },
    { key: 'pengeluaran', data: month.pengeluaran, color: theme.palette.error.main },
  ] as const;

  const statCards = [
    {
      key: 'saldoKas',
      // Raw number — the wide tile renders it via FitAmount, which shows the full
      // nominal when it fits and only shrinks to compact if the column is too tight.
      amount: berandaSummary.saldoKas,
      value: undefined,
      icon: 'wad-of-money' as const,
      color: 'primary' as const,
      wide: true,
    },
    {
      key: 'warga',
      amount: undefined,
      value: fNumberID(berandaSummary.warga),
      icon: 'users-group-rounded' as const,
      color: 'info' as const,
      wide: false,
    },
  ];

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: berandaSummary.perumahan, url }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(url);
    }
  };

  const shiftMonth = (delta: number) => {
    setMonthDirection(Math.sign(delta));
    setIdx((current) => Math.min(lastIdx, Math.max(0, current + delta)));
  };

  // Full-bleed photo banner (perumahan) + info top-left, replacing the shell's
  // default blue header. Saldo card below overlaps its lower edge.
  const hero = (
    <SharePhotoHeader
      title={berandaSummary.perumahan}
      subtitle={
        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', mt: 0.5, opacity: 0.9 }}>
          <ShareReportIcon name="map-point" width={18} sx={{ flexShrink: 0 }} />
          <Typography variant="body2">{berandaSummary.alamat}</Typography>
        </Stack>
      }
      action={
        <IconButton
          onClick={handleShare}
          aria-label={t('shell.share')}
          sx={{
            color: 'common.white',
            bgcolor: 'rgba(255,255,255,0.16)',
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
            mt: SHARE_HERO_OVERLAP_MT,
            position: 'relative',
            zIndex: 1,
            overflow: 'hidden',
            display: 'grid',
            // Give the saldo (blue) cell the room; warga (143) only needs a narrow column.
            gridTemplateColumns: 'minmax(0, 1fr) minmax(88px, max-content)',
          }}
        >
          {statCards.map((s, i) => {
            const clickable = s.key === 'warga' || s.key === 'saldoKas';
            const cardHref = s.key === 'saldoKas' ? saldoHref : wargaHref;
            const cardLabel = t(
              s.key === 'saldoKas' ? 'navigation.financialReport' : 'warga.title'
            );

            const iconBox = (
              <Box
                sx={{
                  width: s.wide ? 44 : 24,
                  height: s.wide ? 44 : 24,
                  flexShrink: 0,
                  display: 'flex',
                  borderRadius: '50%',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: `${s.color}.main`,
                  bgcolor: varAlpha(theme.vars.palette[s.color].mainChannel, 0.12),
                }}
              >
                <ShareReportIcon name={s.icon} width={s.wide ? 24 : 14} />
              </Box>
            );

            const amountSx = {
              color: s.wide ? 'primary.main' : 'text.primary',
              fontWeight: s.wide ? 800 : 600,
              lineHeight: 1.1,
              ...AMOUNT_SX,
            } as const;

            const amount =
              s.amount !== undefined ? (
                <FitAmount value={s.amount} variant="h3" sx={amountSx} />
              ) : (
                <Typography variant="h3" noWrap sx={amountSx}>
                  {s.value}
                </Typography>
              );

            const label = (
              <Typography variant="caption" noWrap sx={{ color: 'text.secondary' }}>
                {t(`beranda.${s.key}`)}
              </Typography>
            );

            // Blue (wide) tile: big icon on the left, like the Total Tunggakan tile.
            if (s.wide) {
              return (
                <Stack
                  key={s.key}
                  direction="row"
                  {...(clickable
                    ? { component: RouterLink, to: cardHref, 'aria-label': cardLabel }
                    : {})}
                  sx={{
                    p: { xs: 2, md: 2.5 },
                    gap: 1.5,
                    minWidth: 0,
                    alignItems: 'center',
                    borderColor: 'divider',
                    borderStyle: 'dashed',
                    borderWidth: 0,
                    borderLeftWidth: i === 0 ? 0 : 1,
                    ...(clickable && {
                      color: 'inherit',
                      textDecoration: 'none',
                      cursor: 'pointer',
                      transition: theme.transitions.create(['background-color', 'transform'], {
                        duration: 180,
                        easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
                      }),
                      '&:hover': {
                        bgcolor: varAlpha(theme.vars.palette.grey['500Channel'], 0.08),
                      },
                      '&:active': {
                        transform: 'scale(0.985)',
                        transitionDuration: '100ms',
                      },
                    }),
                  }}
                >
                  {iconBox}
                  <Box sx={{ minWidth: 0 }}>
                    {label}
                    {amount}
                  </Box>
                </Stack>
              );
            }

            return (
              <Stack
                key={s.key}
                {...(clickable
                  ? { component: RouterLink, to: cardHref, 'aria-label': cardLabel }
                  : {})}
                sx={{
                  p: { xs: 2, md: 2.5 },
                  gap: 0.75,
                  minWidth: 0,
                  borderColor: 'divider',
                  borderStyle: 'dashed',
                  borderWidth: 0,
                  borderLeftWidth: i === 0 ? 0 : 1,
                  ...(clickable && {
                    color: 'inherit',
                    textDecoration: 'none',
                    cursor: 'pointer',
                    transition: theme.transitions.create(['background-color', 'transform'], {
                      duration: 180,
                      easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
                    }),
                    '&:hover': {
                      bgcolor: varAlpha(theme.vars.palette.grey['500Channel'], 0.08),
                    },
                    '&:active': {
                      transform: 'scale(0.985)',
                      transitionDuration: '100ms',
                    },
                  }),
                }}
              >
                <Stack direction="row" sx={{ gap: 1, alignItems: 'center', minWidth: 0 }}>
                  {s.key !== 'warga' && iconBox}
                  {label}
                </Stack>
                {amount}
              </Stack>
            );
          })}
        </Card>

        {/* Chart + Pengumuman */}
        <Box
          sx={{
            gap: 3,
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(12, 1fr)' },
          }}
        >
          {/* overflow/zIndex so the hover tooltip escapes the card and paints above Pengumuman */}
          <Card
            component={m.div}
            data-share-report-motion="item"
            variants={shareReportMotionItemVariants}
            sx={{
              gridColumn: { md: 'span 8' },
              overflow: 'visible',
              position: 'relative',
              zIndex: 2,
            }}
          >
            <CardHeader title={t('beranda.chart.title')} subheader={t('beranda.chart.subtitle')} />
            {/* Month selector — mobile: below title; desktop: absolute top-right of card */}
            <Stack
              direction="row"
              sx={{
                // xs: sejajar padding CardHeader (24px) — md: absolut, tanpa padding
                px: { xs: 3, md: 0 },
                pt: { xs: 1, md: 0 },
                alignItems: 'center',
                justifyContent: { xs: 'space-between', md: 'flex-end' },
                position: { md: 'absolute' },
                top: { md: 16 },
                right: { md: 16 },
              }}
            >
              <IconButton
                aria-label={t('beranda.period.prev')}
                disabled={idx === 0}
                onClick={() => shiftMonth(-1)}
              >
                <ShareReportIcon name="alt-arrow-left" width={22} />
              </IconButton>
              <Typography
                variant="subtitle1"
                sx={{ minWidth: 116, textAlign: 'center', textTransform: 'capitalize' }}
              >
                <ShareReportSwap
                  valueKey={month.period}
                  direction={monthDirection}
                  sx={{ width: 1, justifyContent: 'center' }}
                >
                  {monthLabel}
                </ShareReportSwap>
              </Typography>
              <IconButton
                aria-label={t('beranda.period.next')}
                disabled={idx === lastIdx}
                onClick={() => shiftMonth(1)}
              >
                <ShareReportIcon name="alt-arrow-right" width={22} />
              </IconButton>
              <IconButton
                aria-label={t(isBar ? 'beranda.chart.showLine' : 'beranda.chart.showBar')}
                onClick={() => setIsBar((v) => !v)}
                sx={{ ml: { md: 0.5 } }}
              >
                <ShareReportSwap valueKey={isBar ? 'line' : 'bar'} sx={{ display: 'flex' }}>
                  <ShareReportIcon name={isBar ? 'graph' : 'chart-2'} width={22} />
                </ShareReportSwap>
              </IconButton>
            </Stack>
            <Box sx={{ px: 1, pt: 1 }}>
              {isBar ? (
                <BarChart
                  height={300}
                  hideLegend
                  skipAnimation={!!shouldReduceMotion}
                  borderRadius={6}
                  xAxis={[{ data: [...month.weekLabels], scaleType: 'band' }]}
                  yAxis={[{ valueFormatter: fCompactAxis }]}
                  series={series.map((s) => ({
                    data: [...s.data],
                    label: t(`beranda.chart.${s.key}`),
                    color: s.color,
                    valueFormatter: (v: number | null) => (v == null ? '' : fRupiah(v)),
                  }))}
                  grid={{ horizontal: true }}
                  margin={{ left: 20, right: 28, top: 16, bottom: 24 }}
                  sx={{
                    '& .MuiChartsGrid-horizontalLine': {
                      stroke: varAlpha(theme.vars.palette.grey['500Channel'], 0.16),
                      strokeDasharray: '3 4',
                    },
                  }}
                />
              ) : (
                <LineChart
                  height={300}
                  hideLegend
                  skipAnimation={!!shouldReduceMotion}
                  xAxis={[
                    { data: [...month.weekLabels], scaleType: 'band', categoryGapRatio: 0.4 },
                  ]}
                  yAxis={[{ valueFormatter: fCompactAxis }]}
                  series={series.map((s) => ({
                    data: [...s.data],
                    label: t(`beranda.chart.${s.key}`),
                    color: s.color,
                    showMark: true,
                    curve: 'linear',
                    valueFormatter: (v: number | null) => (v == null ? '' : fRupiah(v)),
                  }))}
                  grid={{ horizontal: true }}
                  slots={{ mark: FilledMark }}
                  // right/left kasih ruang buat label minggu pertama & terakhir (kalau mepet, MUI potong jadi "22…")
                  margin={{ left: 20, right: 28, top: 16, bottom: 24 }}
                  sx={{
                    '& .MuiLineElement-root': { strokeWidth: 4 },
                    '& .MuiChartsGrid-horizontalLine': {
                      stroke: varAlpha(theme.vars.palette.grey['500Channel'], 0.16),
                      strokeDasharray: '3 4',
                    },
                    '& .share-chart-mark': {
                      filter: `drop-shadow(0 0 3px ${varAlpha(theme.vars.palette.grey['500Channel'], 0.5)})`,
                    },
                  }}
                />
              )}
            </Box>

            {/* Monthly totals */}
            <Box
              sx={{
                gap: { xs: 0, sm: 1 },
                px: 3,
                pt: 2,
                pb: { xs: 2, md: 3 },
                display: 'grid',
                gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(3, minmax(0, 1fr))' },
                borderTop: (th) => `dashed 1px ${th.vars.palette.divider}`,
              }}
            >
              {series.map((s, seriesIndex) => (
                <Box
                  key={s.key}
                  sx={{
                    gap: { xs: 0.5, sm: 0 },
                    minWidth: 0,
                    display: { xs: 'flex', sm: 'block' },
                    overflowX: 'auto',
                    alignItems: { xs: 'center', sm: 'initial' },
                    justifyContent: { xs: 'space-between', sm: 'initial' },
                    py: { xs: 1.25, sm: 0 },
                    borderBottom: {
                      xs: seriesIndex < series.length - 1 ? '1px dashed' : 0,
                      sm: 0,
                    },
                    borderColor: 'divider',
                  }}
                >
                  <Stack
                    direction="row"
                    spacing={{ xs: 0.5, sm: 0.75 }}
                    sx={{
                      minWidth: 0,
                      flex: { xs: '1 1 auto', sm: 'initial' },
                      alignItems: 'center',
                      mb: { xs: 0, sm: 0.5 },
                    }}
                  >
                    <Box
                      sx={{
                        width: { xs: 8, sm: 10 },
                        height: { xs: 8, sm: 10 },
                        borderRadius: '50%',
                        bgcolor: s.color,
                        flexShrink: 0,
                      }}
                    />
                    <Typography
                      variant="caption"
                      sx={{
                        minWidth: 0,
                        color: 'text.secondary',
                        whiteSpace: { xs: 'normal', sm: 'nowrap' },
                      }}
                    >
                      {t(`beranda.totals.${s.key}`)}
                    </Typography>
                  </Stack>
                  <Typography variant="subtitle1" sx={AMOUNT_SX}>
                    <ShareReportSwap
                      valueKey={`${month.period}-${s.key}`}
                      direction={monthDirection}
                    >
                      {fRupiah(sum([...s.data]))}
                    </ShareReportSwap>
                  </Typography>
                </Box>
              ))}
            </Box>
          </Card>

          <Card
            component={m.div}
            data-share-report-motion="item"
            variants={shareReportMotionItemVariants}
            sx={{
              gridColumn: { md: 'span 4' },
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <CardHeader
              sx={{ flexShrink: 0 }}
              title={
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <span>{t('beranda.pengumuman.title')}</span>
                  <Label color="error" variant="filled">
                    {announcementCount}
                  </Label>
                </Stack>
              }
            />
            {/* md: absolute-fill so the list scrolls and the card matches the chart height; xs: flows */}
            <Box sx={{ position: 'relative', flexGrow: 1, minHeight: { xs: 'auto', md: 0 } }}>
              <Stack
                divider={<Divider flexItem />}
                sx={{ px: 3, py: 0.5, inset: 0, position: { md: 'absolute' }, overflowY: 'auto' }}
              >
                {announcements.map((a) => (
                  <Stack key={a.id} spacing={0.75} sx={{ py: 2 }}>
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: 'center', justifyContent: 'space-between' }}
                    >
                      <Label color={CATEGORY_COLOR[a.category]} variant="soft">
                        {t(`beranda.category.${a.category}`)}
                      </Label>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        {dayjs(a.date).format('DD MMM YYYY')}
                      </Typography>
                    </Stack>
                    <Typography variant="subtitle2" noWrap>
                      {a.title}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        color: 'text.secondary',
                        display: '-webkit-box',
                        overflow: 'hidden',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                      }}
                    >
                      {a.excerpt}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </Box>
          </Card>
        </Box>
      </Stack>
    </ShareReportShell>
  );
}
