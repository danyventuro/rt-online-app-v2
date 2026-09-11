import type { RouteObject } from 'react-router';

import { lazy, Suspense } from 'react';

import { ShareReportRouteSkeleton } from 'src/module/report/features/share-report/components/share-report-skeleton';

const WhatsAppLaporanKeuanganPage = lazy(() => import('src/module/report/features/share-report/pages/whatsapp-laporan-keuangan'));

export const whatsappRoutes: RouteObject[] = [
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
