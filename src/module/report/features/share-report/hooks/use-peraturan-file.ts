import { useState, useEffect } from 'react';

import { getPeraturanFile } from '../api';

// ----------------------------------------------------------------------
// PDF peraturan sebagai blob: URL, supaya bisa ditampilkan di <iframe>.
//
// Menyematkan `fileUrl` API langsung tidak bisa: proxy di depan API mengirim
// `X-Frame-Options: SAMEORIGIN` sementara FE ada di origin lain, jadi framenya
// diblokir browser. Blob URL bersifat same-origin sehingga lolos XFO.
//
// Gagal ambil -> null, dan halaman jatuh ke tautan "buka file" yang memang
// selalu ada (navigasi tab baru tidak kena XFO).

export function usePeraturanFile(fileUrl: string | null): string | null {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!fileUrl) {
      setBlobUrl(null);
      return undefined;
    }

    let dibatalkan = false;
    let dibuat: string | null = null;

    getPeraturanFile(fileUrl)
      .then((blob) => {
        // Efek sudah dibersihkan (fileUrl berubah / komponen lepas) sebelum
        // unduhan selesai: jangan bikin URL yang tidak akan pernah di-revoke.
        if (dibatalkan) return;
        dibuat = URL.createObjectURL(blob);
        setBlobUrl(dibuat);
      })
      .catch(() => {
        if (!dibatalkan) setBlobUrl(null);
      });

    return () => {
      dibatalkan = true;
      if (dibuat) URL.revokeObjectURL(dibuat);
    };
  }, [fileUrl]);

  return blobUrl;
}
