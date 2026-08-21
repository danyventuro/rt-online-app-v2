import type { AuthState, SignInParams, SignUpParams, AuthContextValue } from '../../types';

import { useRef, useMemo, useState, useEffect, useCallback } from 'react';

import { CONFIG } from 'src/shared/config';
import { getGoogleIdToken } from 'src/shared/lib/firebase';
import { invalidateAllCompanyCaches } from 'src/shared/lib/cache-registry';
import { configureAxiosAuth, refreshTokensDeduped } from 'src/shared/lib/axios';

import * as authApi from '../../api';
import { AuthContext } from '../auth-context';
import {
  setTokens,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setActiveCompanyId,
  getActiveCompanyId,
  isAccessTokenExpired,
} from './utils';

type Props = {
  children: React.ReactNode;
};

const INITIAL_STATE: AuthState = {
  loading: true,
  user: null,
  company: null,
  client: null,
  roles: [],
  permissions: [],
  isSuperAdmin: false,
  companyVersion: 0,
  sessionCheckFailed: false,
};

const MAX_SESSION_CHECK_RETRIES = 3;
const SESSION_CHECK_RETRY_DELAY_MS = 1500;
const REFRESH_RETRY_DELAY_MS = 1000;
const MAX_REFRESH_RETRIES = 2;

