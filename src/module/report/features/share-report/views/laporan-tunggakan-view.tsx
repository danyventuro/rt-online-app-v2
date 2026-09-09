import type { TunggakanWarga } from '../types';

import dayjs from 'dayjs';
import { m } from 'framer-motion';
import { useSearchParams } from 'react-router';
import { varAlpha } from 'minimal-shared/utils';
import { useMemo, useState, useRef, useEffect } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Select from '@mui/material/Select';
import Divider from '@mui/material/Divider';
import TableRow from '@mui/material/TableRow';
import MenuItem from '@mui/material/MenuItem';
import { useTheme } from '@mui/material/styles';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';

import { useTranslate } from 'src/locales';
import { Label } from 'src/shared/ui/label';
import { fRupiah, fNumberID } from 'src/shared/utils/format-number';

import { FitAmount } from '../components/fit-amount';
import { WargaIdentity } from '../components/warga-identity';
import { useShareTunggakan } from '../hooks/use-share-tunggakan';
import { ShareReportIcon } from '../components/share-report-icon';
import { useShareRtIdentity } from '../hooks/use-share-rt-identity';
import { TunggakanInvoiceDialog } from '../components/tunggakan-invoice-dialog';
import { ShareReportSkeleton as Skeleton } from '../components/share-report-skeleton';
import {
  shareRtHeading,
  SharePhotoHeader,
  SharePhotoShareAction,
} from '../components/share-photo-header';
import {
  StatTile,
  STAT_TILE_SX,
  STAT_AMOUNT_LG_SX,
  STAT_TILE_ORNAMENT_SX,
} from '../components/stat-tile';
import {
  ShareReportSwap,
  ShareReportMotionItem,
  shareReportMotionItemVariants,
} from '../components/share-report-motion';
import {
  SHARE_CARD_PAD,
  ShareReportShell,
  SHARE_CARD_SPACING,
  ShareReportMessage,
  SHARE_HERO_CENTERED_CARD_MT,
} from '../components/share-report-shell';

// ----------------------------------------------------------------------
// Public dues-arrears report ("laporan tunggakan iuran"). Tab = blok rumah (selalu ada
// satu blok aktif, tidak ada "Semua" — satu RT bisa ratusan warga), status Belum
// Lunas / Lunas / Semua jadi Select di sebelah search. The table (Warga / Total)
// collapses to stacked cards on phones, where most warga open the WhatsApp link.

const AMOUNT_SX = {
  flexShrink: 0,
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums',
} as const;

type StatusFilter = 'unpaid' | 'paid' | 'all';

// Kode blok berbentuk "Blok-A" — yang urut abjad itu segmen terakhir, bukan prefix.
const blokSortKey = (code: string) => code.split('-').pop() ?? code;

// Normalisasi label blok dari keuangan view ("Blok B", "BLOK-B1") agar bisa
// match dengan kode blok tunggakan ("BER-B", "BER-B1"). Case-insensitive,
// strip prefix "Blok"/"BLOK" + spasi/dash, trim spasi.
function normalizeBlockLabel(label: string): string {
  return label.replace(/^blok[\s-]*/i, '').trim().toLowerCase();
}

// Cari kode blok yang cocok dengan label dari URL. Matching dilakukan dengan
// membandingkan segmen terakhir (setelah dash) secara case-insensitive,
// sehingga "Blok-B" (label) match "BER-B" (code).
function matchBlockCode(labelFromUrl: string, blokCodes: string[]): string | undefined {
  const needle = normalizeBlockLabel(labelFromUrl);
  if (!needle) return undefined;
  return blokCodes.find((code) => {
    const suffix = normalizeBlockLabel(blokSortKey(code));
    return suffix === needle || code.toLowerCase() === labelFromUrl.toLowerCase();
  });
}

type Props = {
  token: string | null;
};

