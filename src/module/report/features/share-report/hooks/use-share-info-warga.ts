import type { InfoWarga } from '../types';

import { useState, useEffect, useCallback } from 'react';

import { getInfoWarga } from '../api';

type State = {
  data: InfoWarga[];
  loading: boolean;
  error: string | null;
};

const INITIAL: State = { data: [], loading: true, error: null };

export function useShareInfoWarga(token: string | null, slug: string | null = null) {
  const [state, setState] = useState<State>(INITIAL);

  const load = useCallback(async () => {
    if (!token && !slug) return;

    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await getInfoWarga(slug);
      setState({ data, loading: false, error: null });
    } catch (e) {
      setState({ data: [], loading: false, error: (e as Error).message });
    }
  }, [token, slug]);

  useEffect(() => {
    void load();
  }, [load]);

  return { ...state, reload: load };
}
