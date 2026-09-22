import type { ShareRt, KeuanganTrendPoint } from '../types';

import dayjs from 'dayjs';
import { varAlpha } from 'minimal-shared/utils';
import { m, useReducedMotion } from 'framer-motion';
import { useRef, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import { useTheme } from '@mui/material/styles';
import ButtonBase from '@mui/material/ButtonBase';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import { LineChart } from '@mui/x-charts/LineChart';
import ToggleButton from '@mui/material/ToggleButton';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';
import { useParams, usePathname, useSearchParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { fRupiah, fNumberID, fRupiahCompact } from 'src/shared/utils/format-number';

import { berandaSummary } from '../data/beranda';
import { getLaporanKeuanganTrend } from '../api';
import { FitAmount } from '../components/fit-amount';
import { shareQueryString } from '../utils/share-query';
import { useShareToken } from '../hooks/use-share-token';
import { useShareTunggakan } from '../hooks/use-share-tunggakan';
import { useSharePeraturan } from '../hooks/use-share-peraturan';
import { useShareRtProfile } from '../hooks/use-share-rt-profile';
import { ShareReportIcon } from '../components/share-report-icon';
import { useShareInfoWarga } from '../hooks/use-share-info-warga';
import { useShareRtIdentity } from '../hooks/use-share-rt-identity';
import { useShareLaporanKeuangan } from '../hooks/use-share-laporan-keuangan';
import { shareReportMotionItemVariants } from '../components/share-report-motion';
import { ShareReportSkeleton as Skeleton } from '../components/share-report-skeleton';
import { setActiveRt, isShareUnlocked, useActiveShareSlug } from '../hooks/use-active-rt';
import {
  shareRtHeading,
  SharePhotoHeader,
  SharePhotoShareAction,
} from '../components/share-photo-header';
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
  ShareReportMessage,
} from '../components/share-report-shell';

// ----------------------------------------------------------------------

// Warna kategori chart dipisah dari palet semantik (success/error) — biru &
// oranye kontras lebih baik berdampingan dan konsisten di light/dark mode.
const CHART_COLOR_PEMASUKAN = '#4C6FFF';
const CHART_COLOR_PENGELUARAN = '#F5A524';

const CHART_SERIES = [
  { key: 'pemasukan', color: CHART_COLOR_PEMASUKAN },
  { key: 'pengeluaran', color: CHART_COLOR_PENGELUARAN },
] as const;

const TREND_RANGE_MONTHS = { '3m': 3, '12m': 12 } as const;

type TrendRange = keyof typeof TREND_RANGE_MONTHS;

const MIN_Y_AXIS_STEP = 5_000_000;
const NICE_STEP_FACTORS = [1, 2, 5, 10];

// Step dipilih supaya selalu ~4-5 baris grid, apa pun skala nominalnya (data
// nyata dari BE beda urutan besaran per RT) — bukan angka tetap seperti dulu
// saat datanya masih statis dan skalanya sudah diketahui.
function buildYAxisTicks(maxValue: number) {
  const rawStep = Math.max(maxValue, 1) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  const niceFactor = NICE_STEP_FACTORS.find((factor) => factor >= normalized) ?? 10;
  const step = Math.max(MIN_Y_AXIS_STEP, niceFactor * magnitude);

  const niceMax = Math.max(step, Math.ceil(maxValue / step) * step);
  const ticks: number[] = [];
  for (let tick = 0; tick <= niceMax; tick += step) ticks.push(tick);
  return ticks;
}

export function ShareHomeView() {
  const { t } = useTranslate('share-report');
  const theme = useTheme();
  const shouldReduceMotion = useReducedMotion();

  const [selectedInfo, setSelectedInfo] = useState<any>(null);

  const searchParams = useSearchParams();
  const pathname = usePathname();
  // Param yang cuma berlaku di halaman asal (`block`) dibuang agar tidak nyantol
  // di link ke halaman lain (mis. peraturan tetap membawa ?block=Blok-E).
  const query = shareQueryString(searchParams);
  // Link antar halaman dinamis membawa slug RT aktif (:slug/...) — konsisten
  // dengan bottom nav; tanpa slug (sesi token/slug belum ada) jatuh ke rute
  // polos yang tetap terdaftar.
  const activeSlug = useActiveShareSlug();
  const saldoHref = `${activeSlug ? paths.share.bySlug.laporanKeuangan(activeSlug) : paths.share.laporanKeuangan}${query ? `?${query}` : ''}`;

  // /:slug/beranda: resolve which RT lewat slug, bukan token. Saldo/warga
  // cuma ada kalau RT itu beneran tersambung sheet Google (slugProfile.hasSheet)
  // — RT profil-only (dibuat lewat app admin mobile, belum dikasih sheet) dapat
  // placeholder, bukan data kosong/nyasar.
  const { slug } = useParams();
  const isSlugMode = !!slug;
  const {
    data: slugProfile,
    loading: slugProfileLoading,
    error: slugProfileError,
    refresh: refreshSlugProfile,
  } = useShareRtProfile(slug ?? null);
  const slugResolved = !isSlugMode || !slugProfileLoading;
  // Beranda /:slug memang publik (link-nya disebar bebas), tapi kartu saldo,
  // grafik, dan jumlah warga itu isi laporan keuangan — sama persis dengan
  // halaman ber-gate. Dulu ia ditarik pakai sheetId dari by-slug, jadi seluruh
  // ringkasan keuangan RT terbaca tanpa password sama sekali. Sekarang butuh
  // sesi gate untuk SLUG INI; tanpa itu kartunya diganti ajakan login.
  const unlockedForSlug = isShareUnlocked(slug ?? null);
  const rtHasSheet = !isSlugMode || !!slugProfile?.hasSheet;
  const financialsAvailable = rtHasSheet && (!isSlugMode || unlockedForSlug);
  const financialsReady = slugResolved && financialsAvailable;

  // Landing here directly (bookmark, dibagikan lewat WA) tanpa lewat gate
  // password — tetap catat RT-nya sebagai RT aktif sesi ini, supaya bottom
  // nav & halaman lain (laporan-keuangan dkk) tahu RT mana yang lagi dibuka.
  useEffect(() => {
    if (slugProfile) setActiveRt(slugProfile);
  }, [slugProfile]);

  // Kredensialnya sama untuk jalur ber-slug maupun tidak: JWT sesi gate (atau
  // `?token=` legacy). Tidak lagi slugProfile.sheetId — sheetId sudah tidak
  // dibagikan ke klien yang belum login, dan justru dari situ ringkasan
  // keuangan RT mana pun bisa dibaca bermodal slug.
  const token = useShareToken();
  const thisMonth = dayjs().format('YYYY-MM');
  // Saldo Kas RT = saldo akhir BULAN PALING AKHIR. Tanpa start_month, BE ambil
  // snapshot bulanan terakhir (max periode) — bukan bulan berjalan / periode
  // yang kebetulan tampil di sheet.
  const keuanganParams = financialsReady && token ? { token } : null;
  const { data: keuangan, loading, error, refresh } = useShareLaporanKeuangan(keuanganParams);
  const chartMonth = dayjs(`${keuangan?.period ?? thisMonth}-01`);
  const saldoLoading = loading && !keuangan;

  // Warga directory pakai laporan tunggakan (bukan laporan keuangan) — jumlah
  // warga dihitung sama seperti ShareWargaView: total item di semua blok.
  // Fetch paralel dengan stagger 200ms: dua share endpoint BE yang dipanggil
  // bersamaan pernah saling menggantung (concurrent Google Sheets read tanpa
  // cache Redis di lokal), jadi tunggakan ditunda sedikit agar tidak tabrakan.
  const tunggakanReadyRef = useRef(false);
  const [tunggakanReady, setTunggakanReady] = useState(false);
  useEffect(() => {
    if (financialsReady && token) {
      if (tunggakanReadyRef.current) {
        setTunggakanReady(true);
        return undefined;
      }
      tunggakanReadyRef.current = true;
      const timer = setTimeout(() => setTunggakanReady(true), 200);
      return () => {
        clearTimeout(timer);
      };
    }
    tunggakanReadyRef.current = false;
    setTunggakanReady(false);
    return undefined;
  }, [financialsReady, token]);
  const tunggakanParams = tunggakanReady && token ? { token } : null;
  const { data: tunggakan, loading: wargaLoading } = useShareTunggakan(tunggakanParams);
  const wargaTotal = tunggakan?.bloks.reduce((sum, b) => sum + b.items.length, 0) ?? 0;

  // Peraturan warga: endpoint publik sendiri, tapi tetap di-scope per RT lewat
  // share_token yang sama dengan kartu saldo & grafik — tanpa itu BE membalas
  // peraturan RT utama, bukan RT yang sedang dibuka.
  // Guard `financialsReady` sama dengan kartu saldo & warga di atas: RT
  // profil-only (belum disambung sheet) dan slug yang masih di-resolve tidak
  // memicu fetch, jadi kartunya tidak berkedip ke empty state dulu.
  // Peraturan tidak ikut digembok: isinya memang dokumen publik RT, dan
  // scope-nya slug (bukan sheetId), jadi tidak ada yang bocor lintas-RT.
  const { data: peraturanList, loading: peraturanLoading } = useSharePeraturan(
    slugResolved && rtHasSheet ? token : null,
    // activeSlug, bukan `slug` mentah: rute tanpa segmen :slug (/beranda, /)
    // tetap punya RT dari sesi login, dan tanpa scope BE jatuh ke RT#1.
    activeSlug
  );

  const { data: infoWargaList, loading: infoWargaLoading, error: infoWargaError } = useShareInfoWarga(
    slugResolved && rtHasSheet ? token : null,
    activeSlug
  );

  const isAppView = activeSlug !== null;

  const [range, setRange] = useState<TrendRange>('3m');

  // Grafik Pemasukan vs Pengeluaran: SATU panggilan `/laporan-keuangan/trend`
  // yang dibaca BE dari snapshot bulanan Postgres (diisi worker/backfill) —
  // bukan N request per bulan yang membuat BE mem-flip sel periode sheet untuk
  // tiap bulan lampau (lambat, berisiko 504). Mode demo memakai dataset bulanan
  // yang sudah tersedia di kode.
  const requestedMonths = TREND_RANGE_MONTHS[range];
  const [trendByRange, setTrendByRange] = useState<Record<string, KeuanganTrendPoint[]>>({});
  const [trendLoading, setTrendLoading] = useState(true);
  const [trendError, setTrendError] = useState<string | null>(null);
  const [trendEpoch, setTrendEpoch] = useState(0);
  // Refresh = buang cache grafis lalu epoch naik supaya efek fetch jalan lagi
  // (tanpa refresh, cache per rentang membuat toggle 3m <-> 12m tidak memint
  // data lagi — retensi antar toggle tetap kerja).
  const refreshTrend = useCallback(() => {
    setTrendByRange({});
    setTrendLoading(true);
    setTrendEpoch((epoch) => epoch + 1);
  }, []);

  useEffect(() => {
    if (!financialsReady || !token) {
      if (Object.keys(trendByRange).length > 0) setTrendByRange({});
      return undefined;
    }
    // Cache per rentang: toggle 3m <-> 12m langsung tampil tanpa request lagi.
    const cached = trendByRange[range];
    if (cached?.length) {
      setTrendError(null);
      setTrendLoading(false);
      return undefined;
    }

    let cancelled = false;
    setTrendLoading(true);
    setTrendError(null);

    getLaporanKeuanganTrend({ token, bulan: requestedMonths })
      .then((points) => {
        if (cancelled) return;
        if (points.length > 0) {
          setTrendByRange((prev) => ({ ...prev, [range]: points }));
        } else {
          setTrendError((prev) => prev ?? t('errors.loadData'));
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setTrendError(err instanceof Error && err.message ? err.message : t('errors.loadData'));
      })
      .finally(() => {
        if (!cancelled) setTrendLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [financialsReady, token, range, t, trendEpoch, trendByRange, requestedMonths]);

  // Data yang ditampilkan = hasil rentang aktif (jejak cache per rentang).
  const trendPoints = trendByRange[range] ?? [];
  // Skeleton saat sedang muat ATAU belum ada data rentang ini — toggle 3m->12m
  // (rentang yang belum pernah dimuat / lagi in-flight) langsung terlihat respon,
  // bukan tetap menampilkan grafik lama seolah toggle-nya mati.
  const chartLoading = trendLoading || trendPoints.length === 0;
  const chartError = trendError ?? (error && !keuangan ? error : null);
  const chartRefresh = trendError ? refreshTrend : refresh;
  const yAxisTicks = buildYAxisTicks(
    Math.max(0, ...trendPoints.flatMap((point) => [point.pemasukan, point.pengeluaran]))
  );
  const periodStart = trendPoints.length ? dayjs(`${trendPoints[0].periode}-01`) : null;
  const periodEnd = trendPoints.length ? dayjs(`${trendPoints[trendPoints.length - 1].periode}-01`) : null;
  const periodLabel =
    periodStart && periodEnd
      ? `${periodStart.format(periodStart.isSame(periodEnd, 'year') ? 'MMM' : 'MMM YYYY')} — ${periodEnd.format('MMM YYYY')}`
      : chartMonth.format('MMMM YYYY');

  // rt_state punya "nama" identitas RT (mis. "RT 02 RW 01"), bukan nama
  // perumahan terpisah kayak kontrak laporan keuangan — jadi keduanya diisi
  // nilai yang sama di sini, itu satu-satunya field yang ada.
  const baseHeroRt: ShareRt | null = isSlugMode
    ? slugProfile
      ? {
          name: slugProfile.nama,
          logoUrl: null,
          bannerUrl: slugProfile.bannerUrl,
          housingName: slugProfile.nama,
          address: slugProfile.alamat,
        }
      : null
    : (keuangan?.rt ?? null);
  // Profil sesi (rt_state via login/slug) menang di atas data laporan — satu
  // sumber identitas untuk semua halaman share (nama Title Case + banner DB).
  const { rt: heroRt, loading: heroLoading } = useShareRtIdentity(
    baseHeroRt,
    isSlugMode ? slugProfileLoading : !!token && saldoLoading
  );
  // Satu rantai saja: identitas yang sudah digabung (sesi login/slug menang
  // di atas data laporan). Fallback demo paling belakang, khusus mode lokal.
  const rtName = heroRt?.name ?? berandaSummary.rtName;

  // Full-bleed photo banner (perumahan) + info top-left, replacing the shell's
  // default blue header. Saldo card below overlaps its lower edge.
  const hero = (
    <SharePhotoHeader
      {...shareRtHeading(heroRt)}
      image={heroRt?.bannerUrl}
      loading={heroLoading}
      action={
        <SharePhotoShareAction
          rtName={rtName}
          shareTitle={heroRt?.housingName ?? berandaSummary.perumahan}
          filename={`${t('beranda.title')} - ${rtName}`}
        />
      }
    />
  );

  // Slug tidak resolve ke RT manapun (link salah/dihapus) — beda dari
  // "resolve tapi bukan id=1", ini bikin seluruh halaman gak valid, bukan
  // cuma kartu saldo.
  const slugNotFound = isSlugMode && slugResolved && !slugProfile;

  return (
    <ShareReportShell title={t('beranda.title')} rtName={rtName} hero={hero}>
      {slugNotFound ? (
        <ShareReportMessage
          title={t('shell.invalidLink')}
          detail={slugProfileError ?? t('shell.invalidLinkDetail')}
          onRetry={refreshSlugProfile}
        />
      ) : (
        <Stack spacing={SHARE_CARD_SPACING}>
          {!financialsAvailable && slugResolved ? (
            // Dua sebab, pesannya beda: RT ini belum disambungin sheet Google
            // (profil-only, tidak ada datanya sama sekali), atau datanya ada
            // tapi pengunjung belum lolos gate password RT ini.
            <Card
              component={m.div}
              data-share-report-motion="item"
              variants={shareReportMotionItemVariants}
              sx={{ mt: { xs: -8.25, sm: -11.5, md: -11.75 }, position: 'relative' }}
            >
              {rtHasSheet ? (
                <ShareReportMessage
                  bare
                  icon="lock"
                  color="info"
                  title={t('beranda.financialsLocked.title')}
                  detail={t('beranda.financialsLocked.detail')}
                  action={
                    <Button
                      variant="contained"
                      component={RouterLink}
                      href={`${paths.share.login}?next=${encodeURIComponent(pathname)}`}
                    >
                      {t('beranda.financialsLocked.action')}
                    </Button>
                  }
                />
              ) : (
                <ShareReportMessage
                  bare
                  icon="info-circle"
                  color="info"
                  title={t('beranda.financialsUnavailable.title')}
                  detail={t('beranda.financialsUnavailable.detail')}
                />
              )}
            </Card>
          ) : (
            <>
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
                  // Give the saldo (blue) cell the room; warga needs a narrow — but
                  // not cramped — column. Kolom tak berubah jadi 1fr supaya nomor
                  // warga tidak tersebar; min-nya dinaikkan sedikit dari 88 → 96.
                  gridTemplateColumns: 'minmax(0, 1fr) minmax(96px, max-content)',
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
                  {saldoLoading ? (
                    <Skeleton width="78%" height={40} />
                  ) : (
                    <FitAmount
                      value={keuangan?.saldoAkhir.total ?? 0}
                      variant="h2"
                      sx={STAT_AMOUNT_LG_SX}
                    />
                  )}
                </StatTile>

                {/* Simetri datang dari padding & garis atas yang sama, bukan dari lebar
              kolom yang identik — kolom warga sengaja jauh lebih sempit. */}
                <StatTile
                  label={t('beranda.warga')}
                  sx={{
                    borderLeft: '1px dashed',
                    borderLeftColor: 'divider',
                    // Padding kiri/kanan dibuat simetris dan sedikit lebih lega di
                    // desktop (md+) supaya nomor warga tidak terasa mepet ke tepi
                    // kartu / garis pembatas. xs/sm tetap memakai SHARE_CARD_PAD.
                    px: { xs: 2, sm: 3, md: 4 },
                    // Mobile & tablet (< md): konten kolom Warga di-tengah-kan dan
                    // dirapikan biar tidak terpotong di kanan / terlihat berat
                    // sebelah. Desktop (md+) TIDAK diubah — tetap rata kiri.
                    '@media (max-width: 899.98px)': {
                      '& > div': { textAlign: 'center' },
                      '& > div > div': { justifyContent: 'center' },
                    },
                  }}
                >
                  {wargaLoading && !tunggakan ? (
                    <Skeleton width={56} height={34} />
                  ) : (
                    <Typography
                      variant="h3"
                      noWrap
                      sx={{ fontWeight: 600, color: 'primary.main', ...STAT_AMOUNT_SX }}
                    >
                      {fNumberID(wargaTotal)}
                    </Typography>
                  )}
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
                  subheader={periodLabel}
                  action={
                    <ToggleButtonGroup
                      exclusive
                      size="small"
                      value={range}
                      onChange={(_, value: TrendRange | null) => {
                        if (value) setRange(value);
                      }}
                      aria-label={t('beranda.chart.rangeLabel')}
                      sx={{
                        '& .MuiToggleButton-root': { px: 1.5, py: 0.5, typography: 'caption' },
                      }}
                    >
                      <ToggleButton value="3m">{t('beranda.chart.range3m')}</ToggleButton>
                      <ToggleButton value="12m">{dayjs().year()}</ToggleButton>
                    </ToggleButtonGroup>
                  }
                  slotProps={{
                    subheader: { sx: { mt: 0.5, textTransform: 'capitalize' } },
                  }}
                  sx={{
                    px: SHARE_CARD_PAD,
                    pt: SHARE_CARD_PAD,
                    pb: 0,
                    gap: 1.5,
                    flexWrap: 'wrap',
                    '& .MuiCardHeader-action': { m: 0, ml: 'auto', alignSelf: 'center' },
                  }}
                />
                <Box sx={{ px: 1, pt: 1, pb: 2 }}>
                  {chartError ? (
                    <ShareReportMessage
                      bare
                      title={t('shell.loadFailed')}
                      detail={chartError}
                      onRetry={chartRefresh}
                    />
                  ) : chartLoading ? (
                    <Skeleton variant="rounded" height={240} sx={{ mx: 1 }} />
                  ) : (
                    <>
                      <LineChart
                        height={240}
                        skipAnimation={!!shouldReduceMotion}
                        xAxis={[
                          {
                            data: trendPoints.map((point) => point.periode),
                            scaleType: 'point',
                            valueFormatter: (month: string) => dayjs(`${month}-01`).format('MMM'),
                            disableLine: true,
                            disableTicks: true,
                            // Jauhkan label bulan pertama dari label Rp0 tanpa mengubah posisi plot/legenda.
                            slotProps: { axisTickLabel: { dy: 16 } },
                          },
                        ]}
                        // Dua seri sama-sama nominal rupiah, jadi satu sumbu rupiah cukup.
                        yAxis={[
                          {
                            id: 'rp',
                            min: 0,
                            width: 'auto',
                            tickInterval: yAxisTicks,
                            valueFormatter: fRupiahCompact,
                            disableLine: true,
                            disableTicks: true,
                            // Sisakan ruang di sudut sumbu agar Rp0 tidak bertabrakan dengan bulan pertama.
                            slotProps: { axisTickLabel: { dx: -8 } },
                          },
                        ]}
                        series={CHART_SERIES.map((s) => ({
                          id: s.key,
                          data: trendPoints.map((point) => point[s.key]),
                          label: t(`beranda.chart.${s.key}`),
                          color: s.color,
                          // Kurva halus tanpa titik: bentuk trennya yang dibaca warga,
                          // angka per bulan tetap muncul di tooltip. Satu bulan tidak
                          // membentuk garis, jadi titiknya dimunculkan.
                          curve: 'catmullRom',
                          showMark: trendPoints.length < 2,
                          valueFormatter: (v: number | null) => (v == null ? '' : fRupiah(v)),
                        }))}
                        grid={{ horizontal: true }}
                        slots={{ legend: () => null }}
                        margin={{ right: 28, top: 16, bottom: 40 }}
                        sx={{
                          '& .MuiChartsGrid-horizontalLine': {
                            stroke: varAlpha(theme.vars.palette.grey['500Channel'], 0.16),
                          },
                          '& .MuiLineElement-root': { strokeWidth: 3, strokeLinecap: 'round' },
                        }}
                      />

                      <Stack direction="row" spacing={3} justifyContent="center" sx={{ mt: 1 }}>
                        {CHART_SERIES.map((s) => (
                          <Stack key={s.key} direction="row" spacing={1} alignItems="center">
                            <Box
                              sx={{ width: 12, height: 12, borderRadius: 0.5, bgcolor: s.color }}
                            />
                            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                              {t(`beranda.chart.${s.key}`)}
                            </Typography>
                          </Stack>
                        ))}
                      </Stack>
                    </>
                  )}
                </Box>
              </Card>
            </>
          )}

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

            {peraturanLoading ? (
              <Stack divider={<Divider flexItem />} sx={{ px: SHARE_CARD_PAD, py: 0.5 }}>
                {[0, 1, 2].map((row) => (
                  <Stack
                    key={row}
                    direction="row"
                    sx={{ py: SHARE_ROW_PY, gap: 2, alignItems: 'center' }}
                  >
                    <Skeleton variant="rounded" width={72} height={72} sx={{ flexShrink: 0 }} />
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Skeleton width="78%" height={22} />
                      <Skeleton width="100%" height={16} />
                    </Box>
                  </Stack>
                ))}
              </Stack>
            ) : peraturanList.length === 0 ? (
              <ShareReportMessage
                bare
                icon="info-circle"
                color="info"
                title={t('beranda.peraturan.empty')}
                detail={t('beranda.peraturan.emptyDetail')}
              />
            ) : (
              <Stack divider={<Divider flexItem />} sx={{ px: SHARE_CARD_PAD, py: 0.5 }}>
                {peraturanList.map((p) => (
                  // Seluruh baris jadi target tap — di HP tautan judul saja terlalu kecil
                  <ButtonBase
                    key={p.id}
                    component={RouterLink}
                    href={`${activeSlug ? paths.share.bySlug.peraturanDetail(activeSlug, p.slug) : paths.share.peraturanDetail(p.slug)}${query ? `?${query}` : ''}`}
                    sx={{
                      width: 1,
                      gap: 2,
                      py: SHARE_ROW_PY,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-start',
                      textAlign: 'left',
                      borderRadius: 1,
                      px: 1,
                      mx: -1,
                    }}
                  >
                    {p.imageUrl ? (
                      <Box
                        component="img"
                        alt=""
                        src={p.imageUrl}
                        loading="lazy"
                        sx={{
                          width: 72,
                          height: 72,
                          flexShrink: 0,
                          borderRadius: 1.5,
                          objectFit: 'cover',
                        }}
                      />
                    ) : (
                      // Peraturan tanpa sampul: petak netral, bukan foto stok.
                      <Stack
                        aria-hidden
                        sx={{
                          width: 72,
                          height: 72,
                          flexShrink: 0,
                          borderRadius: 1.5,
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'primary.main',
                          bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, 0.08),
                        }}
                      >
                        <ShareReportIcon name="bill-list" width={28} />
                      </Stack>
                    )}

                    <Stack spacing={0.25} sx={{ minWidth: 0, flexGrow: 1 }}>
                      <Typography variant="subtitle2" noWrap>
                        {p.title}
                      </Typography>
                      {/* Dipotong 2 baris: isi utuhnya ada di halaman detail, jadi baris
                      cukup jadi ringkasan yang tingginya seragam. */}
                      {p.summary ? (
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
                          {p.summary}
                        </Typography>
                      ) : null}
                    </Stack>

                    <ShareReportIcon
                      name="alt-arrow-right"
                      width={18}
                      sx={{ flexShrink: 0, color: 'text.disabled', displayPrint: 'none' }}
                    />
                  </ButtonBase>
                ))}
              </Stack>
            )}
          </Card>
        </Stack>
      )}

      {/* 5. INFO WARGA (Disembunyikan sementara)
      {isAppView && (
        <Stack
          component={m.div}
          variants={shareReportMotionItemVariants}
          sx={{ display: 'block', mt: SHARE_CARD_SPACING }}
        >
          <Card
            sx={{
              bgcolor: 'background.paper',
              borderRadius: 2,
              overflow: 'hidden',
              boxShadow: theme.customShadows.card,
            }}
          >
            <CardHeader
              title="Info & Kegiatan Warga"
              sx={{ px: SHARE_CARD_PAD, pt: SHARE_CARD_PAD, pb: 0 }}
            />
            {infoWargaLoading ? (
              <Stack divider={<Divider flexItem />} sx={{ px: SHARE_CARD_PAD, py: 0.5 }}>
                {[0, 1, 2].map((row) => (
                  <Stack
                    key={row}
                    direction="row"
                    sx={{ py: SHARE_ROW_PY, gap: 2, alignItems: 'center' }}
                  >
                    <Skeleton variant="rounded" width={72} height={72} sx={{ flexShrink: 0 }} />
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Skeleton width="78%" height={22} />
                      <Skeleton width="100%" height={16} />
                    </Box>
                  </Stack>
                ))}
              </Stack>
            ) : infoWargaError ? (
              <Box sx={{ p: SHARE_CARD_PAD, pt: 0 }}>
                <ShareReportMessage
                  bare
                  icon="danger"
                  color="error"
                  title="Gagal Memuat"
                  detail={infoWargaError}
                />
              </Box>
            ) : infoWargaList.length === 0 ? (
              <ShareReportMessage
                bare
                icon="info-circle"
                color="info"
                title="Belum ada Info Warga"
                detail="Belum ada informasi atau pengumuman kegiatan warga saat ini."
              />
            ) : (
              <Stack divider={<Divider flexItem />} sx={{ px: SHARE_CARD_PAD, py: 0.5 }}>
                {infoWargaList.map((info) => {
                  const formatTanggal = (start: string | null, end: string | null) => {
                    if (!start) return null;
                    const startDate = dayjs(start).format('D MMMM YYYY');
                    if (start === end || !end) return startDate;
                    const endDate = dayjs(end).format('D MMMM YYYY');
                    return `${startDate} s/d ${endDate}`;
                  };
                  const tgl = formatTanggal(info.startDate, info.endDate);

                  return (
                    <ButtonBase
                      key={info.id}
                      onClick={() => setSelectedInfo(info)}
                      sx={{
                        width: 1,
                        gap: 2,
                        py: SHARE_ROW_PY,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        textAlign: 'left',
                        borderRadius: 1,
                        px: 1,
                        mx: -1,
                      }}
                    >
                      <Stack
                        aria-hidden
                        sx={{
                          width: 72,
                          height: 72,
                          flexShrink: 0,
                          borderRadius: 1.5,
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'primary.main',
                          bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, 0.08),
                        }}
                      >
                        <ShareReportIcon name="info-circle" width={28} />
                      </Stack>
                      <Stack spacing={0.25} sx={{ minWidth: 0, flexGrow: 1 }}>
                        <Typography variant="subtitle2" noWrap>
                          {info.title}
                        </Typography>
                        {tgl && (
                          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                            {tgl}
                          </Typography>
                        )}
                      </Stack>
                      <ShareReportIcon
                        name="alt-arrow-right"
                        width={18}
                        sx={{ flexShrink: 0, color: 'text.disabled', displayPrint: 'none' }}
                      />
                    </ButtonBase>
                  );
                })}
              </Stack>
            )}
          </Card>
        </Stack>
      )}
      */
      }

      {/* Info Warga Detail Dialog */}
      <Dialog
        open={!!selectedInfo}
        onClose={() => setSelectedInfo(null)}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        {selectedInfo && (
          <>
            <DialogTitle sx={{ pb: 1, pr: 6, fontWeight: 600 }}>{selectedInfo.title}</DialogTitle>
            <DialogContent>
              <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 600, display: 'block', mb: 2 }}>
                {(() => {
                  if (!selectedInfo.startDate) return '';
                  if (selectedInfo.startDate === selectedInfo.endDate || !selectedInfo.endDate) return selectedInfo.startDate;
                  return `${selectedInfo.startDate} s/d ${selectedInfo.endDate}`;
                })()}
              </Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', color: 'text.secondary' }}>
                {selectedInfo.description || 'Tidak ada deskripsi.'}
              </Typography>
            </DialogContent>
            <DialogActions>
              <Button
                variant="contained"
                color="success"
                onClick={() => {
                  const tgl = (() => {
                    if (!selectedInfo.startDate) return '';
                    if (selectedInfo.startDate === selectedInfo.endDate || !selectedInfo.endDate) return selectedInfo.startDate;
                    return `${selectedInfo.startDate} s/d ${selectedInfo.endDate}`;
                  })();
                  const text = `*Info Warga: ${selectedInfo.title}*\n${tgl ? `Tanggal: ${tgl}\n` : ''}\n${selectedInfo.description || ''}\n\n_Lihat selengkapnya di aplikasi RT Online._`;
                  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                }}
                sx={{
                  bgcolor: '#25D366',
                  '&:hover': { bgcolor: '#128C7E' },
                  color: 'common.white',
                }}
              >
                Bagikan ke WA
              </Button>
              <Button onClick={() => setSelectedInfo(null)} color="inherit">
                Tutup
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </ShareReportShell>
  );
}
