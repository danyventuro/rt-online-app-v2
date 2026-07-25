import type { ReactNode } from 'react';
import type { Theme, SxProps } from '@mui/material/styles';
import type { KeuanganLine, KeuanganSection } from '../types';

import dayjs from 'dayjs';
import { useState } from 'react';
import { m } from 'framer-motion';
import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import IconButton from '@mui/material/IconButton';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';

import { useTranslate } from 'src/locales';
import { TableSkeleton } from 'src/shared/ui/table';
import { fRupiah, fRupiahSigned } from 'src/shared/utils/format-number';

import { ShareReportIcon } from '../components/share-report-icon';
import { useShareLaporanKeuangan } from '../hooks/use-share-laporan-keuangan';
import { ShareReportSkeleton as Skeleton } from '../components/share-report-skeleton';
import {
  SharePhotoHeader,
  formatShareRtIdentity,
  SharePhotoPrintAction,
} from '../components/share-photo-header';
import {
  ShareReportSwap,
  ShareReportMotionItem,
  shareReportMotionItemVariants,
} from '../components/share-report-motion';
import {
  ShareReportShell,
  SHARE_CARD_SPACING,
  ShareReportMessage,
  SHARE_HERO_OVERLAP_MT,
} from '../components/share-report-shell';

// ----------------------------------------------------------------------
// Public financial report ("laporan keuangan") mirroring the original
// RT Online statement layout: three numbered detail cards — 1. Saldo
// Awal (opening per storage), 2. Aktivitas Operasional (A. Penerimaan,
// B. Pengeluaran, C. Mutasi = penerimaan − pengeluaran), 3. Saldo Akhir.

const AMOUNT_SX = {
  flexShrink: 0,
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums',
} as const;

const DETAIL_TARGETS = {
  delta: 'detail-mutasi-kas',
  masuk: 'detail-penerimaan',
  keluar: 'detail-pengeluaran',
  saldoAkhir: 'detail-saldo-akhir',
} as const;

type DetailTarget = (typeof DETAIL_TARGETS)[keyof typeof DETAIL_TARGETS];

type Props = {
  token: string | null;
  startMonth: string;
  /** Lower bound for the pager (local demo data); undefined = open-ended. */
  earliestMonth?: string;
};

