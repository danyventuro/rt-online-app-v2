import type { RtProfile } from '../types';

import i18n from 'i18next';
import { useState, useEffect, useCallback } from 'react';

import { getRtProfileBySlug } from '../api';

// ----------------------------------------------------------------------

type State = {
  data: RtProfile | null;
  loading: boolean;
  error: string | null;
};

const INITIAL: State = { data: null, loading: true, error: null };

export function useShareRtProfile(slug: string | null) {
  const [state, setState] = useState<State>(INITIAL);

  const load = useCallback(async () => {
    if (!slug) {
      setState({ data: null, loading: false, error: null });
      return;
    }
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await getRtProfileBySlug(slug);
      setState({
        data,
        loading: false,
        error: data ? null : i18n.t('share-report:errors.loadData'),
      });
    } catch (err) {
      setState({
        data: null,
        loading: false,
        error:
          err instanceof Error && err.message
            ? err.message
            : i18n.t('share-report:errors.loadData'),
      });
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, refresh: load };
}
