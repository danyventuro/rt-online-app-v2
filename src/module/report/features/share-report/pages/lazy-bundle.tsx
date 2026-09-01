export { default as ShareHomePage } from 'src/module/report/features/share-report/pages/index';
export { default as ShareBuktiPage } from 'src/module/report/features/share-report/pages/bukti';
export { default as ShareWargaPage } from 'src/module/report/features/share-report/pages/warga';
export { default as SharePeraturanPage } from 'src/module/report/features/share-report/pages/peraturan';
export { default as ShareLaporanKeuanganPage } from 'src/module/report/features/share-report/pages/laporan-keuangan';
export { default as ShareLaporanTunggakanPage } from 'src/module/report/features/share-report/pages/laporan-tunggakan-iuran';

// ----------------------------------------------------------------------
// One barrel so routes/sections/share.tsx's five lazy() calls all resolve
// the SAME import() specifier — Vite/Rollup dedupes that into a single
// chunk, and the browser only ever fetches it once per session (module
// cache). Before this, each share page was its own separate lazy chunk:
// tapping from Keuangan to Iuran fired a fresh network fetch every time,
// and a flaky mobile connection failing that fetch triggered the
// stale-chunk auto-reload (main.tsx), which wipes the in-memory RT login
// state — a warga who had already entered the RT password would land back
// on the password screen just from switching tabs, indistinguishable from
// a real auto-logout bug.