export function LaporanKeuanganView({ token, startMonth, earliestMonth }: Props) {
  const { t } = useTranslate('share-report');
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  // Warga can page through months without a new share link (local state — no
  // URL churn). Next is capped at the current month; there is no future report.
  // Prev is open-ended unless earliestMonth bounds it (demo data range).
  const [month, setMonth] = useState(startMonth);
  const [monthDirection, setMonthDirection] = useState(0);
  const thisMonth = dayjs().format('YYYY-MM');
  const canNext = month < thisMonth;
  const canPrev = !earliestMonth || month > earliestMonth;
  const shiftMonth = (delta: number) => {
    setMonthDirection(Math.sign(delta));
    setMonth((currentMonth) => dayjs(`${currentMonth}-01`).add(delta, 'month').format('YYYY-MM'));
  };

  const params = token ? { token, startMonth: month } : null;
  const { data, loading, error, refresh } = useShareLaporanKeuangan(params);

  const scrollToDetail = (targetId: DetailTarget) => {
    const target = document.getElementById(targetId);
    if (!target) return;

    target.scrollIntoView({
      block: 'start',
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
    target.focus({ preventScroll: true });
  };

  const renderBody = () => {
    if (!token) {
      return (
        <ShareReportMotionItem>
          <ShareReportMessage
            title={t('shell.invalidLink')}
            detail={t('shell.invalidLinkDetail')}
          />
        </ShareReportMotionItem>
      );
    }
    if (error) {
      return (
        <ShareReportMotionItem>
          <ShareReportMessage title={t('shell.loadFailed')} detail={error} onRetry={refresh} />
        </ShareReportMotionItem>
      );
    }
    if (!data) {
      return <KeuanganSkeleton />;
    }

    const kenaikan = data.penerimaan.total - data.pengeluaran.total;

    return (
      <Stack
        spacing={SHARE_CARD_SPACING}
        aria-busy={loading}
        sx={(theme) => ({
          opacity: loading ? 0.68 : 1,
          transition: theme.transitions.create('opacity', {
            duration: 160,
            easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
          }),
        })}
      >
        <DigestCard
          penerimaan={data.penerimaan}
          pengeluaran={data.pengeluaran}
          saldoAkhir={data.saldoAkhir.total}
          onNavigate={scrollToDetail}
          sx={{ mt: SHARE_HERO_OVERLAP_MT, position: 'relative', zIndex: 1 }}
        />

        <SaldoCard title={`1. ${t('keuangan.saldoKas.awal')}`} section={data.saldoAwal} />

        <SectionCard title={`2. ${t('keuangan.sections.aktivitasOperasional')}`}>
          <SubheaderRow
            id={DETAIL_TARGETS.masuk}
            label={`A. ${t('keuangan.sections.penerimaan')}`}
          />
          {data.penerimaan.lines.map((line) => (
            <LineRows key={line.label} line={line} />
          ))}
          <TotalRow label={t('keuangan.sections.totalPenerimaan')} amount={data.penerimaan.total} />
          <SubheaderRow
            id={DETAIL_TARGETS.keluar}
            label={`B. ${t('keuangan.sections.pengeluaran')}`}
            separated
          />
          {data.pengeluaran.lines.map((line) => (
            <LineRows key={line.label} line={line} negative />
          ))}
          <TotalRow
            negative
            label={t('keuangan.sections.totalPengeluaran')}
            amount={data.pengeluaran.total}
          />
          <SubheaderRow
            id={DETAIL_TARGETS.delta}
            label={`C. ${t('keuangan.sections.mutasi')}`}
            separated
          />
          <PlainRow label={t('keuangan.sections.totalPenerimaan')} amount={data.penerimaan.total} />
          <PlainRow
            negative
            label={t('keuangan.sections.totalPengeluaran')}
            amount={data.pengeluaran.total}
          />
          <TotalRow label={t('keuangan.sections.mutasi')} amount={kenaikan} />
        </SectionCard>

        <SaldoCard
          id={DETAIL_TARGETS.saldoAkhir}
          title={`3. ${t('keuangan.saldoKas.akhir')}`}
          section={data.saldoAkhir}
        />
      </Stack>
    );
  };

  const rtIdentity = formatShareRtIdentity(data?.rt);
  const printLabel = t('shell.print');
  const hero = (
    <SharePhotoHeader
      title={t('keuangan.title')}
      subtitle={
        rtIdentity ? (
          <Stack
            direction="row"
            spacing={0.5}
            sx={{ alignItems: 'flex-start', mt: 0.5, opacity: 0.9 }}
          >
            <ShareReportIcon name="map-point" width={18} sx={{ mt: 0.125, flexShrink: 0 }} />
            <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
              {rtIdentity}
            </Typography>
          </Stack>
        ) : null
      }
      action={<SharePhotoPrintAction label={printLabel} />}
      controls={
        <MonthSwitcher
          label={dayjs(`${month}-01`).format('MMMM YYYY')}
          canPrev={canPrev}
          canNext={canNext}
          prevLabel={t('keuangan.periodPrev')}
          nextLabel={t('keuangan.periodNext')}
          onPrev={() => shiftMonth(-1)}
          onNext={() => shiftMonth(1)}
          direction={monthDirection}
        />
      }
    />
  );

  return (
    <ShareReportShell
      title={t('keuangan.title')}
      hero={hero}
      contentReady={!token || !loading || !!data}
    >
      {renderBody()}
    </ShareReportShell>
  );
}

// ----------------------------------------------------------------------
// Month pager rendered inside the blue report header (contrastText). Prev is
// bounded by canPrev (history range); next stops at the current month.

function MonthSwitcher({
  label,
  canPrev,
  canNext,
  prevLabel,
  nextLabel,
  onPrev,
  onNext,
  direction,
}: {
  label: string;
  canPrev: boolean;
  canNext: boolean;
  prevLabel: string;
  nextLabel: string;
  onPrev: () => void;
  onNext: () => void;
  direction: number;
}) {
  const btnSx = (theme: Theme) => ({
    color: 'inherit',
    border: '1px solid',
    borderColor: 'rgba(255, 255, 255, 0.4)',
    transition: theme.transitions.create(['border-color', 'background-color', 'transform'], {
      duration: 180,
      easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
    }),
    '&:active': {
      transform: 'scale(0.97)',
      transitionDuration: '100ms',
    },
    '&.Mui-disabled': {
      color: 'rgba(255, 255, 255, 0.4)',
      borderColor: 'rgba(255, 255, 255, 0.16)',
    },
  });

  return (
    <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
      <IconButton
        size="small"
        disabled={!canPrev}
        aria-label={prevLabel}
        onClick={onPrev}
        sx={btnSx}
      >
        <ShareReportIcon name="alt-arrow-left" width={20} />
      </IconButton>
      <Typography
        variant="subtitle1"
        sx={{ minWidth: 148, textAlign: 'center', textTransform: 'capitalize' }}
      >
        <ShareReportSwap
          valueKey={label}
          direction={direction}
          sx={{ width: 1, justifyContent: 'center' }}
        >
          {label}
        </ShareReportSwap>
      </Typography>
      <IconButton
        size="small"
        disabled={!canNext}
        aria-label={nextLabel}
        onClick={onNext}
        sx={btnSx}
      >
        <ShareReportIcon name="alt-arrow-right" width={20} />
      </IconButton>
    </Stack>
  );
}

// ----------------------------------------------------------------------
// Plain-language digest above the accounting statement. Warga persona is
// finance-lay, mostly on a phone: one big balance,
// money-in vs money-out proportion bars, and "where money came from / went"
// category breakdowns (top-3 + Lainnya). Everything is derived from the four
// sections — no extra data. Tapping a bar scrolls to the matching table below.

function DigestCard({
  penerimaan,
  pengeluaran,
  saldoAkhir,
  onNavigate,
  sx,
}: {
  penerimaan: KeuanganSection;
  pengeluaran: KeuanganSection;
  saldoAkhir: number;
  onNavigate: (targetId: DetailTarget) => void;
  sx?: SxProps<Theme>;
}) {
  const { t } = useTranslate('share-report');

  // Metrik utama sebagai stat tile (meniru kartu ringkasan beranda): saldo wide +
  // uang masuk/keluar. Tetap ButtonBase agar tap men-scroll ke tabel detail.
  const tiles = [
    {
      key: 'saldo',
      color: 'primary' as const,
      icon: 'wad-of-money' as const,
      wide: true,
      label: t('keuangan.digest.saldoHero'),
      value: fRupiah(saldoAkhir),
      target: DETAIL_TARGETS.saldoAkhir,
    },
    {
      key: 'masuk',
      color: 'success' as const,
      icon: 'arrow-up' as const,
      wide: false,
      label: t('keuangan.ringkasan.masuk'),
      value: fRupiah(penerimaan.total),
      target: DETAIL_TARGETS.masuk,
    },
    {
      key: 'keluar',
      color: 'error' as const,
      icon: 'arrow-down' as const,
      wide: false,
      label: t('keuangan.ringkasan.keluar'),
      value: fRupiah(pengeluaran.total),
      target: DETAIL_TARGETS.keluar,
    },
  ];

  return (
    <Card
      component={m.div}
      data-share-report-motion="item"
      variants={shareReportMotionItemVariants}
      sx={[{ overflow: 'hidden' }, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'repeat(2, minmax(0, 1fr))',
            sm: 'minmax(0, 1.5fr) repeat(2, minmax(0, 1fr))',
          },
        }}
      >
        {tiles.map((tile, i) => (
          <ButtonBase
            key={tile.key}
            aria-label={t('keuangan.ringkasan.lihatDetail', { label: tile.label })}
            onClick={() => onNavigate(tile.target)}
            sx={(theme) => ({
              p: { xs: 1.5, md: 2 },
              gap: tile.wide ? 1.5 : 0.5,
              minWidth: 0,
              textAlign: 'left',
              flexDirection: tile.wide ? 'row' : 'column',
              alignItems: tile.wide ? 'center' : 'flex-start',
              justifyContent: 'flex-start',
              gridColumn: tile.wide ? { xs: '1 / -1', sm: 'auto' } : 'auto',
              borderColor: 'divider',
              borderStyle: 'dashed',
              borderWidth: 0,
              borderBottomWidth: tile.wide ? { xs: 1, sm: 0 } : 0,
              borderRightWidth: i === 1 ? { xs: 1, sm: 0 } : 0,
              borderLeftWidth: i === 0 ? 0 : { xs: 0, sm: 1 },
              transition: theme.transitions.create(['background-color', 'transform'], {
                duration: 180,
                easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
              }),
              '&:hover': { bgcolor: varAlpha(theme.vars.palette[tile.color].mainChannel, 0.06) },
              '&:active': {
                transform: 'scale(0.985)',
                transitionDuration: '100ms',
              },
              '&.Mui-focusVisible': {
                bgcolor: varAlpha(theme.vars.palette[tile.color].mainChannel, 0.1),
                outline: `2px solid ${theme.vars.palette[tile.color].main}`,
                outlineOffset: -2,
              },
            })}
          >
            {tile.wide ? (
              <>
                <Box
                  sx={(theme) => ({
                    width: 44,
                    height: 44,
                    flexShrink: 0,
                    display: 'flex',
                    borderRadius: '50%',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: `${tile.color}.main`,
                    bgcolor: varAlpha(theme.vars.palette[tile.color].mainChannel, 0.12),
                  })}
                >
                  <ShareReportIcon name={tile.icon} width={24} />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="caption" noWrap sx={{ color: 'text.secondary' }}>
                    {tile.label}
                  </Typography>
                  <Typography variant="h3" sx={{ color: 'primary.main', ...AMOUNT_SX }}>
                    {tile.value}
                  </Typography>
                </Box>
              </>
            ) : (
              <>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
                  <Box
                    sx={(theme) => ({
                      width: 24,
                      height: 24,
                      flexShrink: 0,
                      display: 'flex',
                      borderRadius: '50%',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: `${tile.color}.main`,
                      bgcolor: varAlpha(theme.vars.palette[tile.color].mainChannel, 0.12),
                    })}
                  >
                    <ShareReportIcon name={tile.icon} width={16} />
                  </Box>
                  <Typography variant="caption" noWrap sx={{ color: 'text.secondary' }}>
                    {tile.label}
                  </Typography>
                </Stack>
                <Typography variant="subtitle1" sx={{ color: 'text.primary', ...AMOUNT_SX }}>
                  {tile.value}
                </Typography>
              </>
            )}
          </ButtonBase>
        ))}
      </Box>
    </Card>
  );
}

// ----------------------------------------------------------------------
// Single balance card (opening or closing): one row per storage plus a
// total row. No table header, no mutation column — amounts as plain
// numbers with the "Rp" unit in the total label.

function SaldoCard({
  id,
  title,
  section,
}: {
  id?: DetailTarget;
  title: string;
  section: KeuanganSection;
}) {
  const { t } = useTranslate('share-report');

  return (
    <Card
      id={id}
      tabIndex={id ? -1 : undefined}
      component={m.div}
      data-share-report-motion="item"
      variants={shareReportMotionItemVariants}
      sx={{
        scrollMarginTop: 16,
        '&:focus-visible': {
          outline: '2px solid',
          outlineColor: 'primary.main',
          outlineOffset: 2,
        },
      }}
    >
      <Stack direction="row" sx={{ px: 2, py: 2, alignItems: 'center' }}>
        <Typography variant="subtitle1">{title}</Typography>
      </Stack>
      <Box sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableBody>
            {section.lines.map((line) => (
              <TableRow hover key={line.label}>
                <TableCell>
                  <Typography variant="body2">{line.label}</Typography>
                </TableCell>
                <TableCell align="right">
                  <Typography variant="body2" sx={AMOUNT_SX}>
                    {fRupiah(line.amount)}
                  </Typography>
                </TableCell>
              </TableRow>
            ))}
            <TableRow
              sx={(theme) => ({ bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, 0.08) })}
            >
              <TableCell>
                <Typography variant="subtitle2" sx={{ color: 'primary.main' }}>
                  {t('keuangan.saldoKas.total')}
                </Typography>
              </TableCell>
              <TableCell align="right">
                <Typography variant="subtitle2" sx={{ color: 'primary.main', ...AMOUNT_SX }}>
                  {fRupiah(section.total)}
                </Typography>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Box>
    </Card>
  );
}

