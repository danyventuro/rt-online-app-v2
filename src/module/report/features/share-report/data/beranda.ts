import type { ShareRt } from '../types';

// Beranda data for the public share landing — one coherent story with the two
// reports: RT VENTURO (RT 02 RW 01), period Juli 2026.
// - saldoKas === laporan keuangan saldoAkhir.total (37.350.000)
// - the chart itself is live (getLaporanKeuangan current period), not derived from here.
// - announcementCount === announcements.length, and items reference the real reports.

export const shareRtFallback = {
  name: 'RT 02 RW 01',
  logoUrl: null,
  housingName: 'RT VENTURO',
  address:
    'Jl. Melati No. 123, Kelurahan Sukamaju, Kecamatan Klojen, Kota Malang, Jawa Timur 65111.',
} satisfies ShareRt;

export const berandaSummary = {
  saldoKas: 37_350_000, // = laporan keuangan saldoAkhir.total
  hunian: 143, // rumah: 11 blok (A..K), 8–18 KK per blok
  warga: 143, // total penghuni; 92 di antaranya menunggak (lihat laporan tunggakan)
  rtName: shareRtFallback.name,
  perumahan: shareRtFallback.housingName,
  alamat: shareRtFallback.address,
  /** Ketua RT WhatsApp, international format without '+' (wa.me). */
  waPakRt: '6281234567890',
};

/** Satu-satunya sumber link "Halo RT" — bottom nav dan CTA di dialog tunggakan. */
export const waPakRtUrl = `https://wa.me/${berandaSummary.waPakRt}`;
