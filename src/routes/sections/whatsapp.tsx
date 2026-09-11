import type { RouteObject } from 'react-router';

import { lazy, Suspense } from 'react';

import { ShareReportRouteSkeleton } from 'src/module/report/features/share-report/components/share-report-skeleton';

const WhatsAppLaporanKeuanganPage = lazy(() => import('src/module/report/features/share-report/pages/whatsapp-laporan-keuangan'));
const ShortUrlRedirectPage = lazy(() => import('src/module/report/features/share-report/pages/shorturl-redirect'));

export const whatsappRoutes: RouteObject[] = [
  {
    path: 's',
    children: [
      {
        path: ':code',
        element: (
          <Suspense fallback={<ShareReportRouteSkeleton variant="financial" />}>
            <ShortUrlRedirectPage />
          </Suspense>
        ),
      },
    ],
  },
  {
    path: 'wa',
    children: [
      {
        path: 'laporan-keuangan',
        element: (
          <Suspense fallback={<ShareReportRouteSkeleton variant="financial" />}>
            <WhatsAppLaporanKeuanganPage />
          </Suspense>
        ),
      },
    ],
  },
];
