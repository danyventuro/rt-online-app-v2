import { useSearchParams } from 'src/routes/hooks';

import { CONFIG } from 'src/shared/config';

// ----------------------------------------------------------------------
// Satu-satunya tempat resolusi share token. Sebelumnya ekspresi ini disalin di
// empat halaman/view dan sempat berbeda satu sama lain.
//
// Urutan: `?token=` di URL -> VITE_REPORT_TOKEN -> `'local'` (data demo).
// `null` berarti tidak ada sumber data sama sekali, dan halaman menampilkan
// pesan "link tidak valid".
//
// TIDAK ada penyimpanan pilihan RT di sini (localStorage/context): BE sudah
// single-tenant, token bukan pemilih RT — lihat INTEGRASI-FE-BE.md §2.3.

export function useShareToken(): string | null {
  const searchParams = useSearchParams();

  return (
    searchParams.get('token') ?? (CONFIG.reportToken || (CONFIG.useLocalData ? 'local' : null))
  );
}
