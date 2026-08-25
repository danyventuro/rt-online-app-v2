import type { Peraturan } from '../types';

import i18n from 'i18next';
import { useState, useEffect, useCallback } from 'react';

import { getPeraturan } from '../api';

// ----------------------------------------------------------------------
// Daftar peraturan warga dari BE — dipakai kartu di beranda dan halaman baca
// (yang mencari peraturannya di daftar ini, BE belum punya endpoint per-id).

type State = {
  data: Peraturan[];
  loading: boolean;
  error: string | null;
};

const INITIAL: State = { data: [], loading: true, error: null };

export function useSharePeraturan() {
  const [state, setState] = useState<State>(INITIAL);

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await getPeraturan();
      setState({ data, loading: false, error: null });
    } catch (err) {
      setState({
        data: [],
        loading: false,
        error:
          err instanceof Error && err.message
            ? err.message
            : i18n.t('share-report:errors.loadData'),
      });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, refresh: load };
}
