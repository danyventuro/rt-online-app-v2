// ----------------------------------------------------------------------
// Unduh dokumen share. Tidak ada endpoint export di BE dan tidak ada library PDF di
// project, jadi yang dipakai tetap jalur cetak browser — di situ "Simpan sebagai PDF"
// menaruh filenya di Downloads (Android) / Files (iOS). Yang diperbaiki cuma nama
// filenya: Chrome mengambilnya dari `document.title`, jadi tanpa ini warga dapat file
// bernama judul aplikasi dan tidak bisa membedakan dua tagihan yang berbeda.
// ponytail: begitu BE punya endpoint PDF, ganti isinya dengan axios `responseType: 'blob'`
// + `<a download>` sesuai docs/patterns/reports.md — pemanggilnya tidak perlu berubah.

/** Karakter yang tidak boleh ada di nama file Windows/macOS. */
const ILLEGAL = /[\\/:*?"<>|]+/g;

export function downloadAsPdf(filename: string) {
  const previous = document.title;

  // `window.print()` memblokir sampai sheet ditutup di desktop, tapi tidak di HP —
  // judulnya baru boleh dikembalikan setelah browser selesai memakainya.
  const restore = () => {
    document.title = previous;
    window.removeEventListener('afterprint', restore);
  };
  window.addEventListener('afterprint', restore);

  document.title = filename.replace(ILLEGAL, '-').trim();
  window.print();
}
