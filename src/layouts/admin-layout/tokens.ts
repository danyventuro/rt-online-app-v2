// ==========================================
// DESIGN SYSTEM TOKENS — Admin Panel
// Modern SaaS Dashboard + Mobile-first
// ==========================================

export const adminTokens = {
  colors: {
    primary: {
      main: '#3878B8',
      hover: '#235789',
      light: '#DCEBF9',
      border: '#88B2DD',
    },
    background: '#F4F6F8',
    surface: '#FFFFFF',
    text: {
      primary: '#1C252E',
      secondary: '#637381',
      disabled: '#919EAB',
    },
    border: 'rgba(145,158,171,0.20)',
    success: {
      main: '#22C55E',
      bg: '#D3FCD2',
    },
    warning: '#FFAB00',
    danger: {
      main: '#FF5630',
      bg: '#FFE9D5',
    },
    info: {
      main: '#00B8D9',
      bg: '#CAFDF5',
    },
    chart: {
      pemasukan: '#4C6FFF',
      pengeluaran: '#F5A524',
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