// ----------------------------------------------------------------------

function SectionCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card
      component={m.div}
      data-share-report-motion="item"
      variants={shareReportMotionItemVariants}
    >
      <Stack direction="row" sx={{ px: 2, py: 2, alignItems: 'center' }}>
        <Typography variant="subtitle1">{title}</Typography>
      </Stack>
      <Box sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableBody>{children}</TableBody>
        </Table>
      </Box>
    </Card>
  );
}

function SubheaderRow({
  id,
  label,
  separated = false,
}: {
  id: DetailTarget;
  label: string;
  separated?: boolean;
}) {
  return (
    <TableRow
      id={id}
      tabIndex={-1}
      sx={{
        bgcolor: 'background.neutral',
        scrollMarginTop: 16,
        '&:focus-visible': {
          outline: '2px solid',
          outlineColor: 'primary.main',
          outlineOffset: -2,
        },
      }}
    >
      <TableCell
        colSpan={2}
        sx={{
          py: 1.25,
          ...(separated && {
            borderTop: '8px solid',
            borderTopColor: 'background.paper',
          }),
        }}
      >
        <Typography variant="subtitle2">{label}</Typography>
      </TableCell>
    </TableRow>
  );
}

function LineRows({
  line,
  depth = 0,
  negative = false,
}: {
  line: KeuanganLine;
  depth?: number;
  negative?: boolean;
}) {
  return (
    <>
      <TableRow hover>
        <TableCell sx={{ pl: 2 + depth * 2 }}>
          <Typography variant="body2">{line.label}</Typography>
        </TableCell>
        <TableCell align="right">
          <Typography variant="body2" sx={AMOUNT_SX}>
            {negative ? fRupiahSigned(line.amount, '-') : fRupiah(line.amount)}
          </Typography>
        </TableCell>
      </TableRow>
      {line.children.map((child) => (
        <LineRows key={child.label} line={child} depth={depth + 1} negative={negative} />
      ))}
    </>
  );
}

