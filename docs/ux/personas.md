# User Personas — RT Online

Konteks user untuk setiap keputusan UI/UX. **Baca sebelum mendesain layar, flow, atau komponen baru.** Kalau sebuah keputusan desain tidak jelas menguntungkan salah satu persona di bawah, tantang keputusan itu.

## Insight lintas persona (paling penting)

- **Dua-duanya awam teknologi.** Seluruh app harus _guided_ dan _discoverable_ — user harus langsung tau apa yang bisa/harus dilakukan tanpa dijelaskan.
- **Beda utama cuma device dan kompleksitas tugas**, bukan tingkat melek teknologi.
- Jangan pernah asumsikan ada "power user". Tidak ada shortcut-only, tidak ada icon tanpa label, tidak ada flow yang butuh dihafal.

---

## Persona 1 — Warga Perumahan (primary)

Volume terbesar. Mayoritas trafik app.

- **Device:** mobile
- **Melek teknologi:** awam
- **Sikap:** mau yang jelas dan to-the-point; suka langsung tau _next action_
- **Goal utama:**
  1. Melihat laporan keuangan RT
  2. Mengecek tunggakan iuran
- **Pain:**
  - Tidak tau apa yang harus dilakukan saat buka app
  - Saat tau mau melakukan sesuatu, bingung cari fiturnya di mana

### Implikasi desain

- Home menampilkan primary action secara eksplisit — bukan grid ikon yang harus ditebak.
- Label pakai teks, bukan icon-only. Bahasa awam, bukan jargon finance.
- Navigasi dangkal — informasi penting (tunggakan, laporan) maksimal 1–2 tap.
- Discoverability nomor satu: kalau fitur ada tapi susah ditemukan, anggap fitur itu tidak ada.
- Empty/loading/error state harus memberi tahu apa yang terjadi + apa langkah berikutnya.

---

## Persona 2 — Pengurus / Bendahara RT (operator)

Volume kecil, tapi kerja berat (input & kelola data).

- **Device:** campur (mobile + desktop)
- **Melek teknologi:** awam (sama seperti warga)
- **Goal utama:**
  1. Input transaksi kas
  2. Transfer dana
  3. Approval
  4. Kelola warga
- **Pain:** sama seperti warga — awam, butuh flow yang menuntun langkah demi langkah

### Implikasi desain

- Flow finance yang berat (cash-book, fund-transfer, approval) harus tetap simpel dan **jalan di mobile**, bukan hanya desktop.
- Jangan desain untuk operator ahli. Beri validasi, konfirmasi, dan petunjuk inline di setiap langkah input.
- Boleh lebih padat di desktop, tapi mobile tetap harus bisa menyelesaikan tugas penuh.

---

## Yang sengaja tidak dimasukkan

Demografi detail (umur, nama fiktif, foto). Tidak dipakai untuk keputusan desain teknis — tambahkan hanya kalau nanti benar-benar mengubah keputusan.
