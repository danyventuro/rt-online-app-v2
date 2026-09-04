import { useEffect } from 'react';

import { useParams } from 'src/routes/hooks';

import { setActiveRt } from './use-active-rt';
import { useShareToken } from './use-share-token';
import { useShareRtProfile } from './use-share-rt-profile';

// ----------------------------------------------------------------------
// Kredensial + identitas RT untuk SEMUA halaman share.
//
// `token` selalu kredensial sesi (JWT hasil gate password, atau `?token=`
// legacy) — TIDAK lagi sheetId hasil resolve slug. Dulu begitu: slug ditukar
// jadi sheetId lewat endpoint publik by-slug, jadi mengganti slug di URL
// cukup untuk membaca laporan RT lain. Sekarang RT-nya diturunkan BE dari
// JWT, dan gate (routes/sections/share.tsx) sudah memastikan slug di URL =
// RT yang login, jadi keduanya tidak bisa lagi menunjuk RT berbeda.
//
// Profil slug tetap di-fetch: itu yang mengisi identitas RT di header dan
// menyinkronkan activeRt untuk bottom nav. `resolving` true berarti profil itu
// masih jalan; halaman menampilkan skeleton, bukan "link tidak valid".
export function useShareSessionToken(): {
  token: string | null;
  slug: string | null;
  sheetId: string | null;
  resolving: boolean;
} {
  const { slug } = useParams();
  const { data, loading } = useShareRtProfile(slug ?? null);
  const sessionToken = useShareToken();

  // Landing langsung ke halaman slug (bookmark/link WA): catat RT-nya sebagai
  // RT aktif sesi — sama seperti yang beranda lakukan — supaya identitas dan
  // link nav konsisten.
  useEffect(() => {
    if (data) setActiveRt(data);
  }, [data]);

  return { token: sessionToken, slug: slug ?? null, sheetId: data?.sheetId ?? null, resolving: !!slug && loading };
}
