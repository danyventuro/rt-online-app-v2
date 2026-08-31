import { Outlet, Navigate, useParams, useLocation } from 'react-router';

import { paths } from 'src/routes/paths';

import { AdminLayout } from 'src/layouts/admin-layout';

import { useAdminAuth } from '../hooks/use-admin-auth';

export function AdminGuard() {
  const { slug } = useParams() as { slug?: string };
  const location = useLocation();
  const { isLoggedIn } = useAdminAuth(slug);

  if (!slug) return <Navigate to={paths.share.root} replace />;

  if (!isLoggedIn) return <Navigate to={paths.admin.login(slug)} replace />;

  const isPeraturan = location.pathname.includes('/peraturan');
  const isProfil = location.pathname.endsWith('/profil');
  const isWhatsapp = location.pathname.endsWith('/whatsapp');
  const isPaket = location.pathname.includes('/paket');

  const getTitle = () => {
    if (isProfil) return 'Profil RT';
    if (isWhatsapp) return 'WhatsApp';
    if (isPaket) return 'Paket';
    if (isPeraturan) return 'Peraturan Warga';
    return 'Kelola RT';
  };

  const getBackTo = () => {
    const match = location.pathname.match(/^\/([^/]+)\/admin/);
    const slugMatch = match?.[1];
    if (!slugMatch) return '/';
    if (location.pathname.includes('/paket/qris')) return `/${slugMatch}/admin/paket`;
    return `/${slugMatch}/admin`;
  };

  return (
    <AdminLayout
      title={getTitle()}
      showBackButton={isPeraturan || isProfil || isWhatsapp || isPaket}
      backTo={getBackTo()}
    >
      <Outlet />
    </AdminLayout>
  );
}
