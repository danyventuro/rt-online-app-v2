# RO-1996 — Penampil PDF Peraturan Mobile

## Masalah

PDF saat ini ditampilkan lewat `iframe` berisi URL blob. Chrome mobile dapat
memblokir penampil PDF bawaan untuk konteks tersebut, sementara desktop masih
menampilkan dokumen. Penampil bawaan juga mengizinkan perilaku geser horizontal
yang tidak konsisten dengan halaman aplikasi.

## Desain

Ganti `iframe` dengan PDF.js yang merender setiap halaman menjadi canvas di
dalam aplikasi. PDF tetap diunduh melalui hook blob yang ada sehingga batas
origin/X-Frame-Options tetap aman.

Setiap canvas diskalakan tepat selebar area pembaca. Kontainer memakai
`overflow-x: hidden`, sedangkan halaman disusun ke bawah dengan jarak tipis.
Hasilnya menjaga tampilan besar seperti desktop, namun di mobile tidak ada
geser kanan-kiri dan dokumen dua halaman cukup digulir atas-bawah.

## Ketahanan

Selama file atau renderer dimuat, tampilkan skeleton. Jika rendering gagal,
tampilkan pesan dan tombol membuka PDF asli pada tab baru. Renderer dibersihkan
ketika pembaca ditutup atau file berganti agar memori mobile tidak tertahan.

## Verifikasi

- PDF satu dan dua halaman dapat dirender sebagai halaman vertikal.
- Lebar halaman mengikuti viewport tanpa overflow horizontal.
- Tombol file asli dan error fallback tetap bekerja.
