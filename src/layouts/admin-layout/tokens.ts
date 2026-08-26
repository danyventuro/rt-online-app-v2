// ==========================================
// DESIGN SYSTEM TOKENS — Admin Panel
// Modern SaaS Dashboard + Mobile-first
// ==========================================

export const adminTokens = {
  colors: {
    primary: {
      main: '#2563EB',
      hover: '#1D4ED8',
      light: '#EFF6FF',
      border: '#BFDBFE',
    },
    background: '#F8FAFC',
    surface: '#FFFFFF',
    text: {
      primary: '#0F172A',
      secondary: '#64748B',
    },
    border: '#E2E8F0',
    success: {
      main: '#16A34A',
      bg: '#F0FDF4',
    },
    warning: '#F59E0B',
    danger: {
      main: '#EF4444',
      bg: '#FEF2F2',
    },
  },
  borderRadius: {
    card: '16px',
    component: '12px',
    button: '12px',
    pill: '999px',
  },
  spacing: {
    desktop: '24px',
    mobile: '16px',
  },
  container: {
    desktop: '960px',
    tablet: '760px',
  },
  header: {
    desktop: '64px',
    mobile: '56px',
  },
} as const;

// Reusable sx props for admin components
export const adminSx = {
  // Card styles
  card: {
    bgcolor: 'common.white',
    borderRadius: 3,
    border: '1px solid',
    borderColor: 'grey.200',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
    overflow: 'hidden' as const,
  },
  cardSection: {
    borderBottom: '1px solid',
    borderColor: 'grey.200',
  },

  // Button styles
  primaryButton: {
    bgcolor: 'primary.main',
    color: 'common.white',
    borderRadius: 2,
    fontWeight: 600,
    textTransform: 'none' as const,
    '&:hover': {
      bgcolor: 'primary.dark',
    },
  },
  dangerButton: {
    bgcolor: 'error.lighter',
    color: 'error.main',
    borderRadius: 2,
    fontWeight: 600,
    textTransform: 'none' as const,
    '&:hover': {
      bgcolor: 'error.light',
    },
  },

  // Input styles
  input: {
    '& .MuiOutlinedInput-root': {
      borderRadius: 2,
      fontSize: 14,
    },
  },

  // Section header
  sectionHeader: {
    mb: 2,
  },

  // Badge
  badge: {
    px: 1.5,
    py: 0.5,
    borderRadius: 1,
    fontSize: 11,
    fontWeight: 600,
    textTransform: 'uppercase' as const,
  },
} as const;
