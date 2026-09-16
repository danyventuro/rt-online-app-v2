# Jarak label grafik laporan

## Tujuan

Membuat label bulan memiliki jarak visual yang jelas dari garis Rp0 pada grafik arus kas di halaman laporan warga.

## Perubahan

Naikkan `margin.bottom` grafik dari `40` menjadi `56`. Data, seri, tooltip, tinggi grafik, dan perilaku lain tetap tidak berubah.

## Verifikasi

Build frontend harus lulus dan bundel hasilnya harus memuat `bottom:56` pada konfigurasi grafik.
