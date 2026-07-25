// ----------------------------------------------------------------------
// Client-side unlock flag for the public share reports. Per tab session:
// warga masuk sekali dengan kata sandi, lalu bebas sampai tab ditutup.
// Ikut konvensi key `rtonline.<name>` seperti auth tokens.

const SHARE_UNLOCK_KEY = 'rtonline.share_unlocked';

export function isShareUnlocked(): boolean {
  try {
    return sessionStorage.getItem(SHARE_UNLOCK_KEY) === '1';
  } catch {
    return false;
  }
}

export function unlockShareReport(): void {
  try {
    sessionStorage.setItem(SHARE_UNLOCK_KEY, '1');
  } catch {
    // sessionStorage unavailable (private mode / SSR) — gate tetap jalan,
    // hanya tidak persist. Bukan error yang perlu diteruskan.
  }
}
