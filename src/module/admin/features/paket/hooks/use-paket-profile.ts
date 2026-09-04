import { useState, useEffect, useCallback } from 'react';

import { toSubscriptionStatus, type SubscriptionStatus } from 'src/module/admin/utils/subscription-status';

import { getAccountProfile, type AccountProfile } from '../api';

const CACHE_PREFIX = 'paket_profile_cache';

function tenantKey(): string {
  if (typeof window === 'undefined') return 'anonymous';
  try {
    const raw = localStorage.getItem('rtonline.active_rt');
    const parsed = raw ? JSON.parse(raw) as { slug?: string } : null;
    return parsed?.slug || 'anonymous';
  } catch {
    return 'anonymous';
  }
}

function cacheKey(): string {
  return `${CACHE_PREFIX}.${tenantKey()}`;
}

function clearAllProfileCaches() {
  if (typeof window === 'undefined') return;
  try {
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) sessionStorage.removeItem(k);
    }
  } catch {
    // ignore
  }
}

function getCachedProfile(slug?: string): AccountProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(slug ? `${CACHE_PREFIX}.${slug}` : cacheKey());
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setCachedProfile(profile: AccountProfile, slug?: string) {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(slug ? `${CACHE_PREFIX}.${slug}` : cacheKey(), JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function usePaketProfile(slugOverride?: string) {
  const key = slugOverride || cacheKey();
  const [data, setData] = useState<AccountProfile | null>(() => getCachedProfile(slugOverride));
  const [loading, setLoading] = useState(() => !getCachedProfile(slugOverride));
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const hasCache = !!getCachedProfile(slugOverride);
    if (!hasCache) setLoading(true);
    setError(null);
    try {
      const res = await getAccountProfile();
      setData(res);
      setCachedProfile(res, slugOverride);
      // Safety: if API says 'aktif' but old cache had 'free', purge all
      // stale profile caches to prevent cross-tenant data leaks.
      if (res.paket && res.paket !== 'free') {
        clearAllProfileCaches();
        setCachedProfile(res, slugOverride);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [slugOverride]);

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

  // Beri akses slug/key agar caller bisa invalidate cache untuk tenant ini.
  const invalidateCache = useCallback(() => {
    setData(null);
    setLoading(true);
    try {
      sessionStorage.removeItem(key);
    } catch {
      // ignore
    }
    void refresh();
  }, [key, refresh]);

  const status: SubscriptionStatus = toSubscriptionStatus(data);

  return { data, loading, error, refresh, status, invalidateCache, clearAllProfileCaches };
}
