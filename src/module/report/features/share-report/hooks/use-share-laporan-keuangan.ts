import type { LaporanKeuanganData, LaporanKeuanganParams } from '../types';

import i18n from 'i18next';
import { useMemo, useState, useEffect, useCallback } from 'react';

import { getLaporanKeuangan, getLaporanKeuanganWhatsapp } from '../api';

// ----------------------------------------------------------------------

type State = {
  data: LaporanKeuanganData | null;
  loading: boolean;
  error: string | null;
};

const INITIAL: State = { data: null, loading: true, error: null };

export function useShareLaporanKeuangan(params: LaporanKeuanganParams | null) {
  const key = JSON.stringify(params);
  const stableParams = useMemo(() => params, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const [state, setState] = useState<State>(INITIAL);

  const load = useCallback(async () => {
    if (!stableParams) return;
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = stableParams.isStandalone
        ? await getLaporanKeuanganWhatsapp(stableParams)
        : await getLaporanKeuangan(stableParams);
      setState({ data, loading: false, error: null });
    } catch (err) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error:
          err instanceof Error && err.message
            ? err.message
            : i18n.t('share-report:errors.loadData'),
      }));
    }
  }, [stableParams]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, refresh: load };
}
