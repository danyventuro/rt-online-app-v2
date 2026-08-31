import { useState, useEffect, useCallback } from 'react';

import { getAccountProfile, type AccountProfile } from '../api';

const CACHE_KEY = 'paket_profile_cache';

function getCachedProfile(): AccountProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setCachedProfile(profile: AccountProfile) {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function usePaketProfile() {
  const [data, setData] = useState<AccountProfile | null>(() => getCachedProfile());
  const [loading, setLoading] = useState(() => !getCachedProfile());
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const hasCache = !!getCachedProfile();
    if (!hasCache) setLoading(true);
    setError(null);
    try {
      const res = await getAccountProfile();
      setData(res);
      setCachedProfile(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    const onFocus = () => refresh();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh]);

  return { data, loading, error, refresh };
}
