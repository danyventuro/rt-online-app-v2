import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Portal from '@mui/material/Portal';
import { styled } from '@mui/material/styles';
import Typography from '@mui/material/Typography';

import { useTranslate } from 'src/locales';
import { Iconify } from 'src/shared/ui/iconify';

// ----------------------------------------------------------------------
// Shown instead of redirecting to sign-in when checkUserSession() gives up
// after transient (non-401/403) failures — see AuthState.sessionCheckFailed.
// Tokens are still valid; this is "couldn't confirm right now", not a real
// logout, so the user gets a retry instead of being bounced to the login page.

type Props = {
  onRetry: () => void;
  onSignOut: () => void;
};

export function SessionCheckError({ onRetry, onSignOut }: Props) {
  const { t } = useTranslate('auth');

  return (
    <Portal>
      <Wrapper>
        <Stack spacing={2} sx={{ maxWidth: 360, textAlign: 'center', alignItems: 'center' }}>
          <Iconify icon="solar:danger-triangle-bold" width={48} sx={{ color: 'warning.main' }} />
          <Typography variant="h6">{t('sessionCheckError.title')}</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t('sessionCheckError.detail')}
          </Typography>
          <Stack direction="row" spacing={1.5} sx={{ pt: 1 }}>
            <Button variant="outlined" color="inherit" onClick={onSignOut}>
              {t('sessionCheckError.signOut')}
            </Button>
            <Button variant="contained" onClick={onRetry}>
              {t('sessionCheckError.retry')}
            </Button>
          </Stack>
        </Stack>
      </Wrapper>
    </Portal>
  );
}

// ----------------------------------------------------------------------

const Wrapper = styled('div')(({ theme }) => ({
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: 9998,
  display: 'flex',
  position: 'fixed',
  alignItems: 'center',
  justifyContent: 'center',
  padding: theme.spacing(3),
  backgroundColor: theme.vars.palette.background.default,
}));
