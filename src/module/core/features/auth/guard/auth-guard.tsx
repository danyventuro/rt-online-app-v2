import { useState, useEffect } from 'react';

import { paths } from 'src/routes/paths';
import { useRouter, usePathname } from 'src/routes/hooks';

import { SplashScreen } from 'src/shared/ui/loading-screen';

import { useAuthContext } from '../hooks';
import { SessionCheckError } from './session-check-error';

type AuthGuardProps = {
  children: React.ReactNode;
};

export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();

  const { authenticated, loading, sessionCheckFailed, checkUserSession, signOut } =
    useAuthContext();

  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    if (loading) return;
    // Couldn't confirm the session (transient BE failure) — tokens are still
    // valid, so don't redirect to sign-in. SessionCheckError below offers a
    // retry instead.
    if (sessionCheckFailed) return;

    if (!authenticated) {
      const queryString = new URLSearchParams({ returnTo: pathname }).toString();
      router.replace(`${paths.auth.jwt.signIn}?${queryString}`);
      return;
    }

    setIsChecking(false);
  }, [authenticated, loading, sessionCheckFailed, pathname, router]);

  if (sessionCheckFailed) {
    return <SessionCheckError onRetry={checkUserSession} onSignOut={() => signOut()} />;
  }

  if (isChecking) {
    return <SplashScreen />;
  }

  return <>{children}</>;
}
