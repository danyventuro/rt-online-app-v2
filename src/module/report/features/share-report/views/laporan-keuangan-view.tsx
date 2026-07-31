import type { ReactNode } from 'react';
import type { Theme, SxProps } from '@mui/material/styles';
import type { KeuanganLine, KeuanganSection } from '../types';
import type { ShareReportIconName } from '../components/share-report-icon';

import dayjs from 'dayjs';
import { m } from 'framer-motion';
import { useId, useState } from 'react';
import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Collapse from '@mui/material/Collapse';
import IconButton from '@mui/material/IconButton';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';

import { useTranslate } from 'src/locales';
import { fRupiah, fRupiahSigned } from 'src/shared/utils/format-number';

import { FitAmount } from '../components/fit-amount';
import { ShareReportIcon } from '../components/share-report-icon';
import { useShareLaporanKeuangan } from '../hooks/use-share-laporan-keuangan';
import { ShareReportSkeleton as Skeleton } from '../components/share-report-skeleton';
import {
  shareRtHeading,
  SharePhotoHeader,
  SharePhotoDownloadAction,
} from '../components/share-photo-header';
import {
  StatTile,
  STAT_AMOUNT_SX,
  STAT_AMOUNT_LG_SX,
  STAT_TILE_ORNAMENT_SX,
} from '../components/stat-tile';
import {
  ShareReportSwap,
  ShareReportMotionItem,
  shareReportMotionItemVariants,
} from '../components/share-report-motion';
import {
  SHARE_ROW_PY,
  SHARE_CARD_PAD,
  ShareReportShell,
  SHARE_CARD_SPACING,
  ShareReportMessage,
  SHARE_HERO_OVERLAP_MT,
} from '../components/share-report-shell';

// ----------------------------------------------------------------------
// Public financial report ("laporan keuangan"). Warga persona is finance-lay
// and reads on a phone, so the page tells the cash story once, in reading
// order: satu saldo besar → satu kartu rekap (masuk | keluar, lalu kenaikan /
// saldo awal / saldo akhir) → dua kartu rincian. Semua diturunkan dari empat
// section yang sudah ada — tidak ada data tambahan.

const AMOUNT_SX = {
  flexShrink: 0,
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums',
} as const;

// ponytail: AMOUNT_SX tinggal dipakai LedgerRow — stat tile-nya sudah pindah ke
// STAT_AMOUNT_SX di components/stat-tile.tsx.

const DETAIL_TARGETS = {
  masuk: 'detail-penerimaan',
  keluar: 'detail-pengeluaran',
} as const;

type DetailTarget = (typeof DETAIL_TARGETS)[keyof typeof DETAIL_TARGETS];

type Tone = 'default' | 'primary' | 'success' | 'error';

const TONE_COLOR: Record<Tone, string> = {
  default: 'text.primary',
  primary: 'primary.main',
  success: 'success.main',
  error: 'error.main',
};

