import type { TunggakanBlok, TunggakanWarga } from '../types';

import dayjs from 'dayjs';
import { m } from 'framer-motion';
import { varAlpha } from 'minimal-shared/utils';
import { useMemo, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import TableRow from '@mui/material/TableRow';
import { useTheme } from '@mui/material/styles';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TextField from '@mui/material/TextField';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import useMediaQuery from '@mui/material/useMediaQuery';
import TableContainer from '@mui/material/TableContainer';
import InputAdornment from '@mui/material/InputAdornment';

import { useTranslate } from 'src/locales';
import { Label } from 'src/shared/ui/label';
import { TableHeadCustom } from 'src/shared/ui/table';
import { fRupiah, fRupiahCompact } from 'src/shared/utils/format-number';

import { useShareTunggakan } from '../hooks/use-share-tunggakan';
import { ShareReportIcon } from '../components/share-report-icon';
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
// Public dues-arrears report ("laporan tunggakan iuran"), rebuilt to match the
// legacy app.rtonline.id share layout: one tab per blok, a four-column table
// (Nama Iuran / Iuran Bulanan / Iuran Isidentil / Total) with a "Total Tunggakan"
// footer row. The wide table collapses to stacked cards on phones, where most
// warga open the WhatsApp link.

const AMOUNT_SX = {
  flexShrink: 0,
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums',
} as const;

type Props = {
  token: string | null;
};

export function LaporanTunggakanView({ token }: Props) {
  const { t } = useTranslate('share-report');
  const theme = useTheme();
  const mdUp = useMediaQuery(theme.breakpoints.up('md'));

  const params = useMemo(() => (token ? { token } : null), [token]);
  const { data, loading, error, refresh } = useShareTunggakan(params);

  const [selectedBlok, setSelectedBlok] = useState<string | null>(null);
  const [selectedWarga, setSelectedWarga] = useState<TunggakanWarga | null>(null);
  const [query, setQuery] = useState('');

  const period = data?.period ?? dayjs().format('YYYY-MM');
  const periodLabel = dayjs(`${period}-01`).format('MMMM YYYY');
  const rtIdentity = formatShareRtIdentity(data?.rt);

  const activeBlok = useMemo(() => {
    if (!data || data.bloks.length === 0) return null;
    return data.bloks.find((blok) => blok.code === selectedBlok) ?? data.bloks[0];
  }, [data, selectedBlok]);

  const items = useMemo(() => {
    if (!activeBlok) return [];
    const q = query.trim().toLowerCase();
    const filtered = q
      ? activeBlok.items.filter(
          (warga) =>
            warga.name.toLowerCase().includes(q) ||
            (warga.houseCode ?? '').toLowerCase().includes(q)
        )
      : activeBlok.items;
    return [...filtered].sort((a, b) => {
      // Warga yang sudah lunas (totalAmount 0) selalu di paling bawah.
      const aPaid = a.totalAmount === 0;
      const bPaid = b.totalAmount === 0;
      if (aPaid !== bPaid) return aPaid ? 1 : -1;
      return (a.houseCode ?? a.name).localeCompare(b.houseCode ?? b.name, undefined, {
        numeric: true,
      });
    });
  }, [activeBlok, query]);

  const footer = useMemo(
    () => ({
      monthly: items.reduce((sum, warga) => sum + warga.monthlyAmount, 0),
      incidental: items.reduce((sum, warga) => sum + warga.incidentalAmount, 0),
      total: items.reduce((sum, warga) => sum + warga.totalAmount, 0),
    }),
    [items]
  );

  // Ringkasan RT-wide (lintas semua blok, tidak ikut tab aktif / search).
  const summary = useMemo(() => {
    const all = data?.bloks.flatMap((blok) => blok.items) ?? [];
    const menunggak = all.filter((warga) => warga.totalAmount > 0).length;
    const bloks = data?.bloks ?? [];
    return {
      total: bloks.reduce((sum, blok) => sum + blok.totalAmount, 0),
      monthly: bloks.reduce((sum, blok) => sum + blok.monthlyAmount, 0),
      incidental: bloks.reduce((sum, blok) => sum + blok.incidentalAmount, 0),
      warga: all.length,
      menunggak,
      lunas: all.length - menunggak,
    };
  }, [data]);

  const totalWarga = summary.warga;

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
    if (loading || !data || !activeBlok) {
      return <TunggakanSkeleton />;
    }
    if (totalWarga === 0) {
      return (
        <ShareReportMotionItem>
          <ShareReportMessage
            icon="check-circle"
            color="success"
            title={t('tunggakan.list.allPaidTitle')}
            detail={t('tunggakan.list.allPaidDetail')}
          />
        </ShareReportMotionItem>
      );
    }

    return (
      <Stack spacing={SHARE_CARD_SPACING}>
        <TunggakanDigest
          summary={summary}
          bloks={data.bloks}
          activeBlokCode={activeBlok.code}
          onSelectBlok={setSelectedBlok}
        />
        <Card
          component={m.div}
          data-share-report-motion="item"
          variants={shareReportMotionItemVariants}
          sx={{ position: 'relative', zIndex: 1 }}
        >
          <Box
            sx={{
              display: { md: 'flex' },
              alignItems: { md: 'center' },
              borderBottom: `1px solid ${theme.vars.palette.divider}`,
            }}
          >
            <Tabs
              value={activeBlok.code}
              onChange={(_, value: string) => setSelectedBlok(value)}
              variant="scrollable"
              scrollButtons={mdUp ? 'auto' : false}
              allowScrollButtonsMobile
              sx={{
                // 16px = padding TableCell / baris mobile, biar tepi kiri sejajar
                px: 2,
                flex: { md: '1 1 auto' },
                minWidth: 0,
                borderBottom: {
                  xs: `1px solid ${theme.vars.palette.divider}`,
                  md: 'none',
                },
              }}
            >
              {data.bloks.map((blok) => (
                <Tab
                  key={blok.code}
                  value={blok.code}
                  sx={{ minHeight: 64, textTransform: 'none' }}
                  label={
                    <Stack sx={{ alignItems: 'center', gap: 0.25 }}>
                      <Typography variant="subtitle2">{blok.code}</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        {t('tunggakan.tabs.wargaCount', { count: blok.items.length })}
                      </Typography>
                    </Stack>
                  }
                />
              ))}
            </Tabs>

            <Box
              sx={{
                p: 2,
                pl: { md: 1 },
                flex: { md: '0 0 360px' },
                displayPrint: 'none',
              }}
            >
              <TextField
                fullWidth
                size="small"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('tunggakan.filters.searchWarga')}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <ShareReportIcon name="magnifer" sx={{ color: 'text.disabled' }} />
                      </InputAdornment>
                    ),
                  },
                }}
              />
            </Box>
          </Box>

          {items.length === 0 ? (
            <ShareReportMessage
              bare
              icon="info-circle"
              color="info"
              title={t('tunggakan.list.emptySearchTitle')}
              detail={t('tunggakan.list.emptySearchDetail', { query: query.trim() })}
            />
          ) : (
            <>
              {/* Desktop: reference four-column table */}
              <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
                <Table>
                  <TableHeadCustom
                    sx={{ '& .MuiTableCell-root': { bgcolor: 'background.neutral' } }}
                    headCells={[
                      { id: 'nama', label: t('tunggakan.cols.warga') },
                      { id: 'total', label: t('tunggakan.cols.total') },
                      { id: 'chevron', label: '', width: 48 },
                    ]}
                  />
                  <TableBody>
                    {items.map((warga) => (
                      <TableRow
                        key={warga.id}
                        hover
                        tabIndex={0}
                        onClick={() => setSelectedWarga(warga)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            setSelectedWarga(warga);
                          }
                        }}
                        sx={(rowTheme) => ({
                          cursor: 'pointer',
                          '& .tunggakan-row-chevron': {
                            transition: rowTheme.transitions.create('transform', {
                              duration: 160,
                              easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
                            }),
                          },
                          '@media (hover: hover) and (pointer: fine)': {
                            '&:hover .tunggakan-row-chevron': {
                              transform: 'translateX(2px)',
                            },
                          },
                        })}
                      >
                        <TableCell sx={{ minWidth: 260 }}>
                          <WargaIdentity warga={warga} />
                        </TableCell>
                        <TableCell>
                          {warga.totalAmount === 0 ? (
                            <Label variant="soft" color="success">
                              {t('tunggakan.list.paid')}
                            </Label>
                          ) : (
                            <Typography variant="subtitle2" sx={AMOUNT_SX}>
                              {fRupiah(warga.totalAmount)}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell align="right" sx={{ width: 48 }}>
                          <ShareReportIcon
                            className="tunggakan-row-chevron"
                            name="alt-arrow-right"
                            sx={{ color: 'text.disabled' }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}

                    <TableRow sx={{ '& .MuiTableCell-root': { bgcolor: 'background.neutral' } }}>
                      <TableCell>
                        <Typography variant="subtitle2">{t('tunggakan.footer.total')}</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography
                          variant="subtitle2"
                          sx={{ color: 'primary.main', ...AMOUNT_SX }}
                        >
                          <ShareReportSwap valueKey={activeBlok.code}>
                            {fRupiah(footer.total)}
                          </ShareReportSwap>
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ width: 48 }} />
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>

              {/* Mobile: stacked cards */}
              <Stack
                divider={<Divider />}
                sx={{
                  display: { xs: 'flex', md: 'none' },
                  borderTop: `1px solid ${theme.vars.palette.divider}`,
                }}
              >
                {items.map((warga) => {
                  const paid = warga.totalAmount === 0;
                  return (
                    <Box
                      key={warga.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedWarga(warga)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setSelectedWarga(warga);
                        }
                      }}
                      sx={(rowTheme) => ({
                        p: 2,
                        cursor: 'pointer',
                        transition: rowTheme.transitions.create('background-color', {
                          duration: 160,
                          easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
                        }),
                        '&:active': {
                          bgcolor: varAlpha(rowTheme.vars.palette.primary.mainChannel, 0.06),
                        },
                      })}
                    >
                      <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center' }}>
                        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                          <Stack
                            direction="row"
                            sx={{ gap: 1, justifyContent: 'space-between', alignItems: 'center' }}
                          >
                            <Box sx={{ minWidth: 0 }}>
                              <WargaIdentity warga={warga} />
                            </Box>
                            {paid ? (
                              <Label variant="soft" color="success" sx={{ flexShrink: 0 }}>
                                {t('tunggakan.list.paid')}
                              </Label>
                            ) : (
                              <Typography
                                variant="subtitle2"
                                sx={{ color: 'primary.main', ...AMOUNT_SX }}
                              >
                                {fRupiah(warga.totalAmount)}
                              </Typography>
                            )}
                          </Stack>
                        </Box>
                        <ShareReportIcon
                          name="alt-arrow-right"
                          sx={{ flexShrink: 0, color: 'text.disabled' }}
                        />
                      </Stack>
                    </Box>
                  );
                })}
                <Stack
                  direction="row"
                  sx={{
                    p: 2,
                    gap: 1,
                    overflowX: 'auto',
                    bgcolor: 'background.neutral',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                  }}
                >
                  <Typography variant="subtitle2" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                    {t('tunggakan.footer.total')}
                  </Typography>
                  <Typography variant="subtitle1" sx={{ color: 'primary.main', ...AMOUNT_SX }}>
                    <ShareReportSwap valueKey={activeBlok.code}>
                      {fRupiah(footer.total)}
                    </ShareReportSwap>
                  </Typography>
                </Stack>
              </Stack>
            </>
          )}
        </Card>
      </Stack>
    );
  };

  const hero = (
    <SharePhotoHeader
      title={t('tunggakan.title')}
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
      action={<SharePhotoPrintAction label={t('shell.print')} />}
      controls={
        <Typography
          variant="subtitle1"
          sx={{ minWidth: 148, textAlign: 'center', textTransform: 'capitalize' }}
        >
          {periodLabel}
        </Typography>
      }
    />
  );

  return (
    <ShareReportShell title={t('tunggakan.title')} hero={hero} contentReady={!token || !loading}>
      {renderBody()}
      <TunggakanDetailDialog
        warga={selectedWarga}
        period={period}
        onClose={() => setSelectedWarga(null)}
      />
    </ShareReportShell>
  );
}

