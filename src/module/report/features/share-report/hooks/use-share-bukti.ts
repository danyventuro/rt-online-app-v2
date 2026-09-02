import type { BuktiPembayaran } from '../types';

import i18n from 'i18next';
import { useState, useEffect, useCallback } from 'react';

import { getBukti } from '../api';

// ----------------------------------------------------------------------
// Satu bukti pembayaran, dicari lewat kode ref dari URL.
//
// `notFound` DIPISAH dari `error` dengan sengaja: keduanya berakhir di layar
// yang berbeda buat warga. Kode ref yang tidak dikenal (404) adalah jalan
// buntu — tidak ada gunanya menawarkan "coba lagi", yang bisa dilakukan warga
// cuma menghubungi pengurus. Gangguan jaringan justru sebaliknya: buktinya ada,
// tinggal diulang. Menggabung keduanya bikin salah satu layar berbohong.

type State = {
  data: BuktiPembayaran | null;
  loading: boolean;
  error: string | null;
  notFound: boolean;
};

const INITIAL: State = { data: null, loading: true, error: null, notFound: false };

export function useShareBukti(kodeRef: string | null, slug?: string) {
  const [state, setState] = useState<State>(INITIAL);

  const load = useCallback(async () => {
    // URL tanpa kode ref (mis. "/rt-02/bukti/") bukan kegagalan jaringan —
    // tidak ada yang bisa dicari, jadi langsung jalan buntu tanpa request.
    if (!kodeRef) {
      setState({ data: null, loading: false, error: null, notFound: true });
      return;
    }

    setState((prev) => ({ ...prev, loading: true, error: null, notFound: false }));
    try {
      const data = await getBukti(kodeRef, slug);
      setState({ data, loading: false, error: null, notFound: !data });
    } catch (err) {
      // Interceptor axios menempelkan `status` ke Error-nya (shared/lib/axios.ts).
      const status = (err as { status?: number } | null)?.status;
      setState({
        data: null,
        loading: false,
        error:
          status === 404
            ? null
            : err instanceof Error && err.message
              ? err.message
              : i18n.t('share-report:errors.loadData'),
        notFound: status === 404,
      });
    }
  }, [kodeRef, slug]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, refresh: load };
}
