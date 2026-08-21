import type { ShareRt } from '../types';

import { useSearchParams } from 'src/routes/hooks';

import { useActiveRt } from './use-active-rt';

// ----------------------------------------------------------------------
// Identitas RT untuk header/hero semua halaman share. Sumber paling benar
// adalah profil sesi (activeRt — hasil login password / slug, dibaca langsung
// dari rt_state: profil_nama + profil_banner_url). Response laporan BE tidak
// selalu mengirim bannerUrl dan `perumahan`-nya bisa berbentuk nama teknis
// (slug), jadi tanpa overlay ini header keuangan/iuran/warga bisa beda nama
// dan gambar dengan beranda.
//
// Overlay DILEWATI bila halaman memakai `?token=` eksplisit di URL:
// useShareToken() memprioritaskan param itu di atas activeRt.sheetId, jadi
// data yang tampil milik RT lain — menempelkan identitas sesi justru
// salah-atribusi laporan.
export function useShareRtIdentity(rt: ShareRt | null | undefined): ShareRt | null {
  const activeRt = useActiveRt();
  const searchParams = useSearchParams();
  const explicitToken = searchParams.get('token');

  if (!activeRt || explicitToken) return rt ?? null;

  return {
    name: activeRt.nama || rt?.name || 'RT Online',
    logoUrl: null,
    bannerUrl: activeRt.bannerUrl ?? rt?.bannerUrl ?? null,
    housingName: activeRt.nama || rt?.housingName || null,
    address: activeRt.alamat ?? rt?.address ?? null,
  };
}
