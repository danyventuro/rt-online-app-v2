import type { RtProfile } from '../types';

import i18n from 'i18next';
import { useState, useEffect, useCallback } from 'react';

import { useParams } from 'src/routes/hooks';

import { berandaSummary } from '../data/beranda';

// ----------------------------------------------------------------------
// Which RT the current share session is looking at — set once on a
// successful password login (share-gate.tsx) or on landing on a /:slug/beranda
// link directly (share-home-view.tsx), read by every other share page/the
// bottom nav so they don't fetch/show RT id=1's data under a different RT's
// session. sessionStorage (not React context): the gate and the pages it
// unlocks are separate route subtrees, no shared provider between them today,
// and "per-tab, gone on close" matches the gate's own per-tab behavior.
//
// PENTING: activeRt BUKAN penanda "lolos gate" — jalur slug publik menulisnya
// tanpa password. Penanda buka-gate ada di isShareUnlocked()/markShareUnlocked()
// di bawah, dan cuma ditulis oleh share-gate.tsx setelah login sukses. Gate
// membandingkan sesi itu dengan SLUG DI URL, bukan dengan activeRt.

const KEY = 'rtonline.active_rt';
const UNLOCK_KEY = 'rtonline.share_unlocked';
// sessionStorage's own 'storage' event only fires in OTHER tabs — a sibling
// component mounted in the SAME tab (e.g. ShareBottomNav sitting next to
// ShareHomeView, which writes activeRt asynchronously after its own slug
// profile fetch resolves) never hears about it and keeps rendering its
// stale first-mount value. This event is the same-tab equivalent.
const SAME_TAB_EVENT = 'rtonline:active-rt-changed';

export function getActiveRt(): RtProfile | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as RtProfile) : null;
  } catch {
    return null;
  }
}

export function setActiveRt(profile: RtProfile): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(profile));
    window.dispatchEvent(new Event(SAME_TAB_EVENT));
  } catch {
    // Private browsing / storage disabled — session just won't remember
    // across pages; pages default to "assume id=1" (see useActiveRt callers).
  }
}

// Sesi hasil gate password: RT mana yang benar-benar diautentikasi, plus JWT
// yang menyertainya. Dipisah dari activeRt karena activeRt ditulis juga oleh
// link slug publik TANPA password — mencampur keduanya persis yang bikin bug
// "login RT A, ganti slug ke RT B di URL, langsung masuk".
//
// Pembandingnya SLUG DI URL, bukan activeRt. activeRt disinkronkan oleh effect
// (use-share-session-token) yang baru jalan SETELAH render pertama, jadi gate
// yang membacanya selalu menilai render pertama halaman RT baru dengan
// identitas RT lama — kunci tidak pernah sempat terpasang. Slug di URL sudah
// final sejak render pertama, jadi tidak ada yang bisa basi.
type ShareSession = { id: number; slug: string | null; token: string };

function readShareSession(): ShareSession | null {
  try {
    const raw = sessionStorage.getItem(UNLOCK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ShareSession;
    return parsed && typeof parsed.token === 'string' ? parsed : null;
  } catch {
    // Termasuk format lama (id polos, belum JSON) — dianggap tidak ada sesi,
    // warga tinggal login ulang sekali. Aman by default.
    return null;
  }
}

/**
 * `slug` = slug RT yang sedang DIBUKA (dari URL). Sesi RT lain tidak membukanya.
 * Tanpa slug (rute lama tanpa segmen RT) cukup ada sesi apa pun, sama seperti
 * sebelumnya — RT-nya di situ memang ditentukan sesi, bukan URL.
 */
export function isShareUnlocked(slug?: string | null): boolean {
  const session = readShareSession();
  if (!session) return false;
  if (!slug) return true;
  return session.slug === slug;
}

export function markShareUnlocked(profile: RtProfile, token: string): void {
  try {
    const session: ShareSession = { id: profile.id, slug: profile.slug, token };
    sessionStorage.setItem(UNLOCK_KEY, JSON.stringify(session));
  } catch {
    // Storage disabled — gate kembali terkunci tiap refresh; perilaku aman.
  }
}

// Kredensial yang dikirim ke endpoint laporan (Authorization: Bearer). Sejak
// laporan dijaga di server, INI satu-satunya yang membuka datanya — sheetId
// tidak lagi dibagikan ke klien yang belum login.
export function getShareAuthToken(): string | null {
  return readShareSession()?.token ?? null;
}

export function useActiveRt(): RtProfile | null {
  const [profile, setProfile] = useState<RtProfile | null>(getActiveRt);

  // Route change = full remount of the page components that call this hook
  // (see routes/sections/share.tsx), so re-reading on mount is enough to
  // pick up a value written by the page that navigated here for the common
  // case. The listeners below cover the same-tab case (a sibling component
  // still mounted when setActiveRt() fires later, see SAME_TAB_EVENT) and
  // the cross-tab case (another tab writing the same session's storage).
  const refresh = useCallback(() => setProfile(getActiveRt()), []);
  useEffect(() => {
    window.addEventListener('storage', refresh);
    window.addEventListener(SAME_TAB_EVENT, refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener(SAME_TAB_EVENT, refresh);
    };
  }, [refresh]);

  return profile;
}

// Slug RT untuk membangun link antar halaman share (:slug/...). Slug di URL
// menang (intent eksplisit); tanpa itu pakai slug sesi login. Dipakai bottom
// nav & kartu link supaya navigasi selalu dinamis mengikuti RT yang aktif.
export function useActiveShareSlug(): string | null {
  const { slug } = useParams();
  const activeRt = useActiveRt();
  return slug ?? activeRt?.slug ?? null;
}

// Link "Halo RT" / chatbot pembayaran ke nomor yang benar-benar tersambung ke
// chatbot WA: rt_state.no_hubung. wa_admin TIDAK dipakai di sini — ia faktor
// login pengurus & kebutuhan internal admin, bukan tujuan chat publik. Kalau
// no_hubung kosong, jatuh ke nomor default bawaan supaya tombol kontak TIDAK
// PERNAH hilang. ?text= mengisi pesan pembuka supaya chatbot langsung punya
// konteks dan warga tidak menghadapi kolom chat kosong.
export function useNoHubungUrl(houseCode?: string | null): string | null {
  const activeRt = useActiveRt();
  const wa = normalizeWaMeNumber(activeRt?.noHubung) || berandaSummary.waPakRt;
  const text = houseCode
    ? i18n.t('share-report:navigation.contactRtMessageWithBlock', {
        rt: activeRt?.nama || 'RT',
        block: houseCode,
      })
    : i18n.t('share-report:navigation.contactRtMessage', {
        rt: activeRt?.nama || 'RT',
      });
  return `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;
}

// Sanitasi & normalisasi nomor untuk wa.me: buang spasi/tanda/huruf (non-digit),
// lalu '0' di awal ditukar kode negara 62, '+628...' menjadi '628...', dan nomor
// tanpa kode negara ('812...') diawali '62'.
function normalizeWaMeNumber(raw: string | null | undefined): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return `62${digits}`;
}
