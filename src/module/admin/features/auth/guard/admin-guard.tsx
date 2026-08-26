import { Outlet, Navigate, useParams } from 'react-router';

import { paths } from 'src/routes/paths';

import { useAdminAuth } from '../hooks/use-admin-auth';

export function AdminGuard() {
  const { slug } = useParams() as { slug?: string };
  const { isLoggedIn } = useAdminAuth(slug);

  if (!slug) return <Navigate to={paths.share.root} replace />;

  if (!isLoggedIn) return <Navigate to={paths.admin.login(slug)} replace />;

  return <Outlet />;
}
