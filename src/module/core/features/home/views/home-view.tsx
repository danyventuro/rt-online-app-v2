import type { AnnouncementCategory } from '../data/mock';

import dayjs from 'dayjs';
import { useState } from 'react';
import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import Divider from '@mui/material/Divider';
import { useTheme } from '@mui/material/styles';
import IconButton from '@mui/material/IconButton';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { BarChart } from '@mui/x-charts/BarChart';

import { CONFIG } from 'src/shared/config';
import { useTranslate } from 'src/locales';
import { Label } from 'src/shared/ui/label';
import { Iconify } from 'src/shared/ui/iconify';
import { fRupiah, fNumberID, fRupiahCompact } from 'src/shared/utils/format-number';

import { useAuthContext } from '../../auth/hooks';
import {
  WEEK_LABELS,
  monthlyCash,
  announcements,
  berandaSummary,
  announcementCount,
} from '../data/mock';

// ----------------------------------------------------------------------

const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);

const CATEGORY_COLOR: Record<AnnouncementCategory, 'info' | 'success' | 'warning' | 'primary'> = {
  kegiatan: 'info',
  keuangan: 'success',
  keamanan: 'warning',
  umum: 'primary',
};

export function HomeView() {
  const { t } = useTranslate('home');
  const theme = useTheme();
  const { user } = useAuthContext();

  const name = user?.full_name || user?.username || '';

  // Month selector — last dataset entry is the current month.
  const lastIdx = monthlyCash.length - 1;
  const [idx, setIdx] = useState(lastIdx);
  const monthDate = dayjs().add(idx - lastIdx, 'month');
  const monthLabel = monthDate.format('MMMM YYYY');
  const month = monthlyCash[idx];

  const series = [
    { key: 'iuran', data: month.iuran, color: theme.palette.info.main },
    { key: 'operasional', data: month.operasional, color: theme.palette.primary.main },
    { key: 'pengeluaran', data: month.pengeluaran, color: theme.palette.error.main },
  ] as const;

  const heroBg =
    `linear-gradient(180deg, ${varAlpha('0 0 0', 0.1)} 0%, ${varAlpha('0 0 0', 0.72)} 100%), ` +
    `url(${CONFIG.assetsDir}/assets/background/background-4.jpg)`;

  const statCards = [
    {
      key: 'saldoKas',
      value: fRupiah(berandaSummary.saldoKas),
      icon: 'solar:wad-of-money-bold' as const,
      color: 'primary' as const,
      wide: true,
    },
    {
      key: 'hunian',
      value: fNumberID(berandaSummary.hunian),
      icon: 'solar:home-angle-bold-duotone' as const,
      color: 'success' as const,
      wide: false,
    },
    {
      key: 'warga',
      value: fNumberID(berandaSummary.warga),
      icon: 'solar:users-group-rounded-bold' as const,
      color: 'info' as const,
      wide: false,
    },
  ];

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      {/* Hero */}
      <Box
        sx={{
          p: { xs: 2.5, md: 3 },
          display: 'flex',
          overflow: 'hidden',
          borderRadius: 2,
          color: 'common.white',
          minHeight: { xs: 180, md: 200 },
          flexDirection: 'column',
          justifyContent: 'flex-start',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundImage: heroBg,
        }}
      >
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Box sx={{ position: 'relative', flexShrink: 0 }}>
            <Avatar
              alt={name}
              sx={{ width: 56, height: 56, border: '2px solid', borderColor: 'common.white' }}
            >
              {name.charAt(0).toUpperCase()}
            </Avatar>
            <Label
              color="info"
              variant="filled"
              sx={{
                px: 0.75,
                bottom: -6,
                height: 20,
                position: 'absolute',
                left: '50%',
                transform: 'translateX(-50%)',
              }}
            >
              {berandaSummary.unitCode}
            </Label>
          </Box>

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h6" noWrap>
              {name ? t('greeting', { name }) : t('greetingGuest')}
            </Typography>
            <Typography variant="body2" noWrap sx={{ opacity: 0.85 }}>
              {berandaSummary.rtName}
            </Typography>
          </Box>

          <IconButton
            aria-label={t('notifications')}
            sx={{ color: 'common.white', bgcolor: varAlpha('255 255 255', 0.16) }}
          >
            <Iconify icon="solar:bell-bing-bold" width={22} />
          </IconButton>
        </Stack>
      </Box>

      {/* Saldo / Hunian / Warga — overlaps the hero bottom edge */}
      <Box
        sx={{
          gap: 2,
          mt: { xs: -4, md: -5 },
          zIndex: 1,
          display: 'grid',
          position: 'relative',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)' },
        }}
      >
        {statCards.map((s) => (
          <Card
            key={s.key}
            sx={{
              p: { xs: 2, md: 2.5 },
              gap: 1.5,
              display: 'flex',
              alignItems: 'center',
              gridColumn: s.wide ? { xs: '1 / -1', sm: 'auto' } : 'auto',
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
                color: `${s.color}.main`,
                bgcolor: varAlpha(theme.vars.palette[s.color].mainChannel, 0.12),
              }}
            >
              <Iconify icon={s.icon} width={24} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="caption" noWrap sx={{ color: 'text.secondary' }}>
                {t(s.key)}
              </Typography>
              <Typography variant="h6" noWrap>
                {s.value}
              </Typography>
            </Box>
          </Card>
        ))}
      </Box>

      {/* Month selector */}
      <Card
        sx={{
          mt: 3,
          py: 0.5,
          px: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <IconButton
          aria-label={t('period.prev')}
          disabled={idx === 0}
          onClick={() => setIdx((v) => Math.max(0, v - 1))}
        >
          <Iconify icon="eva:arrow-ios-back-fill" width={22} />
        </IconButton>
        <Typography variant="subtitle1" sx={{ textTransform: 'capitalize' }}>
          {monthLabel}
        </Typography>
        <IconButton
          aria-label={t('period.next')}
          disabled={idx === lastIdx}
          onClick={() => setIdx((v) => Math.min(lastIdx, v + 1))}
        >
          <Iconify icon="eva:arrow-ios-forward-fill" width={22} />
        </IconButton>
      </Card>

      {/* Chart + Pengumuman */}
      <Box
        sx={{
          mt: 3,
          gap: 3,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(12, 1fr)' },
        }}
      >
        {/* overflow/zIndex so the hover tooltip escapes the card and paints above Pengumuman */}
        <Card
          sx={{
            gridColumn: { md: 'span 8' },
            overflow: 'visible',
            position: 'relative',
            zIndex: 2,
          }}
        >
          <CardHeader title={t('chart.title')} subheader={t('chart.subtitle')} />
          <Box sx={{ px: 1, pt: 1 }}>
            <BarChart
              height={300}
              hideLegend
              borderRadius={6}
              xAxis={[{ data: [...WEEK_LABELS], scaleType: 'band' }]}
              yAxis={[{ valueFormatter: fRupiahCompact }]}
              series={series.map((s) => ({
                data: [...s.data],
                label: t(`chart.${s.key}`),
                color: s.color,
                valueFormatter: (v: number | null) => (v == null ? '' : fRupiah(v)),
              }))}
              margin={{ left: 8, right: 12, top: 16, bottom: 24 }}
            />
          </Box>

          {/* Monthly totals */}
          <Box
            sx={{
              gap: 1,
              p: { xs: 2, md: 3 },
              pt: 2,
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              borderTop: (th) => `dashed 1px ${th.vars.palette.divider}`,
            }}
          >
            {series.map((s) => (
              <Box key={s.key}>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mb: 0.5 }}>
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      bgcolor: s.color,
                      flexShrink: 0,
                    }}
                  />
                  <Typography variant="caption" noWrap sx={{ color: 'text.secondary' }}>
                    {t(`totals.${s.key}`)}
                  </Typography>
                </Stack>
                <Typography variant="subtitle1" noWrap>
                  {fRupiah(sum([...s.data]))}
                </Typography>
              </Box>
            ))}
          </Box>
        </Card>

        <Card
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
                <span>{t('pengumuman.title')}</span>
                <Label color="error" variant="filled">
                  {announcementCount}
                </Label>
              </Stack>
            }
            action={
              <Typography
                variant="button"
                sx={{ color: 'primary.main', cursor: 'pointer', whiteSpace: 'nowrap' }}
              >
                {t('pengumuman.seeAll')}
              </Typography>
            }
          />
          {/* md: absolute-fill so the list scrolls and the card matches the chart height; xs: flows */}
          <Box sx={{ position: 'relative', flexGrow: 1, minHeight: { xs: 'auto', md: 0 } }}>
            <Stack
              divider={<Divider flexItem />}
              sx={{
                px: 3,
                py: 0.5,
                inset: 0,
                position: { md: 'absolute' },
                overflowY: 'auto',
              }}
            >
              {announcements.map((a) => (
                <Stack key={a.id} spacing={0.75} sx={{ py: 2 }}>
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: 'center', justifyContent: 'space-between' }}
                  >
                    <Label color={CATEGORY_COLOR[a.category]} variant="soft">
                      {t(`category.${a.category}`)}
                    </Label>
                    <Typography variant="caption" sx={{ color: 'text.disabled' }}>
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
    </Box>
  );
}
