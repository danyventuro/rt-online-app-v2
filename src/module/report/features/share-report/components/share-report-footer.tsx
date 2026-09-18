import type { Theme, SxProps } from '@mui/material/styles';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';

import { CONFIG } from 'src/shared/config';

import { ShareFooterCaption } from './share-footer-caption';

type ShareReportFooterProps = {
  sx?: SxProps<Theme>;
};

// Satu blok footer untuk seluruh halaman publik agar ritme garis, logo, dan caption sama.
export function ShareReportFooter({ sx }: ShareReportFooterProps) {
  return (
    <Stack component="footer" sx={[{ mt: { xs: 4, sm: 4 }, alignItems: 'center' }, ...(Array.isArray(sx) ? sx : [sx])]}>
      <Divider flexItem sx={{ mb: { xs: 4, sm: 3 } }} />
      <Box
        component="img"
        alt="RT Online"
        src={`${CONFIG.assetsDir}/logo/rtonline-logo.png`}
        sx={{ height: 28, mb: 1.5 }}
      />
      <ShareFooterCaption />
    </Stack>
  );
}
