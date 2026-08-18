import type { RtProfile } from '../types';

import { useState, useEffect, useCallback } from 'react';

// ----------------------------------------------------------------------
// Which RT the current share session is looking at — set once on a
// successful password login (share-gate.tsx) or on landing on a /:slug/beranda
// link directly (share-home-view.tsx), read by every other share page/the
// bottom nav so they don't fetch/show RT id=1's data under a different RT's
// session. sessionStorage (not React context): the gate and the pages it
// unlocks are separate route subtrees, no shared provider between them today,
// and "per-tab, gone on close" matches the gate's own "refresh = locked
// again" behavior.

const KEY = 'rtonline.active_rt';

export function getActiveRt(): RtProfile | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as RtProfile) : null;
  } catch {
    return null;
  }
}

export function setActiveRt(profile: RtProfile): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    // Private browsing / storage disabled — session just won't remember
    // across pages; pages default to "assume id=1" (see useActiveRt callers).
  }
}

export function useActiveRt(): RtProfile | null {
  const [profile, setProfile] = useState<RtProfile | null>(getActiveRt);

  // Route change = full remount of the page components that call this hook
  // (see routes/sections/share.tsx), so re-reading on mount is enough to
  // pick up a value written by the page that navigated here — no event
  // plumbing needed for the common case. The listener below only covers a
  // second tab writing the same session's storage.
  const refresh = useCallback(() => setProfile(getActiveRt()), []);
  useEffect(() => {
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [refresh]);

  return profile;
}
