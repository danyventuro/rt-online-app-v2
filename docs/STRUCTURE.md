# Struktur Project — RT Online FE

Dokumen ini menjelaskan **setiap folder dan isinya**, ditulis dari hasil membaca kode aktual di repo ini (bukan cuma dari asumsi template). Tujuannya supaya developer baru (atau Claude Code) bisa orientasi cepat: folder apa isinya apa, mana yang aktif dipakai, mana yang masih peninggalan starter template.

Untuk aturan/pola coding, baca [CONVENTIONS.md](CONVENTIONS.md) dan [patterns/](patterns/) — dokumen ini murni peta folder.

## Scope desain: mobile-first, web menyesuaikan

RT Online dipakai warga lewat HP (buka link laporan dari WhatsApp, isi form iuran, dsb). **Desain dan layout diprioritaskan untuk mobile**; tampilan web/desktop adalah hasil adaptasi dari layout mobile lewat breakpoint MUI (`sm`, `md`, `lg`), bukan sebaliknya.

Konsekuensi praktis saat menulis kode baru:

- Tulis nilai `sx` default untuk viewport kecil dulu (`xs`), baru tambahkan override `sm:`/`md:` kalau memang perlu beda di layar lebar. Jangan desain dari lebar container yang besar lalu "diciutkan" pakai media query.
- Contoh nyata di kode: [`src/module/report/features/share-report/`](../src/module/report/features/share-report/) — halaman publik yang dibuka warga dari link share. Layoutnya full mobile-app: bottom navigation tetap (`ShareBottomNav`), kartu melayang (floating card) di atas foto hero, tanpa sidebar/topbar ala desktop. Ini modul yang paling representatif untuk "scope mobile" tsb.
- Modul admin/pengurus (`src/module/core/`, `src/module/dashboard/`) lebih ke arah desktop-first karena dipakai pengurus RT dari laptop/tablet (tabel data, sidebar nav) — tapi tetap harus tetap terpakai wajar di HP (MUI breakpoint bawaan, nav mobile drawer di `layouts/dashboard/nav-mobile.tsx`).

## Ringkasan stack

