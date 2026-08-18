import { useSearchParams } from 'src/routes/hooks';

import { CONFIG } from 'src/shared/config';

import { useActiveRt } from './use-active-rt';

// ----------------------------------------------------------------------
// Satu-satunya tempat resolusi share token. Sebelumnya ekspresi ini disalin di
// empat halaman/view dan sempat berbeda satu sama lain.
//
// Urutan: `?token=` di URL (override eksplisit) -> RT aktif sesi ini
// (activeRt.sheetId, dari login password/slug) -> VITE_REPORT_TOKEN (default
// dev/RT utama) -> `'local'` (data demo). `null` berarti tidak ada sumber data
// sama sekali, dan halaman menampilkan pesan "link tidak valid".
//
// Begitu ada activeRt (warga sudah masuk ke profil RT tertentu), token WAJIB
// ikut sheetId RT itu — kalau sheetId-nya null (profil-only, belum
// disambungin sheet) token juga null, TIDAK boleh jatuh ke VITE_REPORT_TOKEN,
// karena itu akan menampilkan data finansial RT lain di bawah sesi RT ini
// (persis kebocoran yang ditutup di services/share-report-service.js).

export function useShareToken(): string | null {
  const searchParams = useSearchParams();
  const activeRt = useActiveRt();

  const explicit = searchParams.get('token');
  if (explicit) return explicit;

  if (activeRt) return activeRt.sheetId;

  return CONFIG.reportToken || (CONFIG.useLocalData ? 'local' : null);
}
