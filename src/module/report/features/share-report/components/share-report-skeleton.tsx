import type { SkeletonProps } from '@mui/material/Skeleton';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Container from '@mui/material/Container';
import MuiSkeleton from '@mui/material/Skeleton';

import { STAT_TILE_SX } from './stat-tile';
import { SharePhotoHeader } from './share-photo-header';
import {
  SHARE_ROW_PY,
  SHARE_CARD_PAD,
  SHARE_CARD_SPACING,
  SHARE_HERO_OVERLAP_MT,
  SHARE_HERO_CENTERED_CARD_MT,
} from './share-report-shell';

// ----------------------------------------------------------------------

export type ShareReportSkeletonVariant = 'home' | 'financial' | 'dues' | 'peraturan' | 'bukti';

type ShareReportSkeletonProps = SkeletonProps & {
  inverse?: boolean;
};

export function ShareReportSkeleton({
  sx,
  inverse = false,
  animation = 'wave',
  ...other
}: ShareReportSkeletonProps) {
  return (
    <MuiSkeleton
      aria-hidden
      animation={animation}
      sx={[
        {
          bgcolor: inverse ? 'rgba(255,255,255,0.28)' : undefined,
          '@media (prefers-reduced-motion: reduce)': {
            animation: 'none',
            '&::after': { animation: 'none' },
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...other}
    />
  );
}

// ----------------------------------------------------------------------

export function ShareReportRouteSkeleton({ variant }: { variant: ShareReportSkeletonVariant }) {
  // Keuangan memindahkan pager bulannya ke samping heading — banner-nya sekarang
  // identitas RT saja, sama seperti beranda.
  const hasControls = variant === 'dues';

  return (
    <Box
      component="main"
      aria-busy="true"
      sx={{
        minHeight: '100dvh',
        pb: { xs: 'calc(104px + env(safe-area-inset-bottom))', sm: 12 },
        bgcolor: 'background.neutral',
      }}
    >
      <SharePhotoHeader
        loading
        title={<ShareReportSkeleton inverse width={280} height={48} sx={{ maxWidth: '62vw' }} />}
        subtitle={
          <ShareReportSkeleton inverse width={210} height={22} sx={{ mt: 0.5, maxWidth: '48vw' }} />
        }
        action={<ShareReportSkeleton inverse variant="circular" width={40} height={40} />}
        controls={
          hasControls ? (
            <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
              <ShareReportSkeleton inverse variant="circular" width={32} height={32} />
              <ShareReportSkeleton inverse width={148} height={32} />
            </Stack>
          ) : undefined
        }
      />

      <Container maxWidth="lg" sx={{ py: { xs: 3, sm: 5 } }}>
        {variant === 'home' ? <HomeRouteSkeleton /> : null}
        {variant === 'financial' ? <FinancialRouteSkeleton /> : null}
        {variant === 'dues' ? <DuesRouteSkeleton /> : null}
        {variant === 'peraturan' ? <PeraturanPageSkeleton /> : null}
        {variant === 'bukti' ? <BuktiRouteSkeleton /> : null}
      </Container>

      <SkeletonBottomNav />
    </Box>
  );
}

// ----------------------------------------------------------------------

function HomeRouteSkeleton() {
  return (
    <Stack spacing={SHARE_CARD_SPACING}>
      {/* Bentuk sama dengan kartu stat Beranda: tile saldo + tile warga */}
      <Card
        sx={{
          mt: SHARE_HERO_OVERLAP_MT,
          position: 'relative',
          zIndex: 1,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(88px, max-content)',
        }}
      >
        <Stack direction="row" sx={STAT_TILE_SX}>
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <ShareReportSkeleton width="52%" height={16} />
            <ShareReportSkeleton width="78%" height={40} />
          </Box>
        </Stack>
        <Stack
          direction="row"
          sx={[STAT_TILE_SX, { borderLeft: '1px dashed', borderLeftColor: 'divider' }]}
        >
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <ShareReportSkeleton width={48} height={16} />
            <ShareReportSkeleton width={56} height={34} />
          </Box>
        </Stack>
      </Card>

      <Card sx={{ p: SHARE_CARD_PAD }}>
        {/* Judul kiri + toggle rentang kanan, tanpa subjudul */}
        <Stack
          direction="row"
          sx={{ gap: 1.5, alignItems: 'center', justifyContent: 'space-between' }}
        >
          <ShareReportSkeleton width={190} height={28} />
          <ShareReportSkeleton variant="rounded" width={148} height={36} sx={{ flexShrink: 0 }} />
        </Stack>
        <ShareReportSkeleton variant="rounded" height={300} sx={{ mt: 2 }} />
      </Card>

      {/* Bentuk sama dengan daftar Peraturan Warga: judul + 3 baris bergambar */}
      <Card>
        <Box sx={{ px: SHARE_CARD_PAD, pt: SHARE_CARD_PAD }}>
          <ShareReportSkeleton width={170} height={28} />
        </Box>
        <Stack divider={<Divider flexItem />} sx={{ px: SHARE_CARD_PAD, py: 0.5 }}>
          {[0, 1, 2].map((item) => (
            <Stack
              key={item}
              direction="row"
              sx={{ py: SHARE_ROW_PY, gap: 2, alignItems: 'center' }}
            >
              <ShareReportSkeleton
                variant="rounded"
                width={72}
                height={72}
                sx={{ flexShrink: 0 }}
              />
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <ShareReportSkeleton width="38%" height={18} />
                <ShareReportSkeleton width="78%" height={22} />
                <ShareReportSkeleton width="100%" height={16} />
              </Box>
            </Stack>
          ))}
        </Stack>
      </Card>
    </Stack>
  );
}

function FinancialRouteSkeleton() {
  return (
    <Stack spacing={SHARE_CARD_SPACING}>
      {/* Bentuk sama dengan SaldoDigest: satu stat tile nominal */}
      <Card sx={{ mt: SHARE_HERO_CENTERED_CARD_MT, position: 'relative', zIndex: 1 }}>
        <Stack direction="row" sx={STAT_TILE_SX}>
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <ShareReportSkeleton width="52%" height={16} />
            <ShareReportSkeleton width="78%" height={40} />
          </Box>
        </Stack>
      </Card>

      {/* Bentuk sama dengan ArusKasCard: header + pager, 2 tile, 3 baris ledger */}
      <Card>
        <Stack
          direction="row"
          sx={{
            p: SHARE_CARD_PAD,
            gap: 1.5,
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <ShareReportSkeleton width={120} height={22} />
          <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flexShrink: 0 }}>
            <ShareReportSkeleton variant="circular" width={34} height={34} />
            <ShareReportSkeleton width={148} height={28} sx={{ maxWidth: '26vw' }} />
            <ShareReportSkeleton variant="circular" width={34} height={34} />
          </Stack>
        </Stack>
        <Divider />
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          {[0, 1].map((item) => (
            <Stack key={item} direction="row" sx={STAT_TILE_SX}>
              {/* Ikut FlowTile: ikon sebaris label, isinya center */}
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Stack
                  direction="row"
                  sx={{ gap: 0.75, mb: 0.5, alignItems: 'center', justifyContent: 'center' }}
                >
                  <ShareReportSkeleton variant="circular" width={20} height={20} />
                  <ShareReportSkeleton width="52%" height={16} />
                </Stack>
                <ShareReportSkeleton width="70%" height={26} sx={{ mx: 'auto' }} />
              </Box>
            </Stack>
          ))}
        </Box>
        <Divider />
        <Stack divider={<Divider />}>
          {[0, 1, 2].map((item) => (
            <Stack
              key={item}
              direction="row"
              sx={{ px: SHARE_CARD_PAD, py: SHARE_ROW_PY, gap: 2, justifyContent: 'space-between' }}
            >
              <ShareReportSkeleton width="42%" height={18} />
              <ShareReportSkeleton width={112} height={18} />
            </Stack>
          ))}
        </Stack>
      </Card>

      {/* Dua kartu rincian: Pemasukan dan Pengeluaran */}
      {[0, 1].map((sectionIndex) => (
        <Card key={sectionIndex}>
          <Box sx={{ p: SHARE_CARD_PAD }}>
            <ShareReportSkeleton width={200} height={22} />
          </Box>
          <Divider />
          <Stack divider={<Divider />}>
            {[0, 1, 2, 3, 4].map((rowIndex) => (
              <Stack
                key={rowIndex}
                direction="row"
                sx={{
                  px: SHARE_CARD_PAD,
                  py: SHARE_ROW_PY,
                  gap: 2,
                  justifyContent: 'space-between',
                }}
              >
                <ShareReportSkeleton width="42%" height={18} />
                <ShareReportSkeleton width={112} height={18} />
              </Stack>
            ))}
          </Stack>
        </Card>
      ))}
    </Stack>
  );
}

// Skeleton halaman baca peraturan (layout reader baru: bar + area PDF full).
// Dipakai saat peraturan belum ditemukan di daftar (masih loading / resolving).
export function PeraturanPageSkeleton() {
  return (
    <Box
      component="main"
      data-peraturan-root
      sx={{ minHeight: '100dvh', pb: 'calc(76px + env(safe-area-inset-bottom))', bgcolor: 'background.neutral' }}
    >
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          bgcolor: 'primary.main',
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Container maxWidth="lg">
          <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center', minHeight: 56 }}>
            <ShareReportSkeleton inverse variant="circular" width={36} height={36} />
            <ShareReportSkeleton inverse width={92} height={14} sx={{ borderRadius: 1 }} />
            <ShareReportSkeleton inverse width="42%" height={20} sx={{ ml: 1 }} />
          </Stack>
        </Container>
      </Box>
      <Box sx={{ p: { xs: 2, sm: 3 } }}>
        <ShareReportSkeleton variant="rounded" sx={{ width: 1, height: { xs: '82dvh', sm: 640 } }} />
      </Box>
      <SkeletonBottomNav />
    </Box>
  );
}

// Dipakai juga oleh halaman bukti pembayaran selagi buktinya diambil dari BE.
export function BuktiRouteSkeleton() {
  // Bentuk sama dengan struk bukti: kop, judul + status, baris keterangan,
  // rincian per bulan, lalu total. Lebarnya dikunci selebar kertasnya (460)
  // supaya tidak melar lebih lebar dari struk yang menggantikannya.
  return (
    <Card
      sx={{
        mx: 'auto',
        maxWidth: 460,
        mt: { xs: -8, sm: -9, md: -11 },
        position: 'relative',
        zIndex: 1,
      }}
    >
      <Stack sx={{ px: SHARE_CARD_PAD, py: 3, gap: 2 }}>
        <Stack sx={{ gap: 0.5, alignItems: 'center' }}>
          <ShareReportSkeleton width={180} height={20} />
          <ShareReportSkeleton width={120} height={16} />
        </Stack>

        <Divider sx={{ borderStyle: 'dashed' }} />

        <Stack sx={{ gap: 0.5, alignItems: 'center' }}>
          <ShareReportSkeleton width={160} height={22} />
          <ShareReportSkeleton variant="rounded" width={76} height={24} />
          <ShareReportSkeleton width={200} height={20} />
        </Stack>

        <Stack>
          {[0, 1, 2, 3].map((item) => (
            <Stack
              key={item}
              direction="row"
              sx={{ py: SHARE_ROW_PY / 2, gap: 2, justifyContent: 'space-between' }}
            >
              <ShareReportSkeleton width={72} height={16} />
              <ShareReportSkeleton width={140} height={16} />
            </Stack>
          ))}
        </Stack>

        <Divider sx={{ borderStyle: 'dashed' }} />

        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <ShareReportSkeleton width={64} height={22} />
          <ShareReportSkeleton width={120} height={30} />
        </Stack>

        <ShareReportSkeleton width="70%" height={14} sx={{ mx: 'auto' }} />
      </Stack>
    </Card>
  );
}

function DuesRouteSkeleton() {
  return (
    <Stack spacing={SHARE_CARD_SPACING}>
      {/* Bentuk sama dengan TunggakanDigest: satu stat tile total */}
      <Card sx={{ mt: SHARE_HERO_CENTERED_CARD_MT, position: 'relative', zIndex: 1 }}>
        <Stack direction="row" sx={STAT_TILE_SX}>
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <ShareReportSkeleton width="52%" height={16} />
            <ShareReportSkeleton width="78%" height={40} />
          </Box>
        </Stack>
      </Card>

      <ShareReportSkeleton width={260} height={32} />

      <Card>
        {/* Bentuk sama dengan kartu Tunggakan: search di atas, lalu dua tab selebar kartu */}
        <Box sx={{ p: SHARE_CARD_PAD }}>
          <ShareReportSkeleton variant="rounded" height={40} />
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          {[0, 1].map((item) => (
            <Stack
              key={item}
              sx={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
            >
              <ShareReportSkeleton width={96} height={20} />
            </Stack>
          ))}
        </Box>
        <Divider />
        <Stack divider={<Divider />}>
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <Stack key={item} sx={{ p: SHARE_CARD_PAD, gap: 1 }}>
              <ShareReportSkeleton width="45%" height={18} />
              <Stack direction="row" sx={{ gap: 2, justifyContent: 'space-between' }}>
                <ShareReportSkeleton width="30%" height={16} />
                <ShareReportSkeleton width={82} height={16} />
              </Stack>
            </Stack>
          ))}
        </Stack>
      </Card>
    </Stack>
  );
}

function SkeletonBottomNav() {
  return (
    <Box
      aria-hidden
      sx={{
        left: '50%',
        bottom: { xs: 'max(12px, env(safe-area-inset-bottom))', sm: 20 },
        width: 'calc(100% - 24px)',
        maxWidth: 760,
        p: { xs: 0.5, sm: 0.75 },
        display: 'grid',
        position: 'fixed',
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 999,
        boxShadow: '0 12px 40px rgba(15, 23, 42, 0.14), 0 2px 8px rgba(15, 23, 42, 0.06)',
        transform: 'translateX(-50%)',
        gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
      }}
    >
      {[0, 1, 2, 3].map((item) => (
        <Stack
          key={item}
          sx={{
            gap: 0.5,
            minHeight: { xs: 56, sm: 62 },
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ShareReportSkeleton variant="circular" width={22} height={22} />
          <ShareReportSkeleton width={72} height={14} sx={{ maxWidth: '72%' }} />
        </Stack>
      ))}
    </Box>
  );
}
