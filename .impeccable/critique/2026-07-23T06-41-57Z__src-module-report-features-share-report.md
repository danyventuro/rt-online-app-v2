---
target: share laporan UI/UX vs persona
total_score: 28
p0_count: 0
p1_count: 2
timestamp: 2026-07-23T06-41-57Z
slug: src-module-report-features-share-report
---
# Impeccable Critique — Share Laporan (RT Online)

Method: DEGRADED single-context (sub-agents disabled by session policy). Detector clean (0), browser skipped (token/slug + dev server needed).

## Design Health Score — 28/40 (Good)

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | Skeleton, disabled, active nav, retry — solid |
| 2 | Match System / Real World | 2 | Finance jargon berat buat warga awam; header kolom "Nama Iuran" isinya orang |
| 3 | User Control and Freedom | 3 | Tab, search, prev/next, close, retry |
| 4 | Consistency and Standards | 3 | fNumberID vs fRupiah campur; typo "Isidentil"; switcher bulan cuma di Beranda |
| 5 | Error Prevention | 3 | Read-only; invalid link handled |
| 6 | Recognition Rather Than Recall | 3 | Nav berlabel; affordance baris klik lemah di desktop |
| 7 | Flexibility and Efficiency | 3 | Search, tab, print cukup |
| 8 | Aesthetic and Minimalist | 3 | Bersih, hierarki jelas |
| 9 | Error Recovery | 3 | Pesan bahasa awam + next step + retry |
| 10 | Help and Documentation | 2 | Nol bantuan buat istilah finance |

## Anti-Patterns Verdict
Bukan AI slop. Build produk asli, ikut idiom codebase, mirror legacy layout, header ilustrasi + SVG wave custom. Zero absolute-ban. Detector CLI bersih.

## Priority Issues
- [P1] Tembok jargon finance buat warga awam (Aktivitas Operasional/Mutasi/Total Kenaikan Arus Kas/insidentil). Fix: kartu ringkasan bahasa manusia di atas tabel resmi. -> clarify
- [P1] Header kolom "Nama Iuran" (laporan-tunggakan-view.tsx:206) isinya WargaIdentity (nama orang). Ganti jadi "Warga". -> clarify
- [P2] Beranda pakai data MOCK statis (data/beranda). Kalau ship, warga lihat angka palsu. Wire ke BE.
- [P2] Inkonsistensi: typo "Isidentil"; fNumberID vs fRupiah; switcher bulan cuma di Beranda. -> clarify + harden
- [P3] Baris tabel desktop clickable tanpa tanda (HP ada chevron). Tambah hint.

## Persona Red Flags
- Warga/Jordan (awam, HP): jargon finance, header mislabel, data mock.
- Casey (HP): hampir bersih; search field tidak sticky.
- Sam (a11y): kuat (keyboard handlers, focus-visible, aria-current); cek kontras text.disabled footer.

## Questions
- Satu angka terpenting di Laporan Keuangan apa?
- Beranda perlu chart per-pekan, atau cukup "kas aman + tunggakan saya"?
- Report keuangan snapshot 1 bulan atau warga bisa ganti periode?
