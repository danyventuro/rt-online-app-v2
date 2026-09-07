// ----------------------------------------------------------------------
// Query-string untuk link antar halaman share.
//
// Halaman-halaman share membawa query param RT antarmuka (token legacy, dll)
// ke link berikutnya lewat `?${searchParams.toString()}`. Tapi tidak semua
// param relevan di tiap halaman: `block` cuma dipakai laporan-tunggakan-iuran
// (indikator blok yang dibuka dari grafik keuangan / URL deep-link). Kalau
// ikut dipertahankan, param itu "nyantol" — mis. pindah ke halaman Peraturan
// tetap membawa `?block=Blok-E` di URL.
//
// Helper ini mengembalikan query-string dengan param yang hanya berlaku di
// halaman asal (`block`) dibuang; param lain dipertahankan apa adanya.

export function shareQueryString(searchParams: URLSearchParams): string {
  const params = new URLSearchParams(searchParams);
  params.delete('block');
  return params.toString();
}