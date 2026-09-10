import type { RouteObject } from 'react-router';

import { lazy } from 'react';

import { authRoutes } from './auth';
import { adminRoutes } from './admin';
import { shareRoutes } from './share';
import { dashboardRoutes } from './dashboard';
import { whatsappRoutes } from './whatsapp';

// ----------------------------------------------------------------------

const Page404 = lazy(() => import('src/module/core/features/error/pages/404'));

export const routesSection: RouteObject[] = [
  // Auth
  ...authRoutes,

  // Admin RT (per-tenant, guard per slug)
  ...adminRoutes,

  // Public share reports (token-based, no auth). Memiliki root '/' — index
  // route-nya me-render home share langsung, tanpa redirect.
  ...shareRoutes,

  // WhatsApp standalone reports
  ...whatsappRoutes,

  // Dashboard (mounted at '/')
  ...dashboardRoutes,

  // No match
  { path: '*', element: <Page404 /> },
];