// ----------------------------------------------------------------------
// Ringkasan RT-wide di atas kartu tabel. Dua band dalam satu kartu:
//   A. stat tiles — meniru idiom DigestCard di laporan keuangan: grid 3 kolom
//      (hero wide + 2 kecil) dengan divider dashed antar sel.
//   B. komposisi per blok — bar 100% + legend, selebar kartu. Sebelumnya band ini
//      dijepit jadi kolom kanan ≤440px: segmen blok kecil (1-2% dari total) mepet
//      minWidth-nya dan legend cuma dapat 3 kolom. Lebar penuh bikin proporsi
//      segmen kebaca dan legend mengalir 6-8 kolom.
// Beda dari DigestCard keuangan: tile bukan ButtonBase (tak ada scroll target),
// dan badge ikon cuma di tile hero supaya primer/sekunder langsung kebaca.

function TunggakanDigest({
  summary,
  bloks,
  activeBlokCode,
  onSelectBlok,
}: {
  summary: {
    total: number;
    monthly: number;
    incidental: number;
    warga: number;
    menunggak: number;
    lunas: number;
  };
  bloks: TunggakanBlok[];
  activeBlokCode: string;
  onSelectBlok: (code: string) => void;
}) {
  const { t } = useTranslate('share-report');
  const theme = useTheme();

  const blokColors = [
    theme.palette.primary.main,
    theme.palette.warning.main,
    theme.palette.info.main,
    theme.palette.success.main,
    theme.palette.error.main,
    theme.palette.secondary.main,
  ];
  // Blok yang sudah lunas (totalAmount 0) tidak jadi segmen — chart cuma komposisi tunggakan.
  // Sort abjad: warga cari bloknya sendiri, bukan meranking siapa paling nunggak.
  // Kode blok berbentuk "Blok-A" — yang urut abjad itu segmen terakhir, bukan prefix.
  const sortKey = (code: string) => code.split('-').pop() ?? code;
  const chartBloks = bloks
    .filter((blok) => blok.totalAmount > 0)
    .sort((a, b) => sortKey(a.code).localeCompare(sortKey(b.code)));

  // Warna diambil dari posisi urutan supaya dua segmen bersebelahan
  // tidak pernah kebagian warna yang sama saat palet berulang.
  const colorForRank = (rank: number) => blokColors[rank % blokColors.length];

  // Blok lunas tidak punya segmen — kalau itu yang aktif, jangan redupkan semuanya.
  const hasActiveSegment = chartBloks.some((blok) => blok.code === activeBlokCode);

  return (
    <Card
      component={m.div}
      data-share-report-motion="item"
      variants={shareReportMotionItemVariants}
      sx={{ overflow: 'hidden', mt: SHARE_HERO_OVERLAP_MT, position: 'relative', zIndex: 1 }}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'repeat(3, minmax(0, 1fr))',
            sm: 'minmax(0, 1.5fr) repeat(3, minmax(0, 1fr))',
          },
        }}
      >
        <Stack
          direction="row"
          sx={{
            p: { xs: 2, md: 2.5 },
            gap: 1.5,
            minWidth: 0,
            alignItems: 'center',
            gridColumn: { xs: '1 / -1', sm: 'auto' },
            borderColor: 'divider',
            borderStyle: 'dashed',
            borderWidth: 0,
            borderBottomWidth: { xs: 1, sm: 0 },
          }}
        >
          <Box
            sx={{
              width: 44,
              height: 44,
              flexShrink: 0,
              display: 'flex',
              borderRadius: '50%',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'primary.main',
              bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, 0.12),
            }}
          >
            <ShareReportIcon name="hand-money" width={24} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" noWrap sx={{ color: 'text.secondary' }}>
              {t('tunggakan.summary.total')}
            </Typography>
            <Typography variant="h3" sx={{ color: 'primary.main', ...AMOUNT_SX }}>
              {fRupiah(summary.total)}
            </Typography>
          </Box>
        </Stack>

        {[
          {
            key: 'monthly',
            label: t('tunggakan.summary.monthly'),
            value: fRupiahCompact(summary.monthly),
          },
          {
            key: 'incidental',
            label: t('tunggakan.summary.incidental'),
            value: fRupiahCompact(summary.incidental),
          },
          {
            key: 'menunggak',
            label: t('tunggakan.summary.menunggak'),
            value: String(summary.menunggak),
          },
        ].map((tile, index) => (
          <Box
            key={tile.key}
            sx={{
              p: { xs: 2, md: 2.5 },
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              borderColor: 'divider',
              borderStyle: 'dashed',
              borderWidth: 0,
              borderLeftWidth: { xs: index > 0 ? 1 : 0, sm: 1 },
            }}
          >
            <Typography variant="caption" noWrap sx={{ color: 'text.secondary' }}>
              {tile.label}
            </Typography>
            <Typography variant="h6" sx={AMOUNT_SX}>
              {tile.value}
            </Typography>
          </Box>
        ))}
      </Box>

      {chartBloks.length > 0 ? (
        <Box
          sx={{
            p: { xs: 2, md: 2.5 },
            gap: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            borderTop: '1px dashed',
            borderColor: 'divider',
          }}
        >
          <Typography variant="overline" sx={{ color: 'text.secondary' }}>
            {t('tunggakan.chart.title')}
          </Typography>

          {/* Satu bar 100%: porsi tiap blok kebaca dari lebar segmen, jadi kolom
              persen tidak perlu diulang di legend. */}
          <Stack
            direction="row"
            sx={{ width: 1, height: 12, gap: '2px', borderRadius: 1, overflow: 'hidden' }}
          >
            {chartBloks.map((blok, rank) => (
              <ButtonBase
                key={blok.code}
                aria-label={t('tunggakan.chart.selectBlok', {
                  code: blok.code,
                  amount: fRupiahCompact(blok.totalAmount),
                })}
                onClick={() => onSelectBlok(blok.code)}
                sx={{
                  minWidth: 8,
                  flexGrow: blok.totalAmount,
                  flexBasis: 0,
                  bgcolor: colorForRank(rank),
                  // Blok aktif tetap penuh, sisanya diredupkan supaya segmennya kebaca.
                  opacity: !hasActiveSegment || blok.code === activeBlokCode ? 1 : 0.28,
                  transition: theme.transitions.create(['opacity', 'transform'], {
                    duration: 180,
                    easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
                  }),
                  '&:active': {
                    transform: 'scaleY(0.72)',
                    transitionDuration: '100ms',
                  },
                }}
              />
            ))}
          </Stack>

          {/* Multi-column (bukan grid) supaya abjad mengalir ke bawah dulu baru pindah kolom.
              Jumlah kolom tetap responsif lewat columnWidth. */}
          <Box
            sx={{
              columnGap: 1,
              columnWidth: 132,
              // Mobile: cap 2 kolom biar nominal tidak kesempitan. Desktop ikut columnWidth.
              columnCount: { xs: 2, sm: 'auto' },
              '& > *': {
                display: 'flex',
                width: '100%',
                // Kolom melar mengisi sisa lebar kartu; item dibatasi supaya kode blok
                // dan nominalnya tetap kebaca sepasang, bukan terlempar ke dua tepi.
                maxWidth: 152,
                breakInside: 'avoid',
                mb: 0.5,
              },
            }}
          >
            {chartBloks.map((blok, rank) => {
              const active = blok.code === activeBlokCode;
              return (
                <ButtonBase
                  key={blok.code}
                  aria-label={t('tunggakan.chart.selectBlok', {
                    code: blok.code,
                    amount: fRupiahCompact(blok.totalAmount),
                  })}
                  onClick={() => onSelectBlok(blok.code)}
                  sx={{
                    px: 0.75,
                    py: 0.5,
                    gap: 0.75,
                    minWidth: 0,
                    borderRadius: 1,
                    justifyContent: 'flex-start',
                    bgcolor: active
                      ? varAlpha(theme.vars.palette.grey['500Channel'], 0.12)
                      : 'transparent',
                    transition: theme.transitions.create(['background-color', 'transform'], {
                      duration: 180,
                      easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
                    }),
                    '&:active': {
                      transform: 'scale(0.97)',
                      transitionDuration: '100ms',
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 8,
                      height: 8,
                      flexShrink: 0,
                      borderRadius: '50%',
                      bgcolor: colorForRank(rank),
                      transform: active ? 'scale(1.15)' : 'scale(1)',
                      transition: theme.transitions.create('transform', {
                        duration: 180,
                        easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
                      }),
                    }}
                  />
                  <Typography
                    variant="caption"
                    sx={{
                      minWidth: 18,
                      flexShrink: 0,
                      textAlign: 'left',
                      fontWeight: active ? 'fontWeightBold' : 'fontWeightMedium',
                    }}
                  >
                    {blok.code}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      flexGrow: 1,
                      textAlign: 'right',
                      color: 'text.secondary',
                      ...AMOUNT_SX,
                    }}
                  >
                    {fRupiahCompact(blok.totalAmount)}
                  </Typography>
                </ButtonBase>
              );
            })}
          </Box>
        </Box>
      ) : null}
    </Card>
  );
}

