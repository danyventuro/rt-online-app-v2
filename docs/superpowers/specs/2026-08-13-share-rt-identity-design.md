# Konsistensi Identitas RT pada Share Report

## Masalah

Endpoint laporan keuangan dan tunggakan mengembalikan identitas sheet yang sama:

- nama perumahan: `RT VENTURO`
- alamat: `Jl. Melati No. 123, Kelurahan Sukamaju, Kecamatan Klojen, Kota Malang, Jawa Timur 65111.`
- nama administratif: `RT 02 RW 01`

Header yang sudah menerima respons API menampilkan nilai tersebut. Namun, auth gate dan kondisi fallback belum memiliki data API sehingga memakai identitas demo `Perumahan Bumi Bertakwa` dan `RT 004/08`.

## Desain

Pertahankan API sebagai sumber utama ketika data laporan tersedia. Selaraskan identitas fallback dan data demo dengan nilai sheet saat ini agar auth gate, kondisi sebelum data tersedia, mode lokal, serta halaman berbasis API menampilkan identitas yang konsisten.

Perubahan hanya menyentuh nilai identitas RT. Data laporan, alur request, dan komponen layout tidak berubah.

## Perilaku yang Diharapkan

- Judul hero menampilkan `RT VENTURO` pada seluruh halaman share.
- Subjudul hero menampilkan alamat Jl. Melati lengkap dari sheet.
- Setelah respons API tersedia, nilai API tetap menang sehingga perubahan sheet berikutnya tetap tercermin pada halaman laporan.
- Mode lokal menggunakan identitas yang sama dan tidak kembali menampilkan data demo Bumi Bertakwa.

## Verifikasi

- Cari seluruh referensi identitas demo lama di modul share report.
- Jalankan Prettier dan ESLint pada file yang berubah.
- Jalankan build produksi.
- Tinjau diff dan pastikan perubahan pengguna pada `tasks/lessons.md` tidak ikut masuk commit atau PR.
