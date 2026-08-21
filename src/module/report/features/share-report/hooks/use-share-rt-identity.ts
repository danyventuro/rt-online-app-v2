import type { ShareRt } from '../types';

import { useActiveRt } from './use-active-rt';

// ----------------------------------------------------------------------
// Identitas RT untuk header/hero semua halaman share. Sumber paling benar
// adalah profil sesi (activeRt — hasil login password / slug, dibaca langsung
// dari rt_state: profil_nama + profil_banner_url). Response laporan BE tidak
// selalu mengirim bannerUrl dan `perumahan`-nya bisa berbentuk nama teknis
// (slug), jadi tanpa overlay ini header keuangan/iuran/warga bisa beda nama
// dan gambar dengan beranda.
//
// rt dari response laporan tetap jadi fallback (mode ?token= tanpa sesi).
export function useShareRtIdentity(rt: ShareRt | null | undefined): ShareRt | null {
  const activeRt = useActiveRt();

  if (!activeRt) return rt ?? null;

  return {
    name: activeRt.nama || rt?.name || 'RT Online',
    logoUrl: null,
    bannerUrl: activeRt.bannerUrl ?? rt?.bannerUrl ?? null,
    housingName: activeRt.nama || rt?.housingName || null,
    address: activeRt.alamat ?? rt?.address ?? null,
  };
}
