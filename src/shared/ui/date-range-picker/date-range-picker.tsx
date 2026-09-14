import type { DateRangeValue } from './use-date-range-picker';

import { useRef, useState } from 'react';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Drawer from '@mui/material/Drawer';
import Popover from '@mui/material/Popover';
import TextField from '@mui/material/TextField';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import useMediaQuery from '@mui/material/useMediaQuery';
import InputAdornment from '@mui/material/InputAdornment';
import FormHelperText from '@mui/material/FormHelperText';
import { DateCalendar, dateCalendarClasses } from '@mui/x-date-pickers/DateCalendar';

import { useTranslate } from 'src/locales';
import { Iconify } from 'src/shared/ui/iconify';

import { RangePickerDay } from './range-picker-day';
import { formatDateRangeLabel } from './format-range-label';
import { DATE_RANGE_PRESETS, useDateRangePicker } from './use-date-range-picker';

// ----------------------------------------------------------------------

type Variant = 'auto' | 'calendar' | 'input';

type Props = {
  startDate: string;
  endDate: string;
  onApply: (value: DateRangeValue) => void;
  triggerLabel?: string;
  fullWidth?: boolean;
  variant?: Variant; // Kept for backwards compatibility but not used for layout logic
};

export function DateRangePicker({
  startDate,
  endDate,
  onApply,
  triggerLabel,
  fullWidth,
  variant,
}: Props) {
  const theme = useTheme();
  const { t } = useTranslate('common');
  
  // Responsive: smUp is >= 600px (Desktop/Tablet), !smUp is Mobile
  const smUp = useMediaQuery(theme.breakpoints.up('sm'));

  const triggerRef = useRef<HTMLDivElement>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const picker = useDateRangePicker({ startDate, endDate, onApply });

  const handlePresetClick = (preset: Parameters<typeof picker.onApplyPreset>[0]) => {
    picker.onApplyPreset(preset);
  };

  const formatted = formatDateRangeLabel(startDate, endDate);
  const label = formatted ?? triggerLabel ?? t('dateRange.placeholder');

  const handleOpen = () => {
    if (triggerRef.current) setAnchorEl(triggerRef.current);
    picker.onOpen();
  };

  const handleClose = () => {
    picker.onClose();
    setAnchorEl(null);
  };

  const renderPresets = () => (
    <Box
      sx={{
        display: 'flex',
        gap: 1,
        ...(smUp
          ? { flexWrap: 'wrap', p: 2, pt: 0, justifyContent: 'center' }
          : { overflowX: 'auto', whiteSpace: 'nowrap', pb: 1, pt: 1, px: 2, '&::-webkit-scrollbar': { display: 'none' } }),
      }}
    >
      {DATE_RANGE_PRESETS.map((preset) => {
        const active = picker.activePreset === preset;
        return (
          <Chip
            key={preset}
            label={t(`dateRange.presets.${preset}`)}
            size="small"
            color={active ? 'primary' : 'default'}
            variant={active ? 'filled' : 'outlined'}
            onClick={() => handlePresetClick(preset)}
            sx={{ flexShrink: 0 }}
          />
        );
      })}
    </Box>
  );

  const renderCalendar = () => (
    <Box 
      sx={{ 
        px: 1, 
        pb: 1,
        display: 'flex', 
        justifyContent: 'center', 
        [`& .${dateCalendarClasses.root}`]: { 
          width: '100%', 
          maxWidth: smUp ? 340 : '100%', 
          maxHeight: 'auto' 
        } 
      }}
    >
      <DateCalendar
        defaultValue={picker.pendingStart || undefined}
        onChange={picker.onDayClick}
        slots={{ day: RangePickerDay }}
        slotProps={{
          day: {
            start: picker.pendingStart,
            end: picker.pendingEnd,
            hovered: picker.hoveredDay,
            onDayHover: picker.onDayHover,
          } as Record<string, unknown>,
        }}
      />
    </Box>
  );

  const renderActions = () => (
    <Stack direction="row" alignItems="center" spacing={1} sx={{ p: 2, pt: smUp ? 0 : 2 }}>
      <Button color="inherit" onClick={picker.onReset}>
        {t('dateRange.actions.reset')}
      </Button>
      <Box sx={{ flex: 1 }} />
      <Button color="inherit" onClick={handleClose}>
        {t('actions.cancel')}
      </Button>
      <Button
        variant="contained"
        color="primary"
        onClick={() => {
          picker.onApply();
          setAnchorEl(null);
        }}
        disabled={picker.error || !picker.pendingStart || !picker.pendingEnd}
      >
        {t('dateRange.actions.apply')}
      </Button>
    </Stack>
  );

  return (
    <>
      <TextField
        ref={triggerRef}
        value={label}
        onClick={handleOpen}
        placeholder={t('dateRange.placeholder')}
        slotProps={{
          inputLabel: { shrink: true },
          input: {
            readOnly: true,
            endAdornment: (
              <InputAdornment position="end">
                <Iconify icon="solar:calendar-date-bold" />
              </InputAdornment>
            ),
            sx: { cursor: 'pointer' },
          },
          htmlInput: { sx: { cursor: 'pointer' } },
        }}
        sx={{
          ...(fullWidth ? { width: '100%' } : { minWidth: 260 }),
          '& .MuiInputBase-root': { cursor: 'pointer' },
        }}
      />

      {smUp ? (
        <Popover
          open={picker.open}
          anchorEl={anchorEl}
          onClose={handleClose}
          sx={{ zIndex: theme.zIndex.modal + 100 }}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
          transformOrigin={{ vertical: 'top', horizontal: 'left' }}
          transitionDuration={{
            enter: theme.transitions.duration.shortest,
            exit: theme.transitions.duration.shortest - 80,
          }}
          slotProps={{
            paper: {
              sx: {
                mt: 0.75,
                borderRadius: 1.5,
                boxShadow: theme.vars.customShadows.dropdown,
                width: 360,
                overflow: 'hidden',
              },
            },
          }}
        >
          {renderCalendar()}
          {picker.error && (
            <FormHelperText error sx={{ px: 2, pb: 1, textAlign: 'center' }}>
              {t('dateRange.errors.endBeforeStart')}
            </FormHelperText>
          )}
          {renderPresets()}
          {renderActions()}
        </Popover>
      ) : (
        <Drawer
          anchor="bottom"
          open={picker.open}
          onClose={handleClose}
          sx={{ zIndex: theme.zIndex.modal + 100 }}
          PaperProps={{
            sx: {
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16,
              maxHeight: '90dvh',
              pb: 'env(safe-area-inset-bottom)',
            },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 2, pb: 1 }}>
            <Typography variant="h6">{t('dateRange.title')}</Typography>
            <IconButton size="small" onClick={handleClose}>
              <Iconify icon="mingcute:close-line" width={18} />
            </IconButton>
          </Box>
          
          {renderPresets()}
          
          <Box sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
            {renderCalendar()}
            {picker.error && (
              <FormHelperText error sx={{ px: 2, pb: 1, textAlign: 'center' }}>
                {t('dateRange.errors.endBeforeStart')}
              </FormHelperText>
            )}
          </Box>

          {renderActions()}
        </Drawer>
      )}
    </>
  );
}
