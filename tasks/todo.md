# Tombol kembali halaman Peraturan Warga

- [x] Telusuri komponen detail dan header yang dipakai ketiga peraturan.
- [x] Konfirmasi tombol ikon berada tepat di kiri judul.
- [x] Tambahkan slot aksi kiri pada header tanpa mengubah aksi kanan halaman lain.
- [x] Ubah tombol kembali menjadi ikon-only dengan label aksesibel.
- [x] Jalankan pemeriksaan format, lint, dan build.
- [x] Tinjau diff dan catat hasil verifikasi.

## Review

- `SharePhotoHeader` sekarang menyediakan `leadingAction` untuk kontrol di kiri judul,
  sedangkan properti `action` lama tetap berada di kanan.
- Tombol kembali detail peraturan berubah menjadi `IconButton` 36 px berisi ikon panah kiri.
- Teks "Beranda" dihapus dari tampilan tetapi dipertahankan sebagai `aria-label`.
- Prettier, ESLint, `git diff --check`, dan `npm run build` lulus.

# UI mobile periode dan saldo halaman Keuangan

- [x] Telusuri state periode, sumber opsi bulan, dan disclosure saldo kas.
- [x] Ganti pager periode menjadi dropdown Bulan dan Tahun yang responsif.
- [x] Batasi dropdown data lokal ke bulan yang benar-benar tersedia.
- [x] Sembunyikan seluruh baris Bank BCA dari Saldo Kas Awal dan Saldo Kas Akhir.
- [x] Jalankan format, lint, build, dan tinjau diff.

## Review

- Header Arus Kas sekarang memiliki dropdown Bulan dan Tahun terpisah dengan label aksesibel.
- Data lokal hanya menawarkan Februari–Juli 2026; request Agustus otomatis memilih Juli sehingga label dan data konsisten.
- Nama dan nominal Bank BCA tidak dirender di disclosure Saldo Kas Awal/Akhir; total laporan tetap mengikuti backend.
- Prettier, ESLint terarah, `npm run build`, dan `git diff --check` lulus.

# Review PR #15

- [x] Identifikasi draft PR terbaru dan diff terhadap `staging`.
- [x] Tinjau standar proyek dan kesesuaian perilaku PR.
- [x] Tambahkan hasil review pada PR.
- [x] Tinjau ulang PR pada commit terbaru.

## Review

- Meminta perbaikan untuk error preload kedua yang masih dibungkam dan impor relatif yang melanggar konvensi alias `src/...`.
- ESLint untuk seluruh berkas PR lulus; pemeriksaan Prettier masih gagal pada empat berkas yang diubah.
- Perubahan banner bergantung pada PR BE #19, yang memperbarui kontrak `rt.bannerUrl` dan masih berupa draft.
- Review ulang memastikan belum ada commit baru; dua temuan sebelumnya tetap terbuka.

# Filter pencarian dan blok halaman Iuran

- [x] Telusuri toolbar, state pencarian, dan sumber data blok.
- [x] Ubah placeholder menjadi "Cari nama atau nomor rumah".
- [x] Susun pencarian dan dropdown blok dalam rasio 70:30.
- [x] Terapkan filter blok default "Semua" bersama filter status dan pencarian.
- [x] Jalankan format, lint, build, dan tinjau diff.

## Review

- Toolbar memakai grid 7fr/3fr untuk input pencarian dan dropdown blok pada satu baris.
- Dropdown default "Semua" dan opsi blok diambil serta diurutkan dari data laporan.
- Filter blok bekerja bersama pencarian nama/nomor rumah dan tab status; ringkasan utama tetap mencakup seluruh RT.
- Skeleton loading mengikuti rasio baru agar layout tidak bergeser.
- Prettier, ESLint terarah, `npm run build`, dan `git diff --check` lulus.

# Konsistensi identitas RT pada share report

- [x] Telusuri sumber identitas header dan verifikasi nilai aktual dari kedua endpoint sheet.
- [x] Selaraskan identitas fallback dan data lokal dengan sheet RT VENTURO.
- [x] Jalankan format, lint, build, dan tinjau diff.
- [x] Commit perubahan terarah, push branch, dan buat draft PR ke staging.

## Review

- Fallback auth gate dan mode lokal sekarang memakai `RT VENTURO`, `RT 02 RW 01`, serta alamat Jl. Melati yang sama dengan kedua endpoint sheet.
- Halaman login, header fallback, dan data lokal memakai satu objek identitas bersama agar tidak kembali berbeda.
- Nilai API tetap menjadi sumber utama setelah laporan selesai dimuat, sehingga perubahan sheet berikutnya tetap tercermin pada halaman laporan.
- Referensi identitas demo Bumi Bertakwa/RT 004/08 tidak lagi tersisa di modul share report.
- Prettier, ESLint terarah, `npm run build`, dan `git diff --check` lulus.

# RO-1910: nama profil RT kosong

- [x] Telusuri alur login, redirect slug, dan pemetaan profil RT.
- [x] Konfirmasi nama fallback produksi adalah `Bug App`.
- [x] Samakan validasi dan fallback pada login serta lookup slug.
- [x] Jalankan Prettier, ESLint, build, dan tinjau diff.
- [x] Push branch RO-1910 dan buat PR pengganti ke `staging`.

## Review

- Login dan lookup slug kini hanya mewajibkan `id`; `nama` kosong dipetakan konsisten ke `Bug App`.
- Prettier, ESLint terarah, `git diff --check`, dan `yarn build` lulus.
- Repo belum memiliki test runner; kasus regresi tetap dicatat sebagai tindak lanjut non-blocking.
- Draft PR pengganti dibuat sebagai PR #18 dari `fix/ro-1910-login-empty-profile` ke `staging`.

# Sinkronisasi folder utama dengan staging

- [x] Audit folder utama, worktree RO-1910, Git index, dan referensi staging secara read-only.
- [x] Tentukan `venturo/staging` sebagai sumber terbaru tanpa menghilangkan perubahan lokal.
- [x] Amankan perubahan lokal dan sinkronkan folder utama ke `venturo/staging`.
- [x] Terapkan kembali perubahan lokal dan selesaikan overlap tanpa kehilangan data.
- [x] Verifikasi branch, status, diff, dan build.

## Review

- Folder utama sekarang memakai branch `staging` pada commit `0e69a0e`, sama persis dengan `venturo/staging`.
- Sembilan perubahan source lokal kembali identik dengan snapshot sebelum sinkronisasi; isi lokal dan staging pada `tasks/` sama-sama dipertahankan.
- Temporary stash dihapus setelah pemulihan diverifikasi; seluruh isi tetap tersedia di working tree.
- `git diff --check`, ESLint, dan `yarn build` lulus. Prettier global tetap gagal pada 473 file baseline yang tidak disentuh massal.
