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

export function useSharePeraturan(token: string | null) {
  const [state, setState] = useState<State>(INITIAL);

  const load = useCallback(async () => {
    // Token belum resolve (mode slug: profil RT masih di-fetch) — JANGAN
    // panggil BE dan JANGAN sentuh state. getPeraturan(null) balik [] seketika,
    // loading jadi false, dan kartu di beranda berkedip ke "belum ada
    // peraturan" sebelum token datang. Pola sama dengan useShareTunggakan():
    // biarkan loading bertahan sampai pemanggil mengirim token.
    if (!token) return;

    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await getPeraturan(token);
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
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, refresh: load };
}