const fRupiahNegative = (value: number) => fRupiahSigned(value, '-');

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

  // Hero memajang saldo kas RT saat ini — tidak ikut bulan yang dibuka. Kalau
  // yang dibuka memang bulan berjalan, pakai response yang sama supaya kasus
  // paling umum tidak jadi dua request kembar.
  const viewingCurrentMonth = month === thisMonth;
  const currentParams = token && !viewingCurrentMonth ? { token, startMonth: thisMonth } : null;
  const { data: currentData, loading: currentLoading } = useShareLaporanKeuangan(currentParams);

  const scrollToDetail = (targetId: DetailTarget) => {
    const target = document.getElementById(targetId);
    if (!target) return;

    target.scrollIntoView({
      block: 'start',
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
    target.focus({ preventScroll: true });
  };

  const monthLabel = dayjs(`${month}-01`).format('MMMM YYYY');
  // Pas ganti bulan, angka bulan lama tidak boleh nyangkut di bawah label bulan
  // baru — semua nominal jadi skeleton sampai response-nya datang.
  const busy = !data || loading;
  const ready = busy ? null : data;

  // Hook dengan params null tidak pernah fetch dan `loading`-nya tetap true,
  // jadi flag-nya harus bercabang di viewingCurrentMonth — bukan currentLoading.
  const saldoNow = (viewingCurrentMonth ? data : currentData)?.saldoAkhir.total;
  const saldoNowLoading = viewingCurrentMonth ? busy : currentLoading || !currentData;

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

    return (
      <Stack spacing={SHARE_CARD_SPACING} aria-busy={busy}>
        <SaldoDigest
          label={t('keuangan.saldo.now')}
          amount={saldoNow ?? 0}
          loading={saldoNowLoading}
        />

        <ArusKasCard
          data={ready}
          loading={busy}
          onNavigate={scrollToDetail}
          monthSwitcher={
            <MonthSwitcher
              label={monthLabel}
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

        <DetailCard
          id={DETAIL_TARGETS.masuk}
          title={t('keuangan.detail.pemasukanTitle')}
          section={ready?.penerimaan ?? null}
          loading={busy}
          totalLabel={t('keuangan.sections.totalPenerimaan')}
          emptyDetail={t('keuangan.detail.emptyMasuk', { month: monthLabel })}
        />

        <DetailCard
          id={DETAIL_TARGETS.keluar}
          title={t('keuangan.detail.pengeluaranTitle')}
          section={ready?.pengeluaran ?? null}
          loading={busy}
          format={fRupiahNegative}
          totalLabel={t('keuangan.sections.totalPengeluaran')}
          emptyDetail={t('keuangan.detail.emptyKeluar', { month: monthLabel })}
        />
      </Stack>
    );
  };

  const heading = shareRtHeading(data?.rt);
  const hero = (
    <SharePhotoHeader
      {...heading}
      action={
        <SharePhotoDownloadAction
          label={t('shell.download')}
          filename={`${t('keuangan.title')} - ${heading.title}`}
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
// Satu stat tile nominal, ditarik naik menimpa banner — bentuknya sama persis
// dengan mini dashboard Beranda dan TunggakanDigest. Angkanya saldo kas RT saat
// ini, jadi tidak ikut bulan yang sedang dibuka. Tidak clickable: halaman
// tujuannya ya halaman ini sendiri.

function SaldoDigest({
  label,
  amount,
  loading,
}: {
  label: string;
  amount: number;
  loading: boolean;
}) {
  return (
    <Card
      component={m.div}
      data-share-report-motion="item"
      variants={shareReportMotionItemVariants}
      sx={{ overflow: 'hidden', mt: SHARE_HERO_OVERLAP_MT, position: 'relative', zIndex: 1 }}
    >
      <StatTile label={label} sx={STAT_TILE_ORNAMENT_SX}>
        {loading ? (
          <Skeleton width="78%" height={40} />
        ) : (
          <FitAmount value={amount} variant="h2" sx={STAT_AMOUNT_LG_SX} />
        )}
      </StatTile>
    </Card>
  );
}

// ----------------------------------------------------------------------
// Kartu rekap: uang masuk vs keluar di atas, lalu selisihnya dan saldo awal →
// akhir. Rincian per tempat simpan (Kas Tunai / Bank / QRIS) tidak dibuang,
// cuma turun jadi disclosure di baris saldonya masing-masing.

function ArusKasCard({
  data,
  loading,
  onNavigate,
  monthSwitcher,
}: {
  data: {
    saldoAwal: KeuanganSection;
    penerimaan: KeuanganSection;
    pengeluaran: KeuanganSection;
    saldoAkhir: KeuanganSection;
  } | null;
  loading: boolean;
  onNavigate: (targetId: DetailTarget) => void;
  monthSwitcher: ReactNode;
}) {
  const { t } = useTranslate('share-report');

  const kenaikan = data ? data.penerimaan.total - data.pengeluaran.total : 0;
  const naik = kenaikan >= 0;

  return (
    <Card
      component={m.div}
      data-share-report-motion="item"
      variants={shareReportMotionItemVariants}
    >
      <Stack
        direction="row"
        sx={{ p: SHARE_CARD_PAD, gap: 1.5, alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Typography variant="subtitle1">{t('keuangan.arusKas.title')}</Typography>
        {monthSwitcher}
      </Stack>

      <Divider />

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
        <FlowTile
          icon="arrow-up"
          tone="success"
          label={t('keuangan.ringkasan.masuk')}
          amount={data?.penerimaan.total ?? 0}
          loading={loading}
          onClick={() => onNavigate(DETAIL_TARGETS.masuk)}
        />
        <FlowTile
          icon="arrow-down"
          tone="error"
          label={t('keuangan.ringkasan.keluar')}
          amount={data?.pengeluaran.total ?? 0}
          loading={loading}
          onClick={() => onNavigate(DETAIL_TARGETS.keluar)}
          sx={{ borderLeft: '1px dashed', borderLeftColor: 'divider' }}
        />
      </Box>

      <Divider />

      <Stack divider={<Divider />}>
        <LedgerRow
          strong
          label={naik ? t('keuangan.arusKas.kenaikan') : t('keuangan.arusKas.penurunan')}
          amount={kenaikan}
          loading={loading}
          tone={naik ? 'success' : 'error'}
          format={(value) => fRupiahSigned(value, value < 0 ? '-' : '+')}
        />
        <LedgerRow
          strong
          label={t('keuangan.saldoKas.awal')}
          amount={data?.saldoAwal.total ?? 0}
          lines={data?.saldoAwal.lines}
          loading={loading}
        />
        <LedgerRow
          strong
          label={t('keuangan.saldoKas.akhir')}
          amount={data?.saldoAkhir.total ?? 0}
          lines={data?.saldoAkhir.lines}
          loading={loading}
          tone="primary"
        />
      </Stack>
    </Card>
  );
}

function FlowTile({
  icon,
  tone,
  label,
  amount,
  loading,
  onClick,
  sx,
}: {
  icon: ShareReportIconName;
  tone: 'success' | 'error';
  label: string;
  amount: number;
  loading: boolean;
  onClick: () => void;
  sx?: SxProps<Theme>;
}) {
  const { t } = useTranslate('share-report');

  return (
    <StatTile
      component={ButtonBase}
      aria-label={t('keuangan.ringkasan.lihatDetail', { label })}
      onClick={onClick}
      icon={icon}
      color={tone}
      center
      label={label}
      labelColor="text.secondary"
      sx={[
        (theme) => ({
          transition: theme.transitions.create(['background-color', 'transform'], {
            duration: 180,
            easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
          }),
          '&:hover': { bgcolor: varAlpha(theme.vars.palette[tone].mainChannel, 0.06) },
          '&:active': { transform: 'scale(0.985)', transitionDuration: '100ms' },
          '&.Mui-focusVisible': {
            bgcolor: varAlpha(theme.vars.palette[tone].mainChannel, 0.1),
            outline: `2px solid ${theme.vars.palette[tone].main}`,
            outlineOffset: -2,
          },
        }),
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {loading ? (
        <Skeleton width="70%" height={26} sx={{ mx: 'auto' }} />
      ) : (
        <FitAmount value={amount} sx={{ typography: 'subtitle1', ...STAT_AMOUNT_SX }} />
      )}
    </StatTile>
  );
}

// ----------------------------------------------------------------------
// Satu primitive baris untuk semua tabel: label kiri, nominal kanan, dan —
// kalau punya `lines` — jadi tombol disclosure yang membuka anak-anaknya.
// Rekursif, jadi kedalaman berapa pun ikut jalan.

function LedgerRow({
  label,
  amount,
  lines,
  depth = 0,
  strong = false,
  total = false,
  tone = 'default',
  loading = false,
  format = fRupiah,
}: {
  label: string;
  amount: number;
  lines?: KeuanganLine[];
  depth?: number;
  strong?: boolean;
  total?: boolean;
  tone?: Tone;
  loading?: boolean;
  format?: (value: number) => string;
}) {
  const panelId = useId();
  const [open, setOpen] = useState(false);

  const expandable = !loading && !!lines?.length;
  const variant = strong || total ? 'subtitle2' : 'body2';

  const row = (
    <Stack
      direction="row"
      sx={{
        py: SHARE_ROW_PY,
        gap: 2,
        pr: SHARE_CARD_PAD,
        width: 1,
        // Indentasi anak menumpuk di atas padding kartu yang responsif.
        pl: { xs: SHARE_CARD_PAD.xs + depth * 1.5, sm: SHARE_CARD_PAD.sm + depth * 1.5 },
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <Stack direction="row" sx={{ gap: 0.5, minWidth: 0, alignItems: 'center' }}>
        <Typography variant={variant} sx={{ color: total ? 'primary.main' : 'text.primary' }}>
          {label}
        </Typography>
        {/* Idiom disclosure standar: chevron kanan = tertutup, ke bawah = terbuka. */}
        {expandable ? (
          <ShareReportIcon
            name="alt-arrow-right"
            width={16}
            sx={(theme) => ({
              flexShrink: 0,
              displayPrint: 'none',
              color: 'text.secondary',
              transform: open ? 'rotate(90deg)' : 'none',
              transition: theme.transitions.create('transform', { duration: 180 }),
            })}
          />
        ) : null}
      </Stack>
      {loading ? (
        <Skeleton width={104} height={18} />
      ) : (
        <Typography
          variant={variant}
          sx={{ color: total ? 'primary.main' : TONE_COLOR[tone], ...AMOUNT_SX }}
        >
          {format(amount)}
        </Typography>
      )}
    </Stack>
  );

  return (
    <Box
      sx={
        total
          ? (theme) => ({ bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, 0.08) })
          : undefined
      }
    >
      {expandable ? (
        <ButtonBase
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          sx={{
            width: 1,
            textAlign: 'left',
            '&:hover': { bgcolor: 'action.hover' },
            '&.Mui-focusVisible': {
              outline: '2px solid',
              outlineColor: 'primary.main',
              outlineOffset: -2,
            },
          }}
        >
          {row}
        </ButtonBase>
      ) : (
        row
      )}

      {/* keepMounted (tanpa unmountOnExit) supaya rincian tetap ada di DOM dan
          ikut tercetak — aturan print-nya ada di ShareReportShell. */}
      {lines?.length ? (
        <Collapse in={open} id={panelId}>
          <Stack divider={<Divider />} sx={{ bgcolor: 'background.neutral' }}>
            {lines.map((child) => (
              <LedgerRow
                key={child.label}
                label={child.label}
                amount={child.amount}
                lines={child.children}
                depth={depth + 1}
                format={format}
              />
            ))}
          </Stack>
        </Collapse>
      ) : null}
    </Box>
  );
}

// ----------------------------------------------------------------------
// Rincian per kategori. Anchor scroll dari FlowTile mendarat di sini.

const DETAIL_SKELETON_ROWS = [0, 1, 2, 3, 4];

function DetailCard({
  id,
  title,
  section,
  loading,
  totalLabel,
  emptyDetail,
  format = fRupiah,
}: {
  id: DetailTarget;
  title: string;
  section: KeuanganSection | null;
  loading: boolean;
  totalLabel: string;
  emptyDetail: string;
  format?: (value: number) => string;
}) {
  const { t } = useTranslate('share-report');

  const renderContent = () => {
    if (loading || !section) {
      return (
        <Stack divider={<Divider />}>
          {DETAIL_SKELETON_ROWS.map((row) => (
            <Stack
              key={row}
              direction="row"
              sx={{ px: SHARE_CARD_PAD, py: SHARE_ROW_PY, gap: 2, justifyContent: 'space-between' }}
            >
              <Skeleton width="42%" height={18} />
              <Skeleton width={112} height={18} />
            </Stack>
          ))}
        </Stack>
      );
    }

    if (!section.lines.length) {
      return (
        <ShareReportMessage
          bare
          color="info"
          icon="info-circle"
          title={t('keuangan.detail.emptyTitle')}
          detail={emptyDetail}
        />
      );
    }

    return (
      <>
        <Stack divider={<Divider />}>
          {section.lines.map((line) => (
            <LedgerRow
              key={line.label}
              label={line.label}
              amount={line.amount}
              lines={line.children}
              format={format}
            />
          ))}
        </Stack>
        <Divider />
        <LedgerRow total label={totalLabel} amount={section.total} format={format} />
      </>
    );
  };

  return (
    <Card
      id={id}
      tabIndex={-1}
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
      <Stack direction="row" sx={{ p: SHARE_CARD_PAD, alignItems: 'center' }}>
        <Typography variant="subtitle1">{title}</Typography>
      </Stack>
      <Divider />
      {renderContent()}
    </Card>
  );
}

// ----------------------------------------------------------------------
// Month pager, duduk di header kartu Arus Kas. Prev dibatasi canPrev (rentang
// data); next berhenti di bulan berjalan. Chevron disembunyikan saat print —
// labelnya sendiri yang membawa periode ke PDF.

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
    color: 'text.primary',
    border: '1px solid',
    borderColor: 'divider',
    bgcolor: 'background.paper',
    transition: theme.transitions.create(['border-color', 'background-color', 'transform'], {
      duration: 180,
      easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
    }),
    '&:hover': {
      bgcolor: 'background.neutral',
    },
    '&:active': {
      transform: 'scale(0.97)',
      transitionDuration: '100ms',
    },
    '&.Mui-disabled': {
      color: 'text.disabled',
      borderColor: 'divider',
      bgcolor: 'transparent',
    },
    '@media print': { display: 'none' },
  });

  return (
    <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flexShrink: 0 }}>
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
        sx={{
          minWidth: { xs: 96, sm: 148 },
          textAlign: 'center',
          typography: { xs: 'body2', sm: 'subtitle1' },
          textTransform: 'capitalize',
        }}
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