// ----------------------------------------------------------------------

function WargaIdentity({ warga }: { warga: TunggakanWarga }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Stack direction="row" sx={{ gap: 1, alignItems: 'flex-start', minWidth: 0 }}>
        <Typography variant="subtitle2">{warga.name}</Typography>
        {warga.houseCode ? (
          <Label
            variant="soft"
            color="primary"
            sx={{ height: 18, px: 0.5, mt: '2px', fontSize: 10, flexShrink: 0 }}
          >
            {warga.houseCode}
          </Label>
        ) : null}
      </Stack>
    </Box>
  );
}

// ----------------------------------------------------------------------
// Monthly breakdown is not stored per-month (the BE only sends a year-level
// aggregate), so we reconstruct it from the unpaid range: months after the last
// payment through the report period, splitting `monthlyAmount` evenly.
// ponytail: even-split assumes a uniform monthly rate; if the BE ever sends a
// real per-month breakdown, replace this helper with that data.
function buildMonthlyBreakdown(
  warga: TunggakanWarga,
  period: string
): { month: string; amount: number }[] {
  const end = dayjs(`${period}-01`);
  const start = warga.lastPaymentMonth
    ? dayjs(`${warga.lastPaymentMonth}-01`).add(1, 'month')
    : end.startOf('year');

  const count = end.diff(start, 'month') + 1;
  if (count <= 0) {
    return [{ month: end.format('MMM YYYY'), amount: warga.monthlyAmount }];
  }

  const per = Math.round(warga.monthlyAmount / count);
  return Array.from({ length: count }, (_, i) => ({
    month: start.add(i, 'month').format('MMM YYYY'),
    // Last month absorbs the rounding remainder so the sum stays exact.
    amount: i === count - 1 ? warga.monthlyAmount - per * (count - 1) : per,
  }));
}

