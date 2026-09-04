import { useSearchParams } from 'src/routes/hooks';

import { CONFIG } from 'src/shared/config';

import { getShareAuthToken } from './use-active-rt';

// ----------------------------------------------------------------------
// Satu-satunya tempat resolusi kredensial laporan. Sebelumnya ekspresi ini
// disalin di empat halaman/view dan sempat berbeda satu sama lain.
//
// Urutan: `?token=` di URL (link WhatsApp lama, jalur legacy yang mati bareng
// ALLOW_LEGACY_SHARE_TOKEN di BE pada 2026-09-17) -> JWT sesi hasil gate
// password -> `'local'` (data demo). `null` berarti tidak ada kredensial sama
// sekali, dan halaman menampilkan pesan "link tidak valid".
//
// Yang BERUBAH dari versi sebelumnya: nilainya bukan lagi `activeRt.sheetId`.
// sheetId dulu didapat FE dari endpoint publik by-slug, jadi "punya token"
// tidak pernah berarti "sudah lolos password" — cukup tahu slug RT-nya. BE
// sekarang menurunkan RT dari JWT ini, dan JWT cuma lahir dari gate password.
//
// CONFIG.reportToken (VITE_REPORT_TOKEN) sengaja TIDAK lagi jadi fallback:
// dulu ia membuat halaman RT mana pun jatuh ke data RT utama saat tokennya
// kosong. Di build demo (tanpa reportServerUrl) tetap ada 'local'.

export function useShareToken(): string | null {
  const searchParams = useSearchParams();

  const explicit = searchParams.get('token');
  if (explicit) return explicit;

  const session = getShareAuthToken();
  if (session) return session;

  return CONFIG.useLocalData || !CONFIG.reportServerUrl ? 'local' : null;
}