export function AuthProvider({ children }: Props) {
  const [state, setState] = useState<AuthState>(INITIAL_STATE);
  const retryCountRef = useRef(0);
  // Counter retry khusus 401/403 — terpisah dari retryCountRef (transien)
  // supaya urutan error campuran tidak saling memakan jatah retry.
  const authRetryRef = useRef(0);
  // Handle semua setTimeout retry; dibersihkan saat provider unmount supaya
  // tidak ada setState/clearTokens pada komponen yang sudah lepas (HMR).
  const retryTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Selalu menunjuk checkUserSession terbaru; diisi setelah definisinya di bawah.
  const sessionCheckRef = useRef<() => void>(() => {});

  const scheduleSessionRetry = useCallback((delayMs: number) => {
    const id = setTimeout(() => {
      retryTimersRef.current = retryTimersRef.current.filter((timer) => timer !== id);
      sessionCheckRef.current();
    }, delayMs);
    retryTimersRef.current.push(id);
  }, []);

  useEffect(
    () => () => {
      retryTimersRef.current.forEach(clearTimeout);
      retryTimersRef.current = [];
    },
    []
  );

  const applySignOut = useCallback(() => {
    clearTokens();
    setState({ ...INITIAL_STATE, loading: false });
  }, []);

  const resolveActiveCompanyId = useCallback(async (): Promise<string | null> => {
    const saved = getActiveCompanyId();
    if (saved) return saved;

    try {
      const companies = await authApi.getMyCompanies();
      if (companies.length === 0) return null;

      const primary = companies.find((c) => c.is_primary);
      const owner = companies.find((c) => c.is_owner);
      return (primary ?? owner ?? companies[0]).id;
    } catch (error) {
      console.error('[auth] failed to list companies:', error);
      return null;
    }
  }, []);

  const refreshRetryRef = useRef(0);

  const checkUserSession = useCallback(async () => {
    const accessToken = getAccessToken();
    const refreshToken = getRefreshToken();

    if (!accessToken && !refreshToken) {
      if (CONFIG.useLocalData) {
        const res = await authApi.signIn({ login: '', password: '' });
        setTokens(res.access_token, res.refresh_token);
        setActiveCompanyId(res.company?.id ?? null);
        setState({
          loading: false,
          user: res.user,
          company: res.company,
          client: res.client,
          roles: res.roles,
          permissions: res.permissions,
          isSuperAdmin: true,
          companyVersion: 0,
          sessionCheckFailed: false,
        });
        return;
      }
      setState({ ...INITIAL_STATE, loading: false });
      return;
    }

    try {
      if (!accessToken || isAccessTokenExpired(accessToken)) {
        if (!refreshToken) {
          applySignOut();
          return;
        }
        try {
          // Lewat jalur dedup yang sama dengan interceptor 401 — refresh
          // paralel dengan rotasi one-time-use bikin sesi mati saat refresh.
          const tokens = await refreshTokensDeduped();
          setTokens(tokens.access_token, tokens.refresh_token);
          refreshRetryRef.current = 0;
        } catch (refreshError) {
          const refreshStatus = (refreshError as { status?: number }).status;
          // Retry refresh on transient errors (non-401) up to MAX_REFRESH_RETRIES
          if (
            refreshStatus !== 401 &&
            refreshStatus !== 403 &&
            refreshRetryRef.current < MAX_REFRESH_RETRIES
          ) {
            refreshRetryRef.current += 1;
            scheduleSessionRetry(REFRESH_RETRY_DELAY_MS * refreshRetryRef.current);
            return;
          }
          applySignOut();
          return;
        }
      }

      const me = await authApi.getMe();
      // Sesi terkonfirmasi — reset kedua counter retry supaya siklus error
      // berikutnya (mis. token expired lagi besok) dapat jatah retry penuh.
      retryCountRef.current = 0;
      authRetryRef.current = 0;

      if (!me.company) {
        const targetCompanyId = await resolveActiveCompanyId();
        if (targetCompanyId) {
          try {
            const res = await authApi.switchCompany(targetCompanyId);
            setTokens(res.access_token, res.refresh_token);
            setActiveCompanyId(res.company.id);
            setState({
              loading: false,
              user: me.user,
              company: res.company,
              client: me.client,
              roles: res.roles,
              permissions: res.permissions,
              isSuperAdmin: me.is_super_admin,
              companyVersion: 0,
              sessionCheckFailed: false,
            });
            return;
          } catch (switchError) {
            console.error('[auth] failed to restore active company:', switchError);
            setActiveCompanyId(null);
          }
        }
      } else {
        setActiveCompanyId(me.company.id);
      }

      setState({
        loading: false,
        user: me.user,
        company: me.company,
        client: me.client,
        roles: me.roles,
        permissions: me.permissions,
        isSuperAdmin: me.is_super_admin,
        companyVersion: 0,
        sessionCheckFailed: false,
      });
    } catch (error) {
      console.error('[auth] session check failed:', error);
      const status = (error as { status?: number }).status;
      if (status === 401 || status === 403) {
        // Retry once on 401/403 — the token may have been refreshed by a
        // concurrent interceptor between the failed getMe() and here.
        if (authRetryRef.current < 1) {
          authRetryRef.current += 1;
          scheduleSessionRetry(SESSION_CHECK_RETRY_DELAY_MS);
          return;
        }
        applySignOut();
      } else if (retryCountRef.current < MAX_SESSION_CHECK_RETRIES) {
        // Transient error (network/server hiccup) — keep tokens and retry
        // instead of forcing a logout on a refresh blip.
        retryCountRef.current += 1;
        scheduleSessionRetry(SESSION_CHECK_RETRY_DELAY_MS);
      } else {
        // Gave up after 3 tries — tokens are untouched (not a real logout),
        // but we can't confirm the session either. AuthGuard reads this to
        // show a retry screen instead of redirecting to sign-in.
        retryCountRef.current = 0;
        setState((prev) => ({ ...prev, loading: false, sessionCheckFailed: true }));
      }
    }
  }, [applySignOut, resolveActiveCompanyId, scheduleSessionRetry]);

  sessionCheckRef.current = checkUserSession;

  useEffect(() => {
    configureAxiosAuth({
      getAccessToken,
      getRefreshToken,
      onRefresh: async (refreshToken) => {
        const tokens = await authApi.refreshTokens(refreshToken);
        setTokens(tokens.access_token, tokens.refresh_token);
        return tokens;
      },
      onUnauthorized: () => {
        applySignOut();
      },
    });

    checkUserSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signIn = useCallback(async (params: SignInParams) => {
    const res = await authApi.signIn(params);
    setTokens(res.access_token, res.refresh_token);
    setActiveCompanyId(res.company?.id ?? null);
    setState({
      loading: false,
      user: res.user,
      company: res.company,
      client: res.client,
      roles: res.roles,
      permissions: res.permissions,
      isSuperAdmin: false,
      companyVersion: 0,
      sessionCheckFailed: false,
    });
  }, []);

  const signUp = useCallback(
    async (params: SignUpParams) => {
      await authApi.signUp(params);
      await signIn({ login: params.email, password: params.password });
    },
    [signIn]
  );

  const signInWithGoogle = useCallback(async () => {
    const idToken = await getGoogleIdToken();
    const res = await authApi.signInWithGoogle({ id_token: idToken });
    setTokens(res.access_token, res.refresh_token);
    setActiveCompanyId(res.company?.id ?? null);
    setState({
      loading: false,
      user: res.user,
      company: res.company,
      client: res.client,
      roles: res.roles,
      permissions: res.permissions,
      isSuperAdmin: false,
      companyVersion: 0,
      sessionCheckFailed: false,
    });
    return { isNewUser: res.is_new_user };
  }, []);

  const signOut = useCallback(
    async (options?: { allDevices?: boolean }) => {
      try {
        if (options?.allDevices) {
          await authApi.logoutAll();
        } else {
          const refreshToken = getRefreshToken();
          if (refreshToken) {
            await authApi.logout(refreshToken);
          }
        }
      } catch (error) {
        console.error('[auth] sign out api failed:', error);
      } finally {
        applySignOut();
      }
    },
    [applySignOut]
  );

  const switchCompany = useCallback(async (companyId: string) => {
    const res = await authApi.switchCompany(companyId);
    setTokens(res.access_token, res.refresh_token);
    setActiveCompanyId(res.company.id);
    invalidateAllCompanyCaches();
    setState((prev) => ({
      ...prev,
      company: res.company,
      roles: res.roles,
      permissions: res.permissions,
      companyVersion: prev.companyVersion + 1,
    }));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      authenticated: !state.loading && !!state.user,
      unauthenticated: !state.loading && !state.user,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      switchCompany,
      checkUserSession,
    }),
    [state, signIn, signUp, signInWithGoogle, signOut, switchCompany, checkUserSession]
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