function TunggakanDetailDialog({
  warga,
  period,
  onClose,
}: {
  warga: TunggakanWarga | null;
  period: string;
  onClose: () => void;
}) {
  const { t } = useTranslate('share-report');
  const theme = useTheme();
  const shouldReduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [lastWarga, setLastWarga] = useState<TunggakanWarga | null>(warga);

  useEffect(() => {
    if (warga) {
      setLastWarga(warga);
    }
  }, [warga]);

  const dialogWarga = warga ?? lastWarga;

  const monthlyRows = useMemo(
    () =>
      dialogWarga && dialogWarga.monthlyAmount > 0
        ? buildMonthlyBreakdown(dialogWarga, period).map((row) => ({
            label: row.month,
            amount: row.amount,
          }))
        : [],
    [dialogWarga, period]
  );

  const incidentalRows = useMemo(
    () =>
      dialogWarga
        ? dialogWarga.incidentalDetails.map((detail) => ({
            label: detail.label ?? String(detail.year ?? ''),
            amount: detail.amount,
          }))
        : [],
    [dialogWarga]
  );

  const lastPayment = !dialogWarga
    ? null
    : dialogWarga.lastPaymentMonth
      ? t('tunggakan.list.lastPayment', {
          month: dayjs(`${dialogWarga.lastPaymentMonth}-01`).format('MMM YYYY'),
        })
      : dialogWarga.lastPaymentLabel
        ? t('tunggakan.list.lastPayment', { month: dialogWarga.lastPaymentLabel })
        : t('tunggakan.list.noPayment');

  return (
    <Dialog
      open={!!warga}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      transitionDuration={
        shouldReduceMotion
          ? 0
          : {
              enter: theme.transitions.duration.shortest,
              exit: theme.transitions.duration.shortest - 80,
            }
      }
      slotProps={{ transition: { onExited: () => setLastWarga(null) } }}
    >
      {dialogWarga ? (
        <>
          <DialogTitle sx={{ pb: 2 }}>
            <Box sx={{ minWidth: 0, pr: 4 }}>
              <Stack direction="row" sx={{ gap: 1, alignItems: 'flex-start', minWidth: 0 }}>
                <Typography variant="h5">{dialogWarga.name}</Typography>
                {dialogWarga.houseCode ? (
                  <Label
                    variant="soft"
                    color="primary"
                    sx={{ height: 18, px: 0.5, mt: '4px', fontSize: 10, flexShrink: 0 }}
                  >
                    {dialogWarga.houseCode}
                  </Label>
                ) : null}
              </Stack>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {lastPayment}
              </Typography>
            </Box>
            <IconButton
              onClick={onClose}
              sx={{ position: 'absolute', top: 12, right: 12, color: 'text.secondary' }}
            >
              <ShareReportIcon name="close-circle" />
            </IconButton>
          </DialogTitle>

          <DialogContent sx={{ p: 0 }}>
            <Box
              sx={{
                px: 3,
                py: 1.5,
                borderBottom: '1px dashed',
                borderColor: 'divider',
              }}
            >
              <Typography variant="h6" sx={{ textAlign: 'center' }}>
                {t('tunggakan.detail.title')}
              </Typography>
            </Box>
            {dialogWarga.totalAmount === 0 ? (
              <Stack sx={{ px: 3, py: 4, gap: 1, alignItems: 'center', textAlign: 'center' }}>
                <ShareReportIcon name="check-circle" width={48} sx={{ color: 'success.main' }} />
                <Typography variant="subtitle1">{t('tunggakan.detail.paidTitle')}</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {t('tunggakan.detail.paidNote')}
                </Typography>
              </Stack>
            ) : (
              <Stack sx={{ px: 3, pt: 1, pb: 3, gap: 2 }}>
                <DetailSection
                  title={t('tunggakan.cols.monthly')}
                  rows={monthlyRows}
                  subtotal={dialogWarga.monthlyAmount}
                />
                {incidentalRows.length > 0 ? (
                  <DetailSection
                    title={t('tunggakan.cols.incidental')}
                    rows={incidentalRows}
                    subtotal={dialogWarga.incidentalAmount}
                  />
                ) : null}

                <Stack
                  direction="row"
                  sx={{
                    pt: 1.5,
                    gap: 1,
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Typography variant="subtitle1" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                    {t('tunggakan.footer.total')}
                  </Typography>
                  <Typography variant="h5" sx={{ color: 'primary.main', ...AMOUNT_SX }}>
                    {fRupiah(dialogWarga.totalAmount)}
                  </Typography>
                </Stack>
              </Stack>
            )}
          </DialogContent>
        </>
      ) : null}
    </Dialog>
  );
}

// ----------------------------------------------------------------------

function DetailSection({
  title,
  rows,
  subtotal,
}: {
  title: string;
  rows: { label: string; amount: number }[];
  subtotal: number;
}) {
  const { t } = useTranslate('share-report');

  return (
    <Box>
      <Stack
        direction="row"
        sx={{
          py: 1,
          gap: 1,
          justifyContent: 'space-between',
          alignItems: 'baseline',
        }}
      >
        <Typography variant="overline" sx={{ color: 'text.secondary' }}>
          {title}
        </Typography>
        <Typography variant="overline" sx={{ color: 'text.disabled' }}>
          {t('tunggakan.detail.nominal')}
        </Typography>
      </Stack>

      <Stack>
        {rows.map((row, index) => (
          <Stack
            key={index}
            direction="row"
            sx={{
              py: 1.25,
              gap: 1,
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '1px dashed',
              borderColor: 'divider',
            }}
          >
            <Typography variant="body2" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
              {row.label}
            </Typography>
            <Typography variant="subtitle2" sx={AMOUNT_SX}>
              {fRupiah(row.amount)}
            </Typography>
          </Stack>
        ))}

        <Stack
          direction="row"
          sx={{
            py: 1.25,
            gap: 1,
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px dashed',
            borderColor: 'divider',
          }}
        >
          <Typography
            variant="caption"
            sx={{ minWidth: 0, color: 'text.secondary', overflowWrap: 'anywhere' }}
          >
            {t('tunggakan.detail.subtotal')}
          </Typography>
          <Typography variant="subtitle2" sx={AMOUNT_SX}>
            {fRupiah(subtotal)}
          </Typography>
        </Stack>
      </Stack>
    </Box>
  );
}

// ----------------------------------------------------------------------

function TunggakanSkeleton() {
  return (
    <Stack spacing={SHARE_CARD_SPACING}>
      {/* Bentuk sama dengan TunggakanDigest: band stat tiles + band komposisi blok */}
      <Card sx={{ mt: SHARE_HERO_OVERLAP_MT, position: 'relative', zIndex: 1 }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'repeat(3, minmax(0, 1fr))',
              sm: 'minmax(0, 1.5fr) repeat(3, minmax(0, 1fr))',
            },
          }}
        >
          <Stack
            direction="row"
            sx={{
              p: { xs: 2, md: 2.5 },
              gap: 1.5,
              minWidth: 0,
              alignItems: 'center',
              gridColumn: { xs: '1 / -1', sm: 'auto' },
            }}
          >
            <Skeleton variant="circular" width={44} height={44} />
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Skeleton width="52%" height={16} />
              <Skeleton width="78%" height={32} />
            </Box>
          </Stack>
          {[0, 1, 2].map((i) => (
            <Stack key={i} sx={{ p: { xs: 2, md: 2.5 }, minWidth: 0, justifyContent: 'center' }}>
              <Skeleton width="64%" height={16} />
              <Skeleton width="82%" height={26} />
            </Stack>
          ))}
        </Box>

        <Stack sx={{ p: { xs: 2, md: 2.5 }, gap: 1, minWidth: 0 }}>
          <Skeleton width={120} height={14} />
          <Skeleton variant="rounded" height={12} />
          <Box
            sx={{
              gap: 0.5,
              display: 'grid',
              gridTemplateColumns: {
                xs: 'repeat(2, 1fr)',
                sm: 'repeat(auto-fill, minmax(120px, 1fr))',
              },
            }}
          >
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <Skeleton key={i} height={20} />
            ))}
          </Box>
        </Stack>
      </Card>

      <Card sx={{ position: 'relative', zIndex: 1 }}>
        <Stack direction="row" sx={{ px: 2, gap: 3, minHeight: 64, alignItems: 'center' }}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} width={72} height={36} />
          ))}
        </Stack>
        <Divider />
        <Stack divider={<Divider />}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Stack key={i} sx={{ p: 2, gap: 1 }}>
              <Skeleton width="45%" height={18} />
              <Stack direction="row" sx={{ gap: 2, justifyContent: 'space-between' }}>
                <Skeleton width="30%" height={16} />
                <Skeleton width={82} height={16} />
              </Stack>
            </Stack>
          ))}
        </Stack>
      </Card>
    </Stack>
  );
}
