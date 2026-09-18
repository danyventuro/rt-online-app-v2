import Typography from '@mui/material/Typography';

import { useTranslate } from 'src/locales';

// Dipakai semua footer publik agar perilaku mobile tidak berbeda antar halaman.
export function ShareFooterCaption() {
  const { t } = useTranslate('share-report');

  return (
    <Typography
      variant="caption"
      sx={{
        color: 'text.secondary',
        textAlign: 'center',
        '@media (max-width: 599.95px)': {
          fontSize: '11px',
          lineHeight: 1.2,
        },
      }}
    >
      {t('shell.sharedVia')}
    </Typography>
  );
}