- Vite 7 + React 19 + React Router 7 (data router) + MUI v7/Emotion + React Hook Form/Zod + Axios
- `yarn` v1, Node ≥22, **tidak ada test runner**
- Detail lengkap: [CONVENTIONS.md § Stack & Tools](CONVENTIONS.md#stack--tools)

---

## Struktur root

```
├── docs/            # dokumentasi (file ini + CONVENTIONS.md + patterns/)
├── public/           # static assets yang di-serve apa adanya (favicon, dll)
├── src/               # source code aplikasi (dibahas di bawah)
├── CLAUDE.md          # instruksi proyek untuk Claude Code
├── vite.config.ts     # alias `src/...`, dev server port 8081, plugin checker (TS+ESLint overlay)
├── eslint.config.mjs  # scope src/, import ordering strict (perfectionist)
├── nginx.conf, Dockerfile, vercel.json  # deploy target (nginx container / Vercel)
└── package.json
```

## `src/` — level atas

| File | Isi |
|---|---|
| `main.tsx` | Entry point. Bikin `createBrowserRouter` dari `routesSection`, wrap `<App>` |
| `app.tsx` | Provider tree: `I18nProvider → AuthProvider → SettingsProvider → ThemeProvider → LocalizationProvider → MotionLazy`, plus `<ProgressBar>`, `<SettingsDrawer>`, `<OnboardingDialog>` global |
| `global.css` | CSS global minimal (reset, font-face, dll di luar theme MUI) |
| `vite-env.d.ts` | Type declaration untuk env var Vite (`import.meta.env`) |

---

## `src/module/` — domain modules

Semua fitur bisnis hidup di sini, dipisah per domain. Setiap `features/<nama-feature>/` **seharusnya** mengikuti bentuk folder ini (tidak semua feature punya semua sub-folder — sesuai kebutuhan):

```
features/<feature>/
├── api/          # axios calls + unwrap<T>()
├── components/   # UI spesifik feature (dialog, row, tile, dll)
├── context/       # React context kalau feature butuh state lintas-komponen
├── guard/         # route guard spesifik feature (jarang; guard umum di core/auth)
├── hooks/         # custom hooks: fetch list, dialog state, mutation
├── pages/         # route leaf tipis: title + <View />, di-lazy-load dari routes/sections
├── types/         # TS types + shape payload/response
├── utils/         # formatter, mapper, helper spesifik feature
└── views/         # komposisi UI utama per halaman (pages memanggil ini)
```

Detail pola ini: [patterns/feature-module.md](patterns/feature-module.md).

Ada 3 modul saat ini: **core**, **dashboard**, **report**.

### `module/core/` — lintas-domain (auth, admin, infra)

| Feature | Isi |
|---|---|
| `auth/` | Sumber kebenaran auth JWT + multi-company. `context/jwt/auth-provider.tsx` simpan token, refresh, hydrate `/core/v1/auth/me`. `guard/` (AuthGuard, GuestGuard, PermissionGuard), `hooks/use-permission.ts` (`can`/`canAll`/`canAny`), `components/onboarding-dialog.tsx` (dialog pilih company setelah login) |
| `branches/` | CRUD cabang RT/perumahan — list page + form dialog + cached hook |
| `companies/` | Form dialog company (dipakai dari alur auth/onboarding — company switcher), belum ada list page sendiri |
| `roles/` | CRUD role + permission assignment |
| `users/` | CRUD pengguna (pengurus/admin) |
| `translation-override/` | Override string i18n dari UI admin (timpa `locales/langs/*.json` per key tanpa deploy ulang) |
| `audit-log/` | Cuma `api/` + `types/` — reusable, dipakai feature lain lewat hook lokal (`useAuditLog`) untuk tampilkan riwayat aktivitas |
| `settings/` | **Bukan** "pengaturan RT" — ini context untuk **app/theme settings** (dark mode, layout nav, font, color preset) via `SettingsDrawer` (ikon gear di header) |
| `home/` | Halaman **Beranda dashboard warga/pengurus setelah login** (`/home`). Hero + kartu saldo/hunian/warga + chart arus kas + pengumuman. **Masih pakai data mock** di `data/mock.ts` — belum wired ke BE |
| `demo/` | Feature CRUD scaffold lengkap (list + form dialog + detail dialog + row actions) memakai data lokal. **Tidak dipasang di route manapun** — ini template referensi buat scaffold feature baru, bukan fitur aktif |
| `error/` | Halaman 404 (`NotFoundView`), dipasang sebagai `errorElement`/fallback route |

### `module/dashboard/` — dashboard demo (peninggalan starter template)

```
dashboard/
├── components/   # kpi-card.tsx, chart-card.tsx — kartu statistik generik (sparkline, delta trend)
├── utils/format.ts
└── features/
    ├── finance/      # dashboard demo "Finance" (chart + KPI dummy)
    ├── monitoring/   # dashboard demo "Monitoring"
    └── sales/        # dashboard demo "Sales"
```

Ketiganya adalah **dashboard contoh dari Minimals starter kit** (data dummy di `features/*/data/`), terpasang di route `/dashboards/{finance,monitoring,sales}` tapi **bukan domain bisnis RT Online yang sebenarnya**. Belum diganti/dihapus — kalau butuh dashboard finance RT yang nyata, jangan lanjutkan dari sini, cek dulu apakah ini akan direplace atau dijadikan referensi visual saja.

### `module/report/features/share-report/` — fitur utama (mobile-first)

Halaman publik yang dibuka warga dari link share (WhatsApp, dsb) — **tanpa login**, cuma gate password ringan (validasi belum aktif, lihat `components/share-gate.tsx`). Ini modul dengan tampilan paling "mobile app" di seluruh proyek, jadi paling representatif untuk requirement desain mobile-first.

| Sub-folder / file | Isi |
|---|---|
| `pages/` | 5 route leaf: beranda (`index.tsx`), `laporan-keuangan.tsx`, `laporan-tunggakan-iuran.tsx`, `warga.tsx`, `peraturan.tsx` |
| `views/` | Komposisi UI tiap halaman (`share-home-view.tsx`, `laporan-keuangan-view.tsx`, `laporan-tunggakan-view.tsx`, `share-warga-view.tsx`, `peraturan-detail-view.tsx`) |
| `components/` | `share-report-shell.tsx` (frame bersama: header foto/banner, footer, bottom nav, konstanta layout `SHARE_CARD_SPACING`/`SHARE_HERO_OVERLAP_MT`/`SHARE_HERO_CARD_MX`), `share-photo-header.tsx` (banner foto perumahan), `share-bottom-nav.tsx`, `stat-tile.tsx` + `fit-amount.tsx` (kartu nominal yang auto-shrink), `share-report-skeleton.tsx` (loading state per varian), `share-gate.tsx` (gembok password), `tunggakan-invoice-dialog.tsx`, `warga-identity.tsx` |
| `data/` | `beranda.ts` (data ringkasan + chart arus kas + peraturan — sumber tunggal biar semua angka di 3 laporan konsisten satu sama lain), `local.ts` |
| `hooks/` | `use-share-laporan-keuangan.ts`, `use-share-tunggakan.ts` |
| `api/`, `types/`, `utils.ts` | Layer axios + types + helper (mis. `downloadAsPdf`) |

Route publik ini dipasang di [`routes/sections/share.tsx`](../src/routes/sections/share.tsx), root `/` redirect ke `/beranda`.

---

## `src/layouts/`

| Folder | Isi |
|---|---|
| `core/` | Primitif layout generik (header-section, layout-section, main-section, css-vars) dipakai semua layout varian |
| `dashboard/` | Shell admin: sidebar nav (`nav-vertical.tsx`), nav mobile drawer (`nav-mobile.tsx`), nav horizontal opsional, `content.tsx`, `layout.tsx` |
| `auth-split/` | Layout halaman sign-in/sign-up (form + panel ilustrasi) |
| `simple/` | Layout minimal (dipakai halaman error, dsb) |
| `components/` | Widget header yang dipakai lintas layout: `account-popover`, `account-drawer`, `language-popover`, `settings-button`, `header-breadcrumbs`, `contacts-popover`, `workspaces-popover`, dll |
| `nav-config-dashboard.tsx` | Konfigurasi menu sidebar dashboard (parent dengan children pakai `path: '#'`) |
| `nav-config-account.tsx` | Konfigurasi menu account popover |

Catatan: `share-report` **tidak** memakai layout-layout ini — dia bikin shell sendiri (`ShareReportShell`) karena UX-nya beda total (mobile app, bukan admin panel).

## `src/locales/`

i18next + react-i18next, lazy JSON loader. Default Bahasa Indonesia, sekunder English, persist ke `localStorage.i18nextLng`.

- `i18n-provider.tsx`, `localization-provider.tsx` (sinkron locale dayjs), `use-locales.ts`, `locales-config.ts`
- `langs/{id,en}/*.json` — satu file JSON per feature/namespace: `auth`, `branches`, `common`, `companies`, `dashboard`, `demo`, `error`, `home`, `messages`, `navigation`, `roles`, `settings`, `share-report`, `translation-override`, `users`. `id` dan `en` harus paralel (key sama).

Pola pakai: [patterns/i18n.md](patterns/i18n.md).

## `src/routes/`

| File | Isi |
|---|---|
| `paths.ts` | **Satu-satunya sumber path** — semua route string terdaftar di sini (`paths.share.*`, `paths.dashboard.*`, `paths.auth.*`), jangan hardcode string path di feature |
| `sections/index.tsx` | Gabungkan semua route section, root `/` redirect ke `paths.share.root` (`/beranda`) |
| `sections/auth.tsx` | Route sign-in/sign-up, dibungkus `GuestGuard` |
| `sections/dashboard.tsx` | Route admin (`/home`, `/dashboards/*`, `/settings/*`), dibungkus `AuthGuard` + `PermissionGuard` per route |
| `sections/share.tsx` | Route publik share-report (`/beranda`, `/laporan-keuangan`, dst), pakai `ShareAuthGate` bukan `AuthGuard` |
| `components/` | `router-link.tsx` (wrapper Link untuk polymorphic `component` prop), `error-boundary.tsx` |
| `hooks/` | `use-router`, `use-pathname`, `use-search-params`, `use-params` — wrapper tipis di atas React Router |

## `src/shared/` — kode lintas-modul (bukan domain-spesifik)

| Folder | Isi |
|---|---|
| `config/` | `CONFIG` object: `appName`, `serverUrl` (dari `VITE_SERVER_URL`), `assetsDir`, `useLocalData`, `auth.skip`, `firebase.*` — baca env var Vite |
| `lib/` | `axios.ts` (instance axios shared + interceptor refresh token + `endpoints.*` + `fetcher()`), `permissions.ts` (`PERM` — konstanta key permission `<resource>:<action>`), `cache-registry.ts` (registry invalidator cache per-company), `local-data.ts` (**backend palsu in-memory** — users/roles/companies/branches/translation-override/auth — dipakai kalau `CONFIG.useLocalData` aktif, buat dev tanpa backend nyala), `firebase.ts` |
| `api/` | Barrel `index.ts` — saat ini kosong (`export {}`), belum dipakai |
| `constants/` | Konstanta lintas-modul (`index.ts`) |
| `hooks/` | `use-branch-visibility.ts` (wrapper cabang: auto-hide picker kalau user cuma 1 cabang) + hook shared lain |
| `types/` | Type lintas-modul yang tidak spesifik satu feature |
| `utils/` | `format-number.ts` (**satu-satunya** sumber format Rupiah: `fRupiah`/`fRupiahCompact`/`fRupiahSigned`), `format-time.ts` |
| `ui/` | Komponen UI generik siap pakai (bukan MUI primitif langsung) — lihat tabel di bawah |

### `src/shared/ui/` — component library internal

| Folder | Isi |
|---|---|
| `table/` | Toolkit tabel wajib untuk semua list view: `use-table.ts`, `table-head-custom.tsx`, `table-pagination-custom.tsx`, `table-skeleton.tsx`, `table-no-data.tsx`, `table-selected-action.tsx` |
| `hook-form/` | `Field.*` (wrapper React-Hook-Form × MUI): text, select, date-picker, autocomplete, checkbox, radio, rating, slider, switch, + `rhf-numeric-field.tsx` (format ribuan buat nominal) |
| `date-range-picker/` | `<DateRangePicker />` shared (popover + preset + visualisasi range) |
| `snackbar/` | Toast global (sonner-based), `toast.success/error(...)` |
| `error-dialog/` | `<ErrorDialog>` blocking untuk error aksi (save/delete gagal) |
| `confirm-dialog/` | Dialog konfirmasi generik (delete, dsb) |
| `custom-popover/` | Popover generik (dipakai row-action menu) |
| `nav-section/` | Primitif render nav item (vertical/horizontal/mini variant) — basis `layouts/dashboard` nav |
| `hook-form`, `label`, `iconify`, `logo`, `scrollbar`, `loading-screen`, `progress-bar`, `page-header`, `flag-icon`, `svg-color`, `file-thumbnail`, `search-not-found`, `animate/` | Komponen kecil reusable (nama folder = fungsinya) |

## `src/theme/`

| Folder/file | Isi |
|---|---|
| `theme-config.ts` | Nilai dasar tema (font family, dll) |
| `create-theme.ts`, `theme-provider.tsx`, `theme-overrides.ts` | Setup `createTheme` MUI + provider |
| `core/palette.ts` (via components lain), `core/typography.ts` | Skala warna & tipografi (`h1`–`overline`, termasuk `responsiveFontSizes()` helper custom) |
| `core/custom-shadows.ts` | `theme.vars.customShadows.*` (z1–z24, card, dialog, dropdown, per-warna) |
| `core/components/` | **Style override per komponen MUI**, satu file per komponen (`card.tsx`, `button.tsx`, `dialog.tsx`, `text-field.tsx`, dst — ~40 file). Kalau mau ubah tampilan default semua `<Card>`/`<Button>`/dst di seluruh app, di sinilah tempatnya |
| `core/mixins/` | Helper style reusable (background, border, text, global-styles-components) |
| `with-settings/` | Integrasi `SettingsDrawer` ke tema: `color-presets.ts`, `right-to-left.tsx` (RTL support), `update-core.ts`/`update-components.ts` |

## `src/_mock/` dan `src/assets/`

**Peninggalan Minimals starter template** — sebagian besar **tidak dipakai** fitur RT Online yang sebenarnya:

- `_mock/` — data dummy generik starter (`_blog.ts`, `_invoice.ts`, `_job.ts`, `_product.ts`, `_tour.ts`, `_user.ts`, dst). RT Online sendiri **dilarang** pakai mock data di feature (lihat [CONVENTIONS.md § Never Do](CONVENTIONS.md#never-do)) — kalau butuh data contoh, taruh di `data/` folder feature masing-masing (pola `share-report/data/`), bukan di sini.
- `assets/icons/`, `assets/illustrations/` — ilustrasi SVG generik starter (auth pages, error pages, empty states). Masih dipakai beberapa halaman auth/error bawaan.

---

## `docs/`

| File | Isi |
|---|---|
| `README.md` | Index — mulai baca dari sini |
| `CONVENTIONS.md` | Ringkasan aturan main (import order, dialog UX, table toolkit, currency format, dst) |
| `patterns/*.md` | Deep-dive per topik (feature-module, dialog-crud, api-layer, form-fields, table, i18n, dll) |
| `ux/personas.md` | Target user (Warga + Pengurus RT) untuk keputusan UI/UX |
| `STRUCTURE.md` | File ini |

---

## Catatan: beberapa referensi di CONVENTIONS.md/CLAUDE.md belum ada di kode

`CONVENTIONS.md` dan `CLAUDE.md` menyebut beberapa modul sebagai "canonical reference" — `src/module/finance/features/fund-transfer/`, `cash-transactions/`, `contacts/`, dan `src/module/core/features/approval/` — **tapi folder-folder ini belum ada** di checkout saat ini (`src/module/` cuma berisi `core`, `dashboard`, `report`). Kemungkinan itu dokumentasi yang ditulis mendahului implementasi (aturan sudah disepakati, feature-nya belum di-scaffold), atau referensi dari cabang/versi lain.

Sampai feature-feature itu benar-benar ada di repo, pola CRUD paling dekat yang **benar-benar ada dan bisa dibaca kodenya**:

- **`src/module/core/features/demo/`** — scaffold CRUD lengkap (list + form dialog + detail dialog + row action menu) dengan data lokal, meski tidak dipasang di route manapun.
- **`src/module/core/features/branches/`**, **`roles/`**, **`users/`** — CRUD master data yang aktif dan bisa diakses lewat `/settings/*`.
- **`src/module/report/features/share-report/`** — referensi terbaik untuk pola UI mobile-first (floating card, bottom nav, shell foto banner).

Kalau nanti `fund-transfer`/`cash-transactions`/`approval` sudah benar-benar di-scaffold, update bagian ini.