export function LaporanTunggakanView({ token }: Props) {
  const { t } = useTranslate('share-report');
  const theme = useTheme();
  const [searchParams] = useSearchParams();

  const params = useMemo(() => (token ? { token } : null), [token]);
  const { data, loading, error, refresh } = useShareTunggakan(params);

  const [status, setStatus] = useState<StatusFilter>('all');
  const [selectedWarga, setSelectedWarga] = useState<TunggakanWarga | null>(null);
  const [query, setQuery] = useState('');
  const [pickedBlock, setPickedBlock] = useState<string | null>(null);

  // Blok aktif diturunkan, bukan disimpan: pilihan tab menang atas ?block= di URL.
  // Sinkronisasi lewat useEffect bikin klik tab "blink" lalu balik ke nilai URL —
  // dan kalau nilai URL bukan kode blok yang ada, daftarnya kosong terus. Fallback
  // ke blok pertama; tidak ada tab "Semua".
  const blokCodes = useMemo(() => (data?.bloks ?? []).map((blok) => blok.code), [data]);
  const blockFromUrl = searchParams.get('block')?.trim().replace(/\s+/g, '-') ?? null;
  const selectedBlock =
    [pickedBlock, blockFromUrl && matchBlockCode(blockFromUrl, blokCodes)].find(Boolean) ??
    blokCodes[0] ??
    '';

  const prevFilterRef = useRef({ query, status });
  useEffect(() => {
    const prev = prevFilterRef.current;
    if (prev.query === query && prev.status === status) return;
    prevFilterRef.current = { query, status };

    if (!data?.bloks) return;
    const q = query.trim().toLowerCase();

    const hasMatch = (warga: TunggakanWarga) => {
      const paid = warga.totalAmount === 0;
      if (status !== 'all' && (status === 'unpaid' ? paid : !paid)) return false;
      if (
        q &&
        !warga.name.toLowerCase().includes(q) &&
        !(warga.houseCode ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    };

    const currentMatches = data.bloks
      .find((b) => b.code === selectedBlock)
      ?.items.some(hasMatch);

    if (!currentMatches) {
      const firstMatch = data.bloks.find((b) => b.items.some(hasMatch));
      if (firstMatch) {
        setPickedBlock(firstMatch.code);
      }
    }
  }, [query, status, data, selectedBlock]);

  const period = data?.period ?? dayjs().format('YYYY-MM');

  // Satu grup per blok, urut abjad; blok tanpa warga yang lolos filter dibuang supaya
  // header dan rail huruf tidak pernah mengarah ke section kosong.
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.bloks ?? [])
      .filter((blok) => blok.code === selectedBlock)
      .map((blok) => ({
        code: blok.code,
        letter: blokSortKey(blok.code),
        items: blok.items
          .filter((warga) => {
            const paid = warga.totalAmount === 0;
            if (status !== 'all' && (status === 'unpaid' ? paid : !paid)) return false;
            if (!q) return true;
            return (
              warga.name.toLowerCase().includes(q) ||
              (warga.houseCode ?? '').toLowerCase().includes(q)
            );
          })
          .sort((a, b) =>
            (a.houseCode ?? a.name).localeCompare(b.houseCode ?? b.name, undefined, {
              numeric: true,
            })
          ),
      }))
      .filter((group) => group.items.length > 0)
      .sort((a, b) => a.letter.localeCompare(b.letter));
  }, [data, status, query, selectedBlock]);

  // Ringkasan RT-wide (lintas semua blok, tidak ikut tab aktif / search / filter blok).
  const summary = useMemo(() => {
    const all = data?.bloks.flatMap((blok) => blok.items) ?? [];
    const bloks = data?.bloks ?? [];
    return {
      total: bloks.reduce((sum, blok) => sum + blok.totalAmount, 0),
      warga: all.length,
    };
  }, [data]);

  const totalWarga = summary.warga;

  // Band tepat di bawah tab, menggantikan header nama blok yang cuma mengulang tab
  // aktif: angka blok yang sedang dibuka, sementara tile di atas menghitung se-RT.
  // Di status Lunas nominalnya selalu Rp0 — tidak ada gunanya; yang dicari warga di
  // situ jumlah orangnya.
  const shown = groups.flatMap((group) => group.items);
  const totalLabel = t(status === 'paid' ? 'tunggakan.footer.paidCount' : 'tunggakan.footer.total');
  const totalValue =
    status === 'paid'
      ? fNumberID(shown.length)
      : fRupiah(shown.reduce((sum, warga) => sum + warga.totalAmount, 0));

  // Kolom filter & tab disembunyikan saat cetak, jadi lembar hasil print terlihat
  // seperti laporan RT utuh padahal isinya sudah tersaring. Baris ini yang bilang.
  const printScope = [
    t(
      `tunggakan.filters.status${status === 'paid' ? 'Paid' : status === 'all' ? 'All' : 'Unpaid'}`
    ),
    selectedBlock || null,
    query.trim() ? t('tunggakan.print.search', { query: query.trim() }) : null,
  ]
    .filter(Boolean)
    .join(' · ');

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
    if (loading || !data) {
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
        <TunggakanDigest summary={summary} />

        <Typography
          variant="body2"
          sx={{ display: 'none', displayPrint: 'block', color: 'text.secondary' }}
        >
          {t('tunggakan.print.scope', { scope: printScope })}
        </Typography>
        <Card
          component={m.div}
          data-share-report-motion="item"
          variants={shareReportMotionItemVariants}
          sx={{ position: 'relative', zIndex: 1 }}
        >
          {/* Banner sudah dipakai identitas RT (sama di semua halaman share), jadi
              nama laporan jadi header kartu daftar — ikut tercetak di PDF. */}
          {/* Judul + search satu blok padding: dua Box bersebelahan yang masing-masing
              pakai `p: SHARE_CARD_PAD` lalu dikoreksi `pb: 0` / `pt` tidak bisa dipakai —
              nilai responsif bikin @media padding menang atas longhand-nya (lihat catatan
              di SHARE_CARD_PAD), jadi di >=sm jaraknya balik jadi 24+24px. */}
          <Stack sx={{ p: SHARE_CARD_PAD, gap: 1 }}>
            <Typography component="h2" sx={{ typography: { xs: 'h6', sm: 'h5' } }}>
              {t('tunggakan.title')}
            </Typography>

            <Box
              sx={{
                gap: 1,
                minWidth: 0,
                display: 'grid',
                displayPrint: 'none',
                gridTemplateColumns: 'minmax(0, 7fr) minmax(0, 3fr)',
              }}
            >
              <TextField
                fullWidth
                size="small"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('tunggakan.filters.searchWarga')}
                sx={{ minWidth: 0 }}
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
              <Select
                fullWidth
                size="small"
                value={status}
                inputProps={{ 'aria-label': t('tunggakan.filters.statusLabel') }}
                onChange={(event) => setStatus(event.target.value as StatusFilter)}
                sx={{ minWidth: 0, '& .MuiSelect-select': { typography: 'caption' } }}
              >
                <MenuItem value="unpaid">{t('tunggakan.filters.statusUnpaid')}</MenuItem>
                <MenuItem value="paid">{t('tunggakan.filters.statusPaid')}</MenuItem>
                <MenuItem value="all">{t('tunggakan.filters.statusAll')}</MenuItem>
              </Select>
            </Box>
          </Stack>

          {/* Tab blok rumah — dua baris (kode blok + jumlah warga), scroll horizontal,
              indikator underline seperti dialog Penerimaan Iuran di dashboard. */}
          <Box
            sx={{
              minWidth: 0,
              displayPrint: 'none',
              borderBottom: `1px solid ${theme.vars.palette.divider}`,
            }}
          >
            <Tabs
              value={selectedBlock}
              variant="scrollable"
              scrollButtons="auto"
              onChange={(_, value: string) => setPickedBlock(value)}
              sx={{ '& .MuiTabs-scrollButtons': { alignItems: 'center' } }}
            >
              {data?.bloks.map((blok) => (
                <Tab
                  key={blok.code}
                  value={blok.code}
                  sx={{ textTransform: 'none', minWidth: 'auto', px: 2 }}
                  label={
                    <Box sx={{ textAlign: 'center' }}>
                      <Typography variant="subtitle1">{blokSortKey(blok.code)}</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        {t('tunggakan.filters.blockCount', { total: blok.items.length })}
                      </Typography>
                    </Box>
                  }
                />
              ))}
            </Tabs>
          </Box>

          {groups.length === 0 ? (
            <ShareReportMessage
              bare
              icon="info-circle"
              color="info"
              title={
                query.trim()
                  ? t('tunggakan.list.emptySearchTitle')
                  : t('tunggakan.list.emptyFilterTitle')
              }
              detail={
                query.trim()
                  ? t('tunggakan.list.emptySearchDetail', { query: query.trim() })
                  : t('tunggakan.list.emptyFilterDetail')
              }
            />
          ) : (
            <>
              {/* Desktop: reference four-column table.
                  Box, bukan TableContainer: overflow-x-nya bikin scroll container sendiri
                  yang mematikan sticky header blok. Dua kolom + chevron tidak butuh scroll. */}
              <Box sx={{ display: { xs: 'none', md: 'block' } }}>
                {/* Tanpa <TableHeadCustom>: label kolom harus duduk DI BAWAH baris total,
                    dan <thead> selalu dirender sebelum <tbody>. Jadi label kolom ikut
                    jadi baris biasa di dalam body, tepat setelah baris total. */}
                <Table>
                  <TableBody>
                    {groups.flatMap((group) => [
                      // Nominal duduk di kolom Total, sejajar angka tiap warga di bawahnya.
                      <TableRow
                        key={group.code}
                        sx={{
                          '& .MuiTableCell-root': {
                            py: 1,
                            top: 0,
                            zIndex: 2,
                            position: 'sticky',
                            bgcolor: 'background.neutral',
                          },
                        }}
                      >
                        <TableCell>
                          <Typography variant="subtitle2">{totalLabel}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography
                            variant="subtitle2"
                            sx={{ color: 'primary.main', ...AMOUNT_SX }}
                          >
                            <ShareReportSwap valueKey={`${status}-${totalValue}`}>
                              {totalValue}
                            </ShareReportSwap>
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ width: 48 }} />
                      </TableRow>,
                      <TableRow
                        key={`${group.code}-cols`}
                        sx={{
                          '& .MuiTableCell-root': {
                            py: 1,
                            typography: 'subtitle2',
                            color: 'text.secondary',
                            bgcolor: 'background.neutral',
                          },
                        }}
                      >
                        <TableCell>{t('tunggakan.cols.warga')}</TableCell>
                        <TableCell>{t('tunggakan.cols.total')}</TableCell>
                        <TableCell sx={{ width: 48 }} />
                      </TableRow>,
                      ...group.items.map((warga) => (
                        <TableRow
                          key={warga.id}
                          hover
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
                            {warga.totalAmount !== 0 && (
                              <ShareReportIcon
                                className="tunggakan-row-chevron"
                                name="alt-arrow-right"
                                sx={{ color: 'text.disabled' }}
                              />
                            )}
                          </TableCell>
                        </TableRow>
                      )),
                    ])}
                  </TableBody>
                </Table>
              </Box>

              {/* Mobile: stacked cards */}
              <Stack
                divider={<Divider />}
                sx={{
                  display: { xs: 'flex', md: 'none' },
                  borderTop: `1px solid ${theme.vars.palette.divider}`,
                }}
              >
                {groups.flatMap((group) => [
                  <Stack
                    key={group.code}
                    direction="row"
                    sx={{
                      px: SHARE_CARD_PAD,
                      py: 1,
                      gap: 1,
                      top: 0,
                      zIndex: 2,
                      position: 'sticky',
                      bgcolor: 'background.neutral',
                      justifyContent: 'space-between',
                      alignItems: 'baseline',
                    }}
                  >
                    <Typography variant="subtitle2" sx={{ minWidth: 0 }}>
                      {totalLabel}
                    </Typography>
                    <Typography variant="subtitle2" sx={{ color: 'primary.main', ...AMOUNT_SX }}>
                      <ShareReportSwap valueKey={`${status}-${totalValue}`}>
                        {totalValue}
                      </ShareReportSwap>
                    </Typography>
                  </Stack>,
                  ...group.items.map((warga) => {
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
                          p: SHARE_CARD_PAD,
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
                          {!paid && (
                            <ShareReportIcon
                              name="alt-arrow-right"
                              sx={{ flexShrink: 0, color: 'text.disabled' }}
                            />
                          )}
                        </Stack>
                      </Box>
                    );
                  }),
                ])}
              </Stack>
            </>
          )}
        </Card>
      </Stack>
    );
  };

  const { rt: rtIdentity, loading: identityLoading } = useShareRtIdentity(
    data?.rt,
    !!token && loading
  );
  const heading = shareRtHeading(rtIdentity);
  const hero = (
    <SharePhotoHeader
      {...heading}
      image={rtIdentity?.bannerUrl}
      loading={identityLoading}
      action={
        <SharePhotoShareAction
          rtName={rtIdentity?.name ?? heading.title}
          shareTitle={rtIdentity?.housingName ?? undefined}
          filename={`${t('tunggakan.title')} - ${heading.title}`}
        />
      }
    />
  );

  return (
    <ShareReportShell title={t('tunggakan.title')} hero={hero} contentReady={!token || !loading}>
      {renderBody()}
      <TunggakanInvoiceDialog
        warga={selectedWarga}
        rt={data?.rt ?? null}
        period={period}
        onClose={() => setSelectedWarga(null)}
      />
    </ShareReportShell>
  );
}