function PlainRow({
  label,
  amount,
  negative = false,
}: {
  label: string;
  amount: number;
  negative?: boolean;
}) {
  return (
    <TableRow hover>
      <TableCell>
        <Typography variant="body2">{label}</Typography>
      </TableCell>
      <TableCell align="right">
        <Typography variant="body2" sx={AMOUNT_SX}>
          {negative ? fRupiahSigned(amount, '-') : fRupiah(amount)}
        </Typography>
      </TableCell>
    </TableRow>
  );
}

function TotalRow({
  label,
  amount,
  negative = false,
}: {
  label: string;
  amount: number;
  negative?: boolean;
}) {
  return (
    <TableRow sx={(theme) => ({ bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, 0.08) })}>
      <TableCell>
        <Typography variant="subtitle2" sx={{ color: 'primary.main' }}>
          {label}
        </Typography>
      </TableCell>
      <TableCell align="right">
        <Typography variant="subtitle2" sx={{ color: 'primary.main', ...AMOUNT_SX }}>
          {negative ? fRupiahSigned(amount, '-') : fRupiah(amount)}
        </Typography>
      </TableCell>
    </TableRow>
  );
}

// ----------------------------------------------------------------------

const SKELETON_SECTIONS = [
  { rowCount: 4, cellCount: 2 },
  { rowCount: 14, cellCount: 2 },
  { rowCount: 4, cellCount: 2 },
];

