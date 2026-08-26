import type { RouteObject } from 'react-router';

import { lazy } from 'react';
import { Navigate } from 'react-router';

import { paths } from 'src/routes/paths';

import { authRoutes } from './auth';
import { adminRoutes } from './admin';
import { shareRoutes } from './share';
import { dashboardRoutes } from './dashboard';

// ----------------------------------------------------------------------

const Page404 = lazy(() => import('src/module/core/features/error/pages/404'));

export const routesSection: RouteObject[] = [
  // Root → public share home
  { index: true, element: <Navigate to={paths.share.root} replace /> },

  // Auth
  ...authRoutes,

  // Admin RT (per-tenant, guard per slug)
  ...adminRoutes,

  // Public share reports (token-based, no auth)
  ...shareRoutes,

  // Dashboard (mounted at '/')
  ...dashboardRoutes,

  // No match
  { path: '*', element: <Page404 /> },
];
