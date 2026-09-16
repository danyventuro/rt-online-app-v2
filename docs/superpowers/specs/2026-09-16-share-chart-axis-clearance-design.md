# Jarak label grafik laporan

## Tujuan

Membuat label bulan memiliki jarak visual yang jelas dari garis Rp0 pada grafik arus kas di halaman laporan warga.

## Perubahan

Pertahankan `margin.bottom` pada `40`, lalu geser label tick sumbu-X sebanyak `8px` ke bawah. Dengan demikian hanya label bulan yang menjauh dari garis Rp0; posisi plot dan indikator Pemasukan/Pengeluaran tetap.

## Verifikasi

Build frontend harus lulus dan bundel hasilnya harus memuat `dy:8` pada konfigurasi label tick sumbu-X.
