import type { ShareRt, TunggakanTrendPoint, LaporanTunggakanData } from '../types';

import dayjs from 'dayjs';
import { varAlpha } from 'minimal-shared/utils';
import { m, useReducedMotion } from 'framer-motion';
import { useRef, useMemo, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Menu from '@mui/material/Menu';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import { useTheme } from '@mui/material/styles';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { LineChart } from '@mui/x-charts/LineChart';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';
import { useParams, usePathname, useSearchParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { toast } from 'src/shared/ui/snackbar';
import { fRupiah, fNumberID, fRupiahCompact } from 'src/shared/utils/format-number';

import { parseMonth } from '../api';
import { berandaSummary } from '../data/beranda';
import { FitAmount } from '../components/fit-amount';
import { useShareToken } from '../hooks/use-share-token';
import { useShareTunggakan } from '../hooks/use-share-tunggakan';
import { useSharePeraturan } from '../hooks/use-share-peraturan';
import { useShareRtProfile } from '../hooks/use-share-rt-profile';
import { ShareReportIcon } from '../components/share-report-icon';
import { useShareRtIdentity } from '../hooks/use-share-rt-identity';
import { useShareLaporanKeuangan } from '../hooks/use-share-laporan-keuangan';
import { shareReportMotionItemVariants } from '../components/share-report-motion';
import { shareRtHeading, SharePhotoHeader } from '../components/share-photo-header';
import { ShareReportSkeleton as Skeleton } from '../components/share-report-skeleton';
import { setActiveRt, isShareUnlocked, useActiveShareSlug } from '../hooks/use-active-rt';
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
  { key: 'amount', axis: 'rp', color: CHART_COLOR_PEMASUKAN },
  { key: 'warga', axis: 'warga', color: CHART_COLOR_PENGELUARAN },
] as const;

const TREND_RANGE_MONTHS = { '3m': 3, '12m': 12 } as const;

type TrendRange = keyof typeof TREND_RANGE_MONTHS;

/**
 * Tren tunggakan per bulan, diringkas dari laporan tunggakan yang memang sudah
 * diambil halaman ini (untuk hitungan warga) — jadi grafiknya tidak menambah
 * satu request pun.
 *
 * Sumbernya rincian bulanan tiap warga, satu-satunya data BE yang benar-benar
 * punya riwayat per bulan: `GET /laporan-keuangan` mengabaikan `start_month` dan
 * cuma mengembalikan satu periode (lihat share-report-service.js), jadi arus kas
 * bulanan tidak bisa digambar sebagai garis.
 */
function buildTunggakanTrend(
  data: LaporanTunggakanData | null,
  monthCount: number
): TunggakanTrendPoint[] {
  if (!data) return [];

  const byMonth = new Map<string, TunggakanTrendPoint>();

  data.bloks.forEach((blok) =>
    blok.items.forEach((warga) =>
      warga.monthlyDetails.forEach((detail) => {
        const month = parseMonth(detail.label);
        // Rincian tanpa bulan yang bisa dibaca tidak punya tempat di sumbu waktu.
        if (!month) return;
        const point = byMonth.get(month) ?? { month, amount: 0, warga: 0 };
        point.amount += detail.amount;
        if (detail.amount > 0) point.warga += 1;
        byMonth.set(month, point);
      })
    )
  );

  return [...byMonth.values()].sort((a, b) => a.month.localeCompare(b.month)).slice(-monthCount);
}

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
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const query = searchParams.toString();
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
  const keuanganParams = financialsReady && token ? { token, startMonth: thisMonth } : null;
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
  const {
    data: tunggakan,
    loading: wargaLoading,
    error: tunggakanError,
    refresh: refreshTunggakan,
  } = useShareTunggakan(tunggakanParams);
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
    slug ?? null
  );

  const [range, setRange] = useState<TrendRange>('3m');
  const points = useMemo(
    () => buildTunggakanTrend(tunggakan, TREND_RANGE_MONTHS[range]),
    [tunggakan, range]
  );

  const chartLoading = wargaLoading && !tunggakan;
  // Laporan keuangan (kartu saldo) tidak punya UI error sendiri — kalau gagal,
  // pesannya numpang di kartu grafik seperti sebelumnya.
  const chartError = tunggakanError ?? error;
  const chartRefresh = tunggakanError ? refreshTunggakan : refresh;
  const yAxisTicks = buildYAxisTicks(Math.max(0, ...points.map((point) => point.amount)));
  const periodStart = points.length ? dayjs(`${points[0].month}-01`) : null;
  const periodEnd = points.length ? dayjs(`${points[points.length - 1].month}-01`) : null;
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

  // Menu share eksplisit: navigator.share bawaan browser sering tidak
  // menampilkan opsi Copy Link / WhatsApp (desktop, sebagian skin Android),
  // dan warga cuma lihat teks biasa tanpa link. Dua aksi utama dijamin
  // selalu ada; "Lainnya…" cuma muncul kalau Web Share API tersedia.
  const [shareAnchor, setShareAnchor] = useState<HTMLElement | null>(null);

  // URL ditaruh di akhir pesan: WhatsApp cuma merender preview untuk tautan
  // terakhir, dan preview itu yang membawa banner RT (lihat /api/og/:slug di BE).
  const buildShareBody = () =>
    t('shell.shareMessage', { rt: rtName, url: window.location.href });

  const handleCopyLink = () => {
    setShareAnchor(null);
    navigator.clipboard
      ?.writeText(buildShareBody())
      .then(() => toast.success(t('shell.linkCopied')))
      .catch(() => toast.error(t('shell.linkCopyFailed')));
  };

  const handleShareWhatsApp = () => {
    setShareAnchor(null);
    // Caption + URL digabung: WhatsApp otomatis meng-link URL di dalam text.
    window.open(
      `https://wa.me/?text=${encodeURIComponent(buildShareBody())}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleShareMore = () => {
    setShareAnchor(null);
    const shareTitle = heroRt?.housingName ?? berandaSummary.perumahan;
    navigator.share?.({ title: shareTitle, text: buildShareBody() }).catch(() => {});
  };

  // Full-bleed photo banner (perumahan) + info top-left, replacing the shell's
  // default blue header. Saldo card below overlaps its lower edge.
  const hero = (
    <SharePhotoHeader
      {...shareRtHeading(heroRt)}
      image={heroRt?.bannerUrl}
      loading={heroLoading}
      action={
        <IconButton
          onClick={(event) => setShareAnchor(event.currentTarget)}
          aria-label={t('shell.share')}
          aria-haspopup="menu"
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

  const shareMenu = (
    <Menu
      anchorEl={shareAnchor}
      open={!!shareAnchor}
      onClose={() => setShareAnchor(null)}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      transformOrigin={{ vertical: 'top', horizontal: 'right' }}
    >
      <MenuItem onClick={handleCopyLink}>
        <ListItemIcon>
          <ShareReportIcon name="link" />
        </ListItemIcon>
        <ListItemText>{t('shell.copyLink')}</ListItemText>
      </MenuItem>
      <MenuItem onClick={handleShareWhatsApp}>
        <ListItemIcon>
          <ShareReportIcon name="whatsapp" />
        </ListItemIcon>
        <ListItemText>{t('shell.shareWhatsApp')}</ListItemText>
      </MenuItem>
      {'share' in navigator ? (
        <MenuItem onClick={handleShareMore}>
          <ListItemIcon>
            <ShareReportIcon name="share" />
          </ListItemIcon>
          <ListItemText>{t('shell.shareMore')}</ListItemText>
        </MenuItem>
      ) : null}
      <Divider sx={{ my: 0.5, borderStyle: 'dashed' }} />
      <MenuItem
        onClick={() => {
          setShareAnchor(null);
          window.print();
        }}
      >
        <ListItemIcon>
          <ShareReportIcon name="download" />
        </ListItemIcon>
        <ListItemText>{t('shell.download')}</ListItemText>
      </MenuItem>
    </Menu>
  );

  // Slug tidak resolve ke RT manapun (link salah/dihapus) — beda dari
  // "resolve tapi bukan id=1", ini bikin seluruh halaman gak valid, bukan
  // cuma kartu saldo.
  const slugNotFound = isSlugMode && slugResolved && !slugProfile;

  return (
    <ShareReportShell title={t('beranda.title')} rtName={rtName} hero={hero}>
      {shareMenu}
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
                  sx={{ borderLeft: '1px dashed', borderLeftColor: 'divider' }}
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
                            data: points.map((point) => point.month),
                            scaleType: 'point',
                            valueFormatter: (month: string) => dayjs(`${month}-01`).format('MMM'),
                            disableLine: true,
                            disableTicks: true,
                          },
                        ]}
                        // Dua sumbu: rupiah (kiri, terlihat) dan jumlah warga (disembunyikan
                        // — skalanya beda tiga digit, kalau dipaksa satu sumbu kurva warga
                        // menempel di garis nol). Angka persisnya tetap ada di tooltip.
                        yAxis={[
                          {
                            id: 'rp',
                            min: 0,
                            width: 'auto',
                            tickInterval: yAxisTicks,
                            valueFormatter: fRupiahCompact,
                            disableLine: true,
                            disableTicks: true,
                          },
                          { id: 'warga', min: 0, position: 'none' },
                        ]}
                        series={CHART_SERIES.map((s) => ({
                          id: s.key,
                          yAxisId: s.axis,
                          data: points.map((point) => point[s.key]),
                          label: t(`beranda.chart.${s.key}`),
                          color: s.color,
                          // Kurva halus tanpa titik: bentuk trennya yang dibaca warga,
                          // angka per bulan tetap muncul di tooltip. Satu bulan tidak
                          // membentuk garis, jadi titiknya dimunculkan.
                          curve: 'catmullRom',
                          showMark: points.length < 2,
                          valueFormatter: (v: number | null) => {
                            if (v == null) return '';
                            return s.axis === 'rp' ? fRupiah(v) : fNumberID(v);
                          },
                        }))}
                        grid={{ horizontal: true }}
                        slots={{ legend: () => null }}
                        margin={{ right: 28, top: 16, bottom: 24 }}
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
                    href={`${activeSlug ? paths.share.bySlug.peraturanDetail(activeSlug, p.id) : paths.share.peraturanDetail(p.id)}${query ? `?${query}` : ''}`}
                    sx={{
                      width: 1,
                      gap: 2,
                      py: SHARE_ROW_PY,
                      textAlign: 'left',
                      alignItems: 'center',
                      justifyContent: 'flex-start',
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
    </ShareReportShell>
  );
}
