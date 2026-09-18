import Typography from '@mui/material/Typography';

import { useTranslate } from 'src/locales';

// Satu sumber aturan caption untuk semua footer publik RT Online.
export function ShareFooterCaption() {
  const { t } = useTranslate('share-report');

  return (
    <Typography
      variant="caption"
      sx={{
        color: 'text.secondary',
        textAlign: 'center',
        '@media (max-width: 599.95px)': {
          fontSize: 'clamp(8px, 2.3vw, 10px)',
          lineHeight: 1.2,
          whiteSpace: 'nowrap',
        },
        '@media (min-width: 345px) and (max-width: 362.95px)': {
          fontSize: '7px',
          letterSpacing: '-0.015em',
        },
        '@media (max-width: 344.95px)': {
          fontSize: '8px',
          whiteSpace: 'normal',
        },
      }}
    >
      {t('shell.sharedVia')}
    </Typography>
  );
}
