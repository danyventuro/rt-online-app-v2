import { useState, useEffect } from 'react';

import { getPeraturanFile } from '../api';

// ----------------------------------------------------------------------
// PDF peraturan sebagai blob: URL, supaya bisa ditampilkan di <iframe>.
//
// Menyematkan `fileUrl` API langsung tidak bisa: proxy di depan API mengirim
// `X-Frame-Options: SAMEORIGIN` sementara FE ada di origin lain, jadi framenya
// diblokir browser. Blob URL bersifat same-origin sehingga lolos XFO.
//
// Ekspos status lengkap: `loading` (unduhan belum selesai) vs `failed`
// (unduhan gagal — halaman jatuh ke tautan "buka file" yang selalu ada).

export type PeraturanFileState = {
  /** blob: URL siap dipasang ke <iframe>; `null` saat belum siap atau gagal. */
  url: string | null;
  /** true selama unduhan PDF berjalan. */
  loading: boolean;
  /** true kalau unduhan gagal — tampilkan state error, bukan iframe. */
  failed: boolean;
};

export function usePeraturanFile(fileUrl: string | null): PeraturanFileState {
  const [state, setState] = useState<{ url: string | null; failed: boolean }>({
    url: null,
    failed: false,
  });

  useEffect(() => {
    if (!fileUrl) {
      setState({ url: null, failed: false });
      return undefined;
    }

    let dibatalkan = false;
    let dibuat: string | null = null;

    setState({ url: null, failed: false });

    getPeraturanFile(fileUrl)
      .then((blob) => {
        if (dibatalkan) return;
        dibuat = URL.createObjectURL(blob);
        setState({ url: dibuat, failed: false });
      })
      .catch(() => {
        if (!dibatalkan) setState({ url: null, failed: true });
      });

    return () => {
      dibatalkan = true;
      if (dibuat) URL.revokeObjectURL(dibuat);
    };
  }, [fileUrl]);

  const loading = state.url === null && !state.failed;

  return { ...state, loading };
}