// ----------------------------------------------------------------------
// Ringkasan RT-wide di atas kartu tabel: satu stat tile nominal saja — idiom yang
// sama dengan mini dashboard Beranda. Hitungan warga & breakdown bulanan/insidentil
// sengaja tidak di sini — angkanya sudah muncul di footer tabel dan dialog detail warga.
// Beda dari Beranda: tile di sini tidak clickable — tunggakan tidak punya halaman
// tujuan seperti saldo/warga di Beranda.

function TunggakanDigest({ summary }: { summary: { total: number } }) {
  const { t } = useTranslate('share-report');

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
      <StatTile label={t('tunggakan.summary.total')} sx={STAT_TILE_ORNAMENT_SX}>
        <FitAmount value={summary.total} variant="h2" sx={STAT_AMOUNT_LG_SX} />
      </StatTile>
    </Card>
  );
}

// ----------------------------------------------------------------------

function TunggakanSkeleton() {
  return (
    <Stack spacing={SHARE_CARD_SPACING}>
      {/* Bentuk sama dengan TunggakanDigest: satu stat tile */}
      <Card sx={{ mt: SHARE_HERO_CENTERED_CARD_MT, position: 'relative', zIndex: 1 }}>
        <Stack direction="row" sx={[STAT_TILE_SX, STAT_TILE_ORNAMENT_SX]}>
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Skeleton width="52%" height={16} />
            <Skeleton width="78%" height={40} />
          </Box>
        </Stack>
      </Card>

      <Card sx={{ position: 'relative', zIndex: 1 }}>
        <Stack sx={{ p: SHARE_CARD_PAD, gap: 1 }}>
          <Skeleton width={200} height={32} />
          <Box
            sx={{
              gap: 1,
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 7fr) minmax(0, 3fr)',
            }}
          >
            <Skeleton variant="rounded" height={40} />
            <Skeleton variant="rounded" height={40} />
          </Box>
        </Stack>
        <Stack direction="row" sx={{ gap: 3, justifyContent: 'space-around' }}>
          <Skeleton width={90} height={40} />
          <Skeleton width={90} height={40} />
        </Stack>
        <Divider />
        <Stack divider={<Divider />}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Stack key={i} sx={{ p: SHARE_CARD_PAD, gap: 1 }}>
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
