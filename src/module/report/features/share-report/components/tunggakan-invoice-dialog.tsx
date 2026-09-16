import type { ShareRt, TunggakanWarga } from '../types';

import dayjs from 'dayjs';
import { varAlpha } from 'minimal-shared/utils';
import { useId, useRef, useMemo, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Drawer from '@mui/material/Drawer';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import GlobalStyles from '@mui/material/GlobalStyles';

import { useTranslate } from 'src/locales';
import { Label } from 'src/shared/ui/label';
import { fRupiah } from 'src/shared/utils/format-number';

import { parseMonth } from '../api';
import { WargaIdentity } from './warga-identity';
import { ShareReportIcon } from './share-report-icon';
import { useNoHubungUrl } from '../hooks/use-active-rt';
import { SHARE_ROW_PY, SHARE_CARD_PAD } from './share-report-shell';
import { ScallopEdge, PerforationBand, ReceiptWatermark, receiptSurfaceSx } from './receipt-paper';

// ----------------------------------------------------------------------

const AMOUNT_SX = {
  flexShrink: 0,
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums',
} as const;

// ----------------------------------------------------------------------
// Cetak.
const PRINT_INK = '#1c252e';

const receiptPrintStyles = {
  '@media print': {
    body: { overflow: 'visible !important' },
    '[data-share-report-root]': { display: 'none !important' },
    '.MuiDrawer-root': { position: 'static !important' },
    '.MuiDrawer-root .MuiBackdrop-root': { display: 'none !important' },
    '.MuiDrawer-paper': {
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
    '.MuiDrawer-paper *': {
      color: `${PRINT_INK} !important`,
      background: 'transparent !important',
      borderColor: '#919eab !important',
    },
  },
} as const;

// ----------------------------------------------------------------------

type Translate = (key: string, options?: Record<string, unknown>) => string;

// ----------------------------------------------------------------------

type DuesRow = { label: string; amount: number };

function buildMonthlyRows(months: { month: string; amount: number }[], t: Translate): DuesRow[] {
  const sorted = [...months].sort((a, b) => a.month.localeCompare(b.month));
  return sorted.map(({ month, amount }) => ({
    label: t('tunggakan.detail.monthlyItem', { month: dayjs(`${month}-01`).format('MMM YYYY') }),
    amount,
  }));
}

function buildDuesRows(warga: TunggakanWarga, period: string, t: Translate): DuesRow[] {
  if (warga.monthlyAmount <= 0) return [];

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
    return buildMonthlyRows(monthly, t);
  }

  if (warga.lastPaymentMonth) {
    const start = dayjs(`${warga.lastPaymentMonth}-01`).add(1, 'month');
    const count = dayjs(`${period}-01`).diff(start, 'month') + 1;

    if (count > 0 && warga.monthlyAmount % count === 0) {
      const rate = warga.monthlyAmount / count;
      return buildMonthlyRows(
        Array.from({ length: count }, (_, index) => ({
          month: start.add(index, 'month').format('YYYY-MM'),
          amount: rate,
        })),
        t
      );
    }
  }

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

function useDialogBackButton(open: boolean, onClose: () => void) {
  const pushed = useRef(false);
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
  period: string;
  onClose: () => void;
};

export function TunggakanInvoiceDialog({ warga, rt, period, onClose }: Props) {
  const { t } = useTranslate('share-report');
  const theme = useTheme();
  const shouldReduceMotion = false;
  const titleId = useId();
  const [lastWarga, setLastWarga] = useState<TunggakanWarga | null>(warga);

  useDialogBackButton(!!warga, onClose);

  useEffect(() => {
    if (warga) {
      setLastWarga(warga);
    }
  }, [warga]);

  const dialogWarga = warga ?? lastWarga;
  const waUrl = useNoHubungUrl(dialogWarga?.houseCode);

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
    <Drawer
      anchor="bottom"
      open={!!warga && warga.totalAmount > 0}
      onClose={onClose}
      aria-labelledby={titleId}
      sx={{ zIndex: theme.zIndex.modal }}
      transitionDuration={
        shouldReduceMotion
          ? 0
          : {
              enter: theme.transitions.duration.enteringScreen,
              exit: theme.transitions.duration.leavingScreen,
            }
      }
      SlideProps={{
        onExited: () => setLastWarga(null),
      }}
      PaperProps={{
        sx: {
          width: '100%',
          maxWidth: 600,
          mx: 'auto',
          maxHeight: '90dvh',
          borderRadius: '24px 24px 0 0',
          bgcolor: 'background.default',
          backgroundImage: 'none',
          boxShadow: 'none',
          px: { xs: 2, sm: 3 },
          pt: 1.5,
          pb: { xs: 'calc(24px + env(safe-area-inset-bottom))', sm: 4 },
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        },
      }}
    >
      {warga ? <GlobalStyles styles={receiptPrintStyles} /> : null}

      {dialogWarga ? (
        <>
          {/* Handle Drawer */}
          <Box
            onClick={onClose}
            sx={{
              width: 36,
              height: 5,
              minHeight: 5,
              flexShrink: 0,
              bgcolor: varAlpha(theme.vars.palette.grey['500Channel'], 0.48),
              borderRadius: 2.5,
              mx: 'auto',
              mb: 2.5,
              cursor: 'pointer',
            }}
          />

          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
              flexGrow: 1,
              flexShrink: 1,
              filter: `drop-shadow(0 8px 16px ${varAlpha(theme.vars.palette.common.blackChannel, 0.08)})`,
              bgcolor: 'transparent',
            }}
          >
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
              </Stack>

              <Box
                sx={{ mx: SHARE_CARD_PAD, mt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}
              />

              <Stack sx={{ px: SHARE_CARD_PAD, pt: 2, pb: 1.5, gap: 1.5 }}>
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
                  {dialogWarga.houseCode ? (
                    <Label variant="soft" color="primary" sx={{ flexShrink: 0 }}>
                      {dialogWarga.houseCode}
                    </Label>
                  ) : null}
                </Stack>
              </Stack>
            </Box>

            <PerforationBand />

            <Box
              sx={{
                p: 0,
                bgcolor: 'background.paper',
                flexGrow: 1,
                flexShrink: 1,
                overflowY: 'auto',
                minHeight: 0,
              }}
            >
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
            </Box>

            {paid ? null : (
              <Stack
                sx={{
                  ...receiptSurfaceSx,
                  px: SHARE_CARD_PAD,
                  pt: 2,
                  pb: 3,
                  flexShrink: 0,
                  breakInside: 'avoid',
                }}
              >
                <ReceiptWatermark />

                <Stack
                  direction="row"
                  sx={{ gap: 1, justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <Typography variant="subtitle1" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                    {t('tunggakan.detail.total')}
                  </Typography>
                  <Typography variant="h5" sx={{ color: 'primary.main', ...AMOUNT_SX }}>
                    {fRupiah(dialogWarga.totalAmount)}
                  </Typography>
                </Stack>
              </Stack>
            )}

            <ScallopEdge />
          </Box>

          {paid ? null : (
            <Box sx={{ mt: 3, flexShrink: 0 }}>
              <Link
                href={waUrl || '#'}
                target="_blank"
                rel="noopener"
                sx={{
                  m: 0,
                  gap: 1.5,
                  py: 1.5,
                  px: 2,
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  fontWeight: 700,
                  borderRadius: 2,
                  fontSize: 14,
                  textTransform: 'none',
                  textDecoration: 'none',
                  bgcolor: 'primary.main',
                  transition: 'background-color 0.2s',
                  '&:hover': {
                    bgcolor: 'primary.dark',
                  },
                  '@media print': { display: 'none' },
                }}
              >
                <ShareReportIcon name="whatsapp" width={20} />
                {t('tunggakan.detail.payCta')}
              </Link>
            </Box>
          )}
        </>
      ) : null}
    </Drawer>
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
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                {row.label}
              </Typography>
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
