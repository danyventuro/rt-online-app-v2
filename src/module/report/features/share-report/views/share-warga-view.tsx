import type { TunggakanWarga } from '../types';

import { m } from 'framer-motion';
import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Stack from '@mui/material/Stack';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';

import { useTranslate } from 'src/locales';
import { Label } from 'src/shared/ui/label';

import { berandaSummary } from '../data/beranda';
import { useShareTunggakan } from '../hooks/use-share-tunggakan';
import { ShareReportIcon } from '../components/share-report-icon';
import { shareReportMotionItemVariants } from '../components/share-report-motion';
import {
  ShareReportShell,
  ShareReportMessage,
  SHARE_CARD_SPACING,
} from '../components/share-report-shell';
import {
  SharePhotoHeader,
  SharePhotoPrintAction,
  formatShareRtIdentity,
} from '../components/share-photo-header';

// ----------------------------------------------------------------------
// Public resident directory reached from the beranda "Warga" stat card. Same
// full-bleed header as beranda; content is the residents split per blok with a
// synthetic "Semua" tab (default) that flattens every blok. Name + house code
// only — a clean directory, not the arrears report.

const ALL_TAB = 'all';

type Props = {
  token: string | null;
};

export function ShareWargaView({ token }: Props) {
  const { t } = useTranslate('share-report');
  const theme = useTheme();
  const mdUp = useMediaQuery(theme.breakpoints.up('md'));

  const params = useMemo(() => (token ? { token } : null), [token]);
  const { data, loading, error, refresh } = useShareTunggakan(params);

  const [selected, setSelected] = useState<string>(ALL_TAB);

  const bloks = useMemo(() => data?.bloks ?? [], [data?.bloks]);
  const wargaAll = useMemo(() => bloks.flatMap((b) => b.items), [bloks]);
  const shown =
    selected === ALL_TAB ? wargaAll : (bloks.find((b) => b.code === selected)?.items ?? wargaAll);

  const rtIdentity = formatShareRtIdentity(data?.rt) ?? berandaSummary.perumahan;

  const hero = (
    <SharePhotoHeader
      title={t('warga.title')}
      subtitle={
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
      }
      action={<SharePhotoPrintAction label={t('shell.print')} />}
    />
  );

  const renderBody = () => {
    if (!token) {
      return <DirectoryMessage icon="danger" color="error" title={t('shell.invalidLink')} />;
    }
    if (error) {
      return (
        <DirectoryMessage
          icon="danger"
          color="error"
          title={t('shell.loadFailed')}
          detail={error}
          onRetry={refresh}
        />
      );
    }
    if (loading || !data) {
      return null; // Suspense/route skeleton covers the first paint.
    }
    if (wargaAll.length === 0) {
      return <DirectoryMessage icon="users-group-rounded" color="info" title={t('warga.empty')} />;
    }

    return (
      <Stack spacing={SHARE_CARD_SPACING}>
        <Card
          component={m.div}
          data-share-report-motion="item"
          variants={shareReportMotionItemVariants}
          sx={{ overflow: 'hidden' }}
        >
          <Tabs
            value={selected}
            onChange={(_, value: string) => setSelected(value)}
            variant="scrollable"
            scrollButtons={mdUp ? 'auto' : false}
            allowScrollButtonsMobile
            sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}
          >
            <Tab
              value={ALL_TAB}
              sx={{ minHeight: 64, textTransform: 'none' }}
              label={<TabLabel title={t('warga.allTab')} count={wargaAll.length} t={t} />}
            />
            {bloks.map((blok) => (
              <Tab
                key={blok.code}
                value={blok.code}
                sx={{ minHeight: 64, textTransform: 'none' }}
                label={<TabLabel title={blok.code} count={blok.items.length} t={t} />}
              />
            ))}
          </Tabs>

          <Box
            sx={{
              p: { xs: 2, md: 2.5 },
              gap: 1.5,
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, minmax(0, 1fr))',
                md: 'repeat(3, minmax(0, 1fr))',
              },
            }}
          >
            {shown.map((warga) => (
              <WargaTile key={warga.id} warga={warga} />
            ))}
          </Box>
        </Card>
      </Stack>
    );
  };

  return (
    <ShareReportShell title={t('warga.title')} hero={hero} contentReady={!token || !loading}>
      {renderBody()}
    </ShareReportShell>
  );
}

// ----------------------------------------------------------------------

function TabLabel({
  title,
  count,
  t,
}: {
  title: string;
  count: number;
  t: (key: string, opts?: Record<string, unknown>) => string;
}) {
  return (
    <Stack sx={{ alignItems: 'center', gap: 0.25 }}>
      <Typography variant="subtitle2">{title}</Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {t('warga.count', { count })}
      </Typography>
    </Stack>
  );
}

function WargaTile({ warga }: { warga: TunggakanWarga }) {
  return (
    <Stack
      direction="row"
      sx={{
        p: 1.5,
        gap: 1,
        minWidth: 0,
        alignItems: 'flex-start',
        borderRadius: 1.5,
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Typography variant="subtitle2" sx={{ minWidth: 0, flexGrow: 1 }}>
        {warga.name}
      </Typography>
      {warga.houseCode ? (
        <Label variant="soft" color="primary" sx={{ mt: '2px', flexShrink: 0 }}>
          {warga.houseCode}
        </Label>
      ) : null}
    </Stack>
  );
}

function DirectoryMessage(props: {
  icon: 'danger' | 'users-group-rounded';
  color: 'error' | 'info';
  title: string;
  detail?: string | null;
  onRetry?: () => void;
}) {
  return <ShareReportMessage {...props} />;
}
