# Jarak label grafik laporan

## Tujuan

Membuat label bulan memiliki jarak visual yang jelas dari garis Rp0 pada grafik arus kas di halaman laporan warga.

## Perubahan

Pertahankan `margin.bottom` pada `40`, lalu geser label tick sumbu-X sebanyak `16px` ke bawah dan label sumbu-Y sebanyak `8px` ke kiri. Dengan demikian label bulan pertama menjauh dari label Rp0 di sudut pertemuan sumbu; posisi plot dan indikator Pemasukan/Pengeluaran tetap.

## Verifikasi

Build frontend harus lulus dan bundel hasilnya harus memuat `dy:16` pada sumbu-X serta `dx:-8` pada sumbu-Y.
