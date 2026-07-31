import type { TypographyProps } from '@mui/material/Typography';

import { useRef, useState, useLayoutEffect } from 'react';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import { fRupiah, fRupiahCompact } from 'src/shared/utils/format-number';

// ----------------------------------------------------------------------

// Show full nominal (Rp37.350.000) when it fits; fall back to compact (Rp37,4 jt) only
// when the column can't hold it. A hidden probe always measures the full string, so the
// visible choice never feeds back into the measurement (no shrink/grow oscillation).
export function FitAmount({ value, sx, ...props }: { value: number } & TypographyProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const [compact, setCompact] = useState(false);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const probe = probeRef.current;
    if (!wrap || !probe) return undefined;
    const measure = () => setCompact(probe.scrollWidth > wrap.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [value]);

  return (
    <Box ref={wrapRef} sx={{ minWidth: 0, position: 'relative' }}>
      <Typography noWrap sx={sx} {...props}>
        {compact ? fRupiahCompact(value) : fRupiah(value)}
      </Typography>
      {/* off-screen probe measuring the full nominal width */}
      <Typography
        ref={probeRef}
        aria-hidden
        noWrap
        sx={{ ...sx, position: 'absolute', visibility: 'hidden', pointerEvents: 'none', top: 0 }}
        {...props}
      >
        {fRupiah(value)}
      </Typography>
    </Box>
  );
}
