import type { ReactNode } from 'react';
import type { Theme, SxProps } from '@mui/material/styles';
import type { KeuanganLine, KeuanganSection } from '../types';
import type { ShareReportIconName } from '../components/share-report-icon';

import dayjs from 'dayjs';
import { m } from 'framer-motion';
import { varAlpha } from 'minimal-shared/utils';
import { useId, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Select from '@mui/material/Select';
import Divider from '@mui/material/Divider';
import Collapse from '@mui/material/Collapse';
import MenuItem from '@mui/material/MenuItem';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';

import { useTranslate } from 'src/locales';
import { fRupiah, fRupiahSigned } from 'src/shared/utils/format-number';

import { FitAmount } from '../components/fit-amount';
import { ShareReportIcon } from '../components/share-report-icon';
import { useShareRtIdentity } from '../hooks/use-share-rt-identity';
import { useShareLaporanKeuangan } from '../hooks/use-share-laporan-keuangan';
import { ShareReportSkeleton as Skeleton } from '../components/share-report-skeleton';
import {
  ShareReportMotionItem,
  shareReportMotionItemVariants,
} from '../components/share-report-motion';
import {
  shareRtHeading,
  SharePhotoHeader,
  SharePhotoShareAction,
} from '../components/share-photo-header';
import {
  StatTile,
  STAT_AMOUNT_SX,
  STAT_AMOUNT_LG_SX,
  STAT_TILE_ORNAMENT_SX,
} from '../components/stat-tile';
import {
  SHARE_ROW_PY,
  SHARE_CARD_PAD,
  ShareReportShell,
  SHARE_CARD_SPACING,
  ShareReportMessage,
  SHARE_HERO_CENTERED_CARD_MT,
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

type Props = {
  token: string | null;
  startMonth: string;
  /** Lower bound for the pager (local demo data); undefined = open-ended. */
  earliestMonth?: string;
  /** Exact selectable periods when the data source exposes a finite range. */
  availableMonths?: string[];
  isStandalone?: boolean;
};

const FALLBACK_YEAR_RANGE = 5;

function createMonthRange(from: string, to: string) {
  const months: string[] = [];
  let cursor = dayjs(`${from}-01`).startOf('month');
  const end = dayjs(`${to}-01`).startOf('month');

  while (!cursor.isAfter(end)) {
    months.push(cursor.format('YYYY-MM'));
    cursor = cursor.add(1, 'month');
  }

  return months;
}

function resolveSelectableMonth(requested: string, options: string[]) {
  if (options.includes(requested)) return requested;

  return [...options].reverse().find((option) => option <= requested) ?? options[0] ?? requested;
}

// "Program" = kategori teratas yang sudah dikirim BE di tiap baris penerimaan/
// pengeluaran (Iuran Kebersihan, Keamanan Lingkungan, dst) — bukan dimensi baru,
// jadi tidak perlu ubah kontrak BE. Filter tinggal pilih satu kategori itu.
function filterKeuanganSection(section: KeuanganSection, category: string): KeuanganSection {
  const line = section.lines.find((item) => item.label === category);
  return line ? { lines: [line], total: line.amount } : { lines: [], total: 0 };
}

// Segmen path yang merupakan rute statis (bukan slug RT).
// Digunakan handleBlockClick buat bedakan /:slug/... vs /laporan-keuangan tanpa slug.
const STATIC_SEGMENTS = new Set([
  'login',
  'beranda',
  'home',
  'warga',
  'peraturan',
  'laporan-keuangan',
  'laporan-tunggakan-iuran',
  'auth',
  'faqs',
]);

// ----------------------------------------------------------------------

export function LaporanKeuanganView({ token, startMonth, earliestMonth, availableMonths, isStandalone }: Props) {
  const { t } = useTranslate('share-report');
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  // Warga can page through months without a new share link (local state — no
  // URL churn). Next is capped at the current month; there is no future report.
  // Prev is open-ended unless earliestMonth bounds it (demo data range).
  const thisMonth = dayjs().format('YYYY-MM');
  const fallbackStart = dayjs(`${thisMonth}-01`)
    .subtract(FALLBACK_YEAR_RANGE - 1, 'year')
    .startOf('year')
    .format('YYYY-MM');
  const selectableMonths = availableMonths?.length
    ? availableMonths.filter((option) => option <= thisMonth).sort()
    : createMonthRange(
        earliestMonth && earliestMonth < fallbackStart ? earliestMonth : fallbackStart,
        thisMonth
      );
  const [month, setMonth] = useState(() => isStandalone ? startMonth : resolveSelectableMonth(startMonth, selectableMonths));

  const params = token ? { token, startMonth: month, isStandalone } : null;
  const { data, loading, error, refresh } = useShareLaporanKeuangan(params);

  // Hero memajang saldo kas RT saat ini — tidak ikut bulan yang dibuka. Kalau
  // yang dibuka memang bulan berjalan, pakai response yang sama supaya kasus
  // paling umum tidak jadi dua request kembar. Pada standalone mode, JWT
  // hanya valid untuk `startMonth`, jadi kita TIDAK BOLEH fetch bulan berjalan.
  const viewingCurrentMonth = month === thisMonth;
  const useCurrentMonth = !isStandalone && !viewingCurrentMonth;
  const currentParams = token && useCurrentMonth ? { token, startMonth: thisMonth } : null;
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

  const handleBlockClick = (blockCode: string) => {
    const firstSegment = pathname.split('/')[1] ?? '';
    const slug = firstSegment && !STATIC_SEGMENTS.has(firstSegment) ? firstSegment : null;
    const basePath = slug ? `/${slug}/laporan-tunggakan-iuran` : '/laporan-tunggakan-iuran';
    // Normalisasi: spasi -> dash supaya cocok dengan kode blok (mis. "Blok A1" -> "Blok-A1")
    const normalizedBlock = blockCode.trim().replace(/\s+/g, '-');
    // Preserve semua search param yang ada (termasuk token) lalu set/replace ?block=
    const blockParams = new URLSearchParams(search);
    blockParams.set('block', normalizedBlock);
    navigate(`${basePath}?${blockParams.toString()}`);
  };

  const monthLabel = dayjs(`${month}-01`).format('MMMM YYYY');
  // Pas ganti bulan, angka bulan lama tidak boleh nyangkut di bawah label bulan
  // baru — semua nominal jadi skeleton sampai response-nya datang.
  const busy = !data || loading;
  const ready = busy ? null : data;

  // Opsi program = union kategori penerimaan+pengeluaran bulan yang sedang
  // dibuka. Ganti bulan bisa bikin kategori lama hilang — daripada Select
  // nyangkut ke value yang sudah tidak ada di opsi, clamp balik ke 'all'
  // (pola sama seperti resolveSelectableMonth di atas untuk bulan).
  const programOptions = useMemo(() => {
    if (!ready) return [];
    const labels = new Set<string>();
    ready.penerimaan.lines.forEach((line) => labels.add(line.label));
    ready.pengeluaran.lines.forEach((line) => labels.add(line.label));
    return [...labels];
  }, [ready]);
  const [programRaw, setProgram] = useState('all');
  const program = programRaw === 'all' || programOptions.includes(programRaw) ? programRaw : 'all';
  const filteredReady = useMemo(() => {
    if (!ready || program === 'all') return ready;
    return {
      ...ready,
      penerimaan: filterKeuanganSection(ready.penerimaan, program),
      pengeluaran: filterKeuanganSection(ready.pengeluaran, program),
    };
  }, [ready, program]);

  // Hook dengan params null tidak pernah fetch dan `loading`-nya tetap true,
  // jadi flag-nya harus bercabang di viewingCurrentMonth — bukan currentLoading.
  const saldoNowSource = isStandalone ? data : (viewingCurrentMonth ? data : currentData);
  const saldoNow = saldoNowSource?.saldoAkhir.total;
  const saldoNowLoading = isStandalone ? busy : (viewingCurrentMonth ? busy : currentLoading || !currentData);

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
          label={isStandalone ? t('keuangan.saldoKas.akhir') : t('keuangan.saldo.now')}
          amount={saldoNow ?? 0}
          loading={saldoNowLoading}
        />

        <ArusKasCard
          data={filteredReady}
          loading={busy}
          onNavigate={scrollToDetail}
          monthSwitcher={
            <Stack direction="row" sx={{ gap: 0.75, width: 1, alignItems: 'center' }}>
              <ProgramSwitcher
                value={program}
                options={programOptions}
                label={t('keuangan.periodProgram')}
                onChange={setProgram}
              />
              {isStandalone ? (
                <Typography variant="subtitle2" sx={{ ml: 'auto', color: 'text.secondary' }}>
                  {monthLabel}
                </Typography>
              ) : (
                <MonthYearSwitcher
                  value={month}
                  options={selectableMonths}
                  monthLabel={t('keuangan.periodMonth')}
                  yearLabel={t('keuangan.periodYear')}
                  onChange={setMonth}
                />
              )}
            </Stack>
          }
        />

        <DetailCard
          id={DETAIL_TARGETS.masuk}
          title={t('keuangan.detail.pemasukanTitle')}
          section={filteredReady?.penerimaan ?? null}
          loading={busy}
          totalLabel={t('keuangan.sections.totalPenerimaan')}
          emptyDetail={t('keuangan.detail.emptyMasuk', { month: monthLabel })}
          onBlockClick={isStandalone ? undefined : handleBlockClick}
        />

        <DetailCard
          id={DETAIL_TARGETS.keluar}
          title={t('keuangan.detail.pengeluaranTitle')}
          section={filteredReady?.pengeluaran ?? null}
          loading={busy}
          totalLabel={t('keuangan.sections.totalPengeluaran')}
          emptyDetail={t('keuangan.detail.emptyKeluar', { month: monthLabel })}
          onBlockClick={isStandalone ? undefined : handleBlockClick}
        />
      </Stack>
    );
  };

  const { rt: rtIdentity, loading: identityLoading } = useShareRtIdentity(data?.rt, !!token && loading);
  const heading = shareRtHeading(rtIdentity);
  const hero = (
    <SharePhotoHeader
      {...heading}
      image={rtIdentity?.bannerUrl}
      loading={identityLoading}
      action={
        !isStandalone && (
          <SharePhotoShareAction
            rtName={rtIdentity?.name ?? heading.title}
            shareTitle={rtIdentity?.housingName ?? undefined}
            filename={`${t('keuangan.title')} - ${heading.title}`}
          />
        )
      }
    />
  );

  return (
    <ShareReportShell
      title={t('keuangan.title')}
      hero={hero}
      contentReady={!token || !loading || !!data}
      nav={!isStandalone}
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
      sx={{
        overflow: 'hidden',
        mt: SHARE_HERO_CENTERED_CARD_MT,
        position: 'relative',
        zIndex: 1,
      }}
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
  const visibleSaldoAwalLines = data?.saldoAwal.lines.filter(isVisibleBalanceLine);
  const visibleSaldoAkhirLines = data?.saldoAkhir.lines.filter(isVisibleBalanceLine);

  return (
    <Card
      component={m.div}
      data-share-report-motion="item"
      variants={shareReportMotionItemVariants}
    >
      <Stack sx={{ p: SHARE_CARD_PAD, gap: 1.25 }}>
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
          lines={visibleSaldoAwalLines}
          loading={loading}
        />
        <LedgerRow
          strong
          label={t('keuangan.saldoKas.akhir')}
          amount={data?.saldoAkhir.total ?? 0}
          lines={visibleSaldoAkhirLines}
          loading={loading}
        />
      </Stack>
    </Card>
  );
}

function isVisibleBalanceLine(line: KeuanganLine) {
  return line.label.trim().toLocaleLowerCase() !== 'bank bca';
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
  onBlockClick,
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
  onBlockClick?: (blockCode: string) => void;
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
        <Typography
          variant={variant}
          sx={{
            color: total ? 'primary.main' : 'text.primary',
            // Baris Arus Kas (strong) memakai subtitle2 demi ukuran/layout yang
            // konsisten, tapi beratnya dibuat normal (500) — subtitle2 default
            // 600 terkesan terlalu tebal untuk label ringkasan. `total` (baris
            // total section) sengaja tidak disentuh.
            fontWeight: strong ? 500 : undefined,
          }}
        >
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
          sx={{
            color: total ? 'primary.main' : TONE_COLOR[tone],
            fontWeight: strong ? 500 : undefined,
            ...AMOUNT_SX,
          }}
        >
          {format(amount)}
        </Typography>
      )}
    </Stack>
  );

  const isClickable = !expandable && !!onBlockClick;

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
      ) : isClickable ? (
        <ButtonBase
          onClick={() => onBlockClick!(label)}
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
                onBlockClick={onBlockClick}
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
  onBlockClick,
}: {
  id: DetailTarget;
  title: string;
  section: KeuanganSection | null;
  loading: boolean;
  totalLabel: string;
  emptyDetail: string;
  format?: (value: number) => string;
  onBlockClick?: (blockCode: string) => void;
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
              onBlockClick={onBlockClick}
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
// Dropdown kategori ("program") transaksi. Tampil di kedua mode (paged/BE)
// karena kategorinya datang dari data laporan itu sendiri, bukan dari pager
// bulan. Disembunyikan saat print — hasil cetak sudah ikut kefilter lewat
// data yang dikirim ke kartunya.

function ProgramSwitcher({
  value,
  options,
  label,
  onChange,
}: {
  value: string;
  options: string[];
  label: string;
  onChange: (value: string) => void;
}) {
  const { t } = useTranslate('share-report');

  return (
    <Select
      size="small"
      value={value}
      inputProps={{ 'aria-label': label }}
      onChange={(event) => onChange(event.target.value)}
      sx={{
        fontSize: '6px',
        bgcolor: 'background.paper',
        '& .MuiSelect-select': { py: 0.375, pl: '6px !important', pr: '16px !important' },
        '& .MuiSelect-icon': { fontSize: '8px', right: 2 },
        flex: '0 1 50%',
        minWidth: 0,
        '@media print': { display: 'none' },
      }}
    >
      <MenuItem value="all" sx={{ fontSize: '14px' }}>
        {t('keuangan.allProgram')}
      </MenuItem>
      {options.map((option) => (
        <MenuItem key={option} value={option} sx={{ fontSize: '14px' }}>
          {option}
        </MenuItem>
      ))}
    </Select>
  );
}

// ----------------------------------------------------------------------
// Dropdown bulan dan tahun duduk di header kartu Arus Kas. Saat print, kontrol
// diganti label periode biasa agar hasil PDF tetap bersih.

function MonthYearSwitcher({
  value,
  options,
  monthLabel,
  yearLabel,
  onChange,
}: {
  value: string;
  options: string[];
  monthLabel: string;
  yearLabel: string;
  onChange: (value: string) => void;
}) {
  const selectedYear = value.slice(0, 4);
  const selectedMonth = value.slice(5);
  const years = [...new Set(options.map((option) => option.slice(0, 4)))].sort().reverse();
  const months = options.filter((option) => option.startsWith(`${selectedYear}-`));

  const selectYear = (nextYear: string) => {
    const sameMonth = `${nextYear}-${selectedMonth}`;
    if (options.includes(sameMonth)) {
      onChange(sameMonth);
      return;
    }

    const targetMonths = options.filter((option) => option.startsWith(`${nextYear}-`));
    const nearestMonth =
      [...targetMonths].reverse().find((option) => option.slice(5) <= selectedMonth) ??
      targetMonths[0];
    if (nearestMonth) onChange(nearestMonth);
  };

  const selectSx = {
    fontSize: '6px',
    bgcolor: 'background.paper',
    '& .MuiSelect-select': { py: 0.375, pl: '6px !important', pr: '16px !important' },
    '& .MuiSelect-icon': { fontSize: '8px', right: 2 },
    minWidth: 0,
    '@media print': { display: 'none' },
  } as const;

  return (
    <>
      <Select
        size="small"
        value={selectedMonth}
        inputProps={{ 'aria-label': monthLabel }}
        onChange={(event) => onChange(`${selectedYear}-${event.target.value}`)}
        sx={{ ...selectSx, flex: '0 1 30%', textTransform: 'capitalize' }}
      >
        {months.map((option) => (
          <MenuItem
            key={option}
            value={option.slice(5)}
            sx={{ fontSize: '14px', textTransform: 'capitalize' }}
          >
            {dayjs(`${option}-01`).format('MMMM')}
          </MenuItem>
        ))}
      </Select>
      <Select
        size="small"
        value={selectedYear}
        inputProps={{ 'aria-label': yearLabel }}
        onChange={(event) => selectYear(event.target.value)}
        sx={{ ...selectSx, flex: '0 1 20%' }}
      >
        {years.map((year) => (
          <MenuItem key={year} value={year} sx={{ fontSize: '14px' }}>
            {year}
          </MenuItem>
        ))}
      </Select>
      <Typography
        variant="caption"
        sx={{
          display: 'none',
          textTransform: 'capitalize',
          '@media print': { display: 'block' },
        }}
      >
        {dayjs(`${value}-01`).format('MMMM YYYY')}
      </Typography>
    </>
  );
}