function KeuanganSkeleton() {
  return (
    <Stack spacing={SHARE_CARD_SPACING}>
      <Card
        sx={{
          mt: SHARE_HERO_OVERLAP_MT,
          overflow: 'hidden',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'repeat(2, minmax(0, 1fr))',
              sm: 'minmax(0, 1.5fr) repeat(2, minmax(0, 1fr))',
            },
          }}
        >
          {[0, 1, 2].map((item) => (
            <Stack
              key={item}
              spacing={0.5}
              sx={{
                p: { xs: 1.5, md: 2 },
                minWidth: 0,
                gridColumn: item === 0 ? { xs: '1 / -1', sm: 'auto' } : 'auto',
              }}
            >
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
                <Skeleton variant="circular" width={24} height={24} />
                <Skeleton width="52%" height={16} />
              </Stack>
              <Skeleton width="70%" height={item === 0 ? 32 : 26} />
            </Stack>
          ))}
        </Box>
      </Card>

      {SKELETON_SECTIONS.map((section, index) => (
        <Card key={index}>
          <Stack direction="row" sx={{ px: 2, py: 2, alignItems: 'center' }}>
            <Skeleton width={200} height={22} />
          </Stack>
          <Table size="small">
            <TableBody>
              <TableSkeleton rowCount={section.rowCount} cellCount={section.cellCount} />
            </TableBody>
          </Table>
        </Card>
      ))}
    </Stack>
  );
}
