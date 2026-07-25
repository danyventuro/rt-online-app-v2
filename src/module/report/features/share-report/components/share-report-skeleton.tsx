import type { SkeletonProps } from '@mui/material/Skeleton';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Container from '@mui/material/Container';
import MuiSkeleton from '@mui/material/Skeleton';

import { SharePhotoHeader } from './share-photo-header';
import { SHARE_CARD_SPACING, SHARE_HERO_OVERLAP_MT } from './share-report-shell';

// ----------------------------------------------------------------------

export type ShareReportSkeletonVariant = 'home' | 'financial' | 'dues';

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
  const hasControls = variant !== 'home';

  return (
    <Box
      component="main"
      aria-busy="true"
      sx={{
        minHeight: '100vh',
        pb: { xs: 'calc(104px + env(safe-area-inset-bottom))', sm: 12 },
        bgcolor: 'background.neutral',
      }}
    >
      <SharePhotoHeader
        title={
          <ShareReportSkeleton
            inverse
            width={variant === 'home' ? 280 : 230}
            height={48}
            sx={{ maxWidth: '62vw' }}
          />
        }
        subtitle={
          <ShareReportSkeleton inverse width={210} height={22} sx={{ mt: 0.5, maxWidth: '48vw' }} />
        }
        action={<ShareReportSkeleton inverse variant="circular" width={40} height={40} />}
        controls={
          hasControls ? (
            <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
              <ShareReportSkeleton inverse variant="circular" width={32} height={32} />
              <ShareReportSkeleton inverse width={148} height={32} />
              {variant === 'financial' ? (
                <ShareReportSkeleton inverse variant="circular" width={32} height={32} />
              ) : null}
            </Stack>
          ) : undefined
        }
      />

      <Container maxWidth="lg" sx={{ py: { xs: 3, sm: 5 } }}>
        {variant === 'home' ? <HomeRouteSkeleton /> : null}
        {variant === 'financial' ? <FinancialRouteSkeleton /> : null}
        {variant === 'dues' ? <DuesRouteSkeleton /> : null}
      </Container>

      <SkeletonBottomNav />
    </Box>
  );
}

// ----------------------------------------------------------------------

function HomeRouteSkeleton() {
  return (
    <Stack spacing={SHARE_CARD_SPACING}>
      <Card
        sx={{
          mt: SHARE_HERO_OVERLAP_MT,
          position: 'relative',
          zIndex: 1,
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
            direction="row"
            sx={{
              p: { xs: 2, md: 2.5 },
              gap: 1.5,
              minWidth: 0,
              alignItems: 'center',
              gridColumn: item === 0 ? { xs: '1 / -1', sm: 'auto' } : 'auto',
            }}
          >
            <ShareReportSkeleton variant="circular" width={44} height={44} />
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <ShareReportSkeleton width="52%" height={16} />
              <ShareReportSkeleton width="78%" height={item === 0 ? 32 : 26} />
            </Box>
          </Stack>
        ))}
      </Card>

      <Box
        sx={{
          gap: 3,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(12, 1fr)' },
        }}
      >
        <Card sx={{ p: 3, gridColumn: { md: 'span 8' } }}>
          <ShareReportSkeleton width={190} height={28} />
          <ShareReportSkeleton width={250} height={18} />
          <ShareReportSkeleton variant="rounded" height={300} sx={{ mt: 2 }} />
        </Card>

        <Card sx={{ p: 3, gridColumn: { md: 'span 4' } }}>
          <ShareReportSkeleton width={170} height={28} />
          <Stack divider={<Divider />} sx={{ mt: 2 }}>
            {[0, 1, 2, 3].map((item) => (
              <Box key={item} sx={{ py: 1.5 }}>
                <ShareReportSkeleton width="38%" height={18} />
                <ShareReportSkeleton width="78%" height={22} />
                <ShareReportSkeleton width="100%" height={16} />
              </Box>
            ))}
          </Stack>
        </Card>
      </Box>
    </Stack>
  );
}

function FinancialRouteSkeleton() {
  return (
    <Stack spacing={SHARE_CARD_SPACING}>
      {/* Bentuk sama dengan DigestCard: grid 3 tile (hero wide + 2 kecil) */}
      <Card
        sx={{
          mt: SHARE_HERO_OVERLAP_MT,
          position: 'relative',
          zIndex: 1,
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
            direction="row"
            sx={{
              p: { xs: 2, md: 2.5 },
              gap: 1.5,
              minWidth: 0,
              alignItems: 'center',
              gridColumn: item === 0 ? { xs: '1 / -1', sm: 'auto' } : 'auto',
            }}
          >
            <ShareReportSkeleton variant="circular" width={44} height={44} />
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <ShareReportSkeleton width="52%" height={16} />
              <ShareReportSkeleton width="78%" height={item === 0 ? 32 : 26} />
            </Box>
          </Stack>
        ))}
      </Card>

      {[4, 8, 4].map((rowCount, sectionIndex) => (
        <Card key={sectionIndex}>
          <Box sx={{ px: 2, py: 2 }}>
            <ShareReportSkeleton width={200} height={22} />
          </Box>
          <Divider />
          <Stack divider={<Divider />}>
            {Array.from({ length: rowCount }, (_, rowIndex) => (
              <Stack
                key={rowIndex}
                direction="row"
                sx={{ px: 2, py: 1.25, gap: 2, justifyContent: 'space-between' }}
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

function DuesRouteSkeleton() {
  return (
    <Stack spacing={SHARE_CARD_SPACING}>
      {/* Bentuk sama dengan TunggakanDigest: tile total + blok komposisi */}
      <Card
        sx={{
          mt: SHARE_HERO_OVERLAP_MT,
          position: 'relative',
          zIndex: 1,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) minmax(320px, 440px)' },
        }}
      >
        <Stack
          direction="row"
          sx={{ p: { xs: 2, md: 2.5 }, gap: 1.5, minWidth: 0, alignItems: 'center' }}
        >
          <ShareReportSkeleton variant="circular" width={44} height={44} />
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <ShareReportSkeleton width="52%" height={16} />
            <ShareReportSkeleton width="78%" height={32} />
            <ShareReportSkeleton width="46%" height={18} sx={{ mt: 0.5 }} />
          </Box>
        </Stack>
        <Stack sx={{ p: { xs: 2, md: 2.5 }, gap: 1, minWidth: 0, justifyContent: 'center' }}>
          <ShareReportSkeleton width={120} height={14} />
          <ShareReportSkeleton variant="rounded" height={10} />
          <Box sx={{ gap: 0.5, display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)' }}>
            {[0, 1, 2, 3].map((item) => (
              <ShareReportSkeleton key={item} height={20} />
            ))}
          </Box>
        </Stack>
      </Card>

      <Card>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          sx={{ alignItems: { md: 'center' }, justifyContent: 'space-between' }}
        >
          <Stack direction="row" sx={{ px: 2, gap: 3, minHeight: 64, alignItems: 'center' }}>
            {[0, 1, 2].map((item) => (
              <ShareReportSkeleton key={item} width={72} height={36} />
            ))}
          </Stack>
          <Box sx={{ p: 2, pl: { md: 1 }, flex: { md: '0 0 360px' } }}>
            <ShareReportSkeleton height={40} />
          </Box>
        </Stack>
        <Divider />
        <Stack divider={<Divider />}>
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <Stack key={item} sx={{ p: 2, gap: 1 }}>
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
