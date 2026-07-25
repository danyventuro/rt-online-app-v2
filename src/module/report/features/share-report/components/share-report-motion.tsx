import type { ReactNode } from 'react';
import type { BoxProps } from '@mui/material/Box';
import type { Variants, MotionProps } from 'framer-motion';

import { useRef, useEffect } from 'react';
import { m, useReducedMotion } from 'framer-motion';

import Box from '@mui/material/Box';

// ----------------------------------------------------------------------

const ENTER_DURATION = 0.22;
const STAGGER_DELAY = 0.024;
const ENTER_EASE = [0.22, 1, 0.36, 1] as const;
const SWAP_EASE = [0.23, 1, 0.32, 1] as const;

const containerVariants: Variants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: STAGGER_DELAY,
    },
  },
};

export const shareReportMotionItemVariants: Variants = {
  initial: {
    y: 8,
    opacity: 0,
  },
  animate: {
    y: 0,
    opacity: 1,
    transition: {
      duration: ENTER_DURATION,
      ease: ENTER_EASE,
    },
  },
};

const headerMotionItemVariants: Variants = {
  initial: {
    y: -6,
    opacity: 0,
  },
  animate: {
    y: 0,
    opacity: 1,
    transition: {
      duration: ENTER_DURATION,
      ease: ENTER_EASE,
    },
  },
};

// ----------------------------------------------------------------------

const swapVariants: Variants = {
  initial: (direction: number = 0) => ({
    y: direction * 4,
    opacity: 0,
    filter: 'blur(1.5px)',
  }),
  animate: {
    y: 0,
    opacity: 1,
    filter: 'blur(0px)',
    transition: {
      duration: 0.16,
      ease: SWAP_EASE,
    },
  },
};

type ShareReportSwapProps = BoxProps & {
  valueKey: string | number;
  direction?: number;
  children: ReactNode;
};

/**
 * A short, reduced-motion-aware transition for small values and icons.
 * Keep large panels and keyboard-driven result lists instant.
 */
export function ShareReportSwap({
  sx,
  valueKey,
  direction = 0,
  children,
  ...other
}: ShareReportSwapProps) {
  const shouldReduceMotion = useReducedMotion();
  const hasMounted = useRef(false);
  const shouldAnimate = hasMounted.current && !shouldReduceMotion;

  useEffect(() => {
    hasMounted.current = true;
  }, []);

  return (
    <Box
      key={valueKey}
      component={m.span}
      custom={direction}
      variants={swapVariants}
      initial={shouldAnimate ? 'initial' : false}
      animate={shouldAnimate ? 'animate' : undefined}
      sx={[
        {
          minWidth: 0,
          display: 'inline-flex',
          alignItems: 'inherit',
          justifyContent: 'inherit',
          '@media print': {
            opacity: '1 !important',
            filter: 'none !important',
            transform: 'none !important',
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...other}
    >
      {children}
    </Box>
  );
}

// ----------------------------------------------------------------------

type ShareReportFirstLoadProps = BoxProps &
  MotionProps & {
    ready?: boolean;
    children: ReactNode;
  };

export function ShareReportFirstLoad({
  ready = true,
  children,
  ...other
}: ShareReportFirstLoadProps) {
  const shouldReduceMotion = useReducedMotion();
  const hasRevealed = useRef(false);
  const shouldAnimate = ready && !hasRevealed.current && !shouldReduceMotion;

  useEffect(() => {
    if (ready) {
      hasRevealed.current = true;
    }
  }, [ready]);

  return (
    <Box
      key={ready ? 'ready' : 'pending'}
      component={m.div}
      variants={containerVariants}
      initial={shouldAnimate ? 'initial' : false}
      animate="animate"
      {...other}
    >
      {children}
    </Box>
  );
}

// ----------------------------------------------------------------------

type ShareReportMotionItemProps = BoxProps &
  MotionProps & {
    header?: boolean;
    children: ReactNode;
  };

export function ShareReportMotionItem({
  sx,
  header = false,
  children,
  ...other
}: ShareReportMotionItemProps) {
  return (
    <Box
      component={m.div}
      data-share-report-motion="item"
      variants={header ? headerMotionItemVariants : shareReportMotionItemVariants}
      sx={[
        {
          '@media print': {
            opacity: '1 !important',
            transform: 'none !important',
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...other}
    >
      {children}
    </Box>
  );
}
