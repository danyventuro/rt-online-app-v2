import type { ShareReportIconName } from './share-report-icon';

import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';
import { usePathname, useSearchParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';

import { ShareReportIcon } from './share-report-icon';
import { shareQueryString } from '../utils/share-query';
import { useActiveRt, useNoHubungUrl } from '../hooks/use-active-rt';

// ----------------------------------------------------------------------

type NavigationItem = {
  label: string;
  path: string;
  icon: ShareReportIconName;
  /** Prefix rute lain yang dimiliki item ini — halaman yang dibuka dari sini, tapi tidak punya tab sendiri. */
  match?: string[];
  /** External target (WhatsApp) — rendered as a plain anchor, never "active". */
  external?: boolean;
};

export function ShareBottomNav() {
  const { t } = useTranslate('share-report');
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeRt = useActiveRt();

  // Param yang hanya berlaku di halaman asal (mis. `block` di tunggakan)
  // dibuang supaya tidak nyantol di URL halaman tujuan.
  const query = shareQueryString(searchParams);
  const withQuery = (path: string) => (query ? `${path}?${query}` : path);

  // RT yang belum disambungin sheet Google (profil-only, dibuat lewat app
  // admin mobile tapi belum dikasih sheet) beneran tidak punya laporan
  // keuangan/tunggakan/warga — bukan lagi "semua RT selain id=1" seperti
  // sebelum data displit per RT (lihat RTOnline-Express/db/schema.sql).
  // Disembunyikan sekalian daripada dipajang tapi mati.
  const hasOwnData = !activeRt || activeRt.hasSheet;

  // Semua link dinamis membawa slug RT aktif (:slug/...) — ganti RT (login
  // password lain / buka slug lain) otomatis memindahkan seluruh navigasi.
  const slug = activeRt?.slug ?? null;
  const homePath = slug ? paths.share.bySlug.beranda(slug) : paths.share.root;
  // Pathname tanpa prefix :slug buat pencocokan tab aktif, jadi /x/warga tetap
  // menyalakan tab yang sama dengan /warga.
  const barePathname =
    slug && pathname.startsWith(`/${slug}/`) ? pathname.slice(slug.length + 1) : pathname;

  // Nomor WA dari no_hubung (chatbot) RT aktif; fallback nomor default bila
  // kosong — item kontak selalu tampil.
  const waUrl = useNoHubungUrl();

  const items: NavigationItem[] = [
    {
      label: t('navigation.home'),
      path: homePath,
      icon: 'home-2',
      // Data Warga & detail peraturan cuma dijangkau dari Beranda — tanpa ini,
      // di halaman itu tidak ada satu pun tab yang aktif dan warga kehilangan jejak.
      //
      // '/beranda' literal, bukan lewat paths: home sekarang duduk di '/' dan
      // '/:slug', tapi link lama '/:slug/beranda' masih beredar di WhatsApp dan
      // barePathname-nya jadi '/beranda' — tanpa ini tab Home mati di link itu.
      match: [paths.share.warga, paths.share.peraturan, '/beranda'],
    },
    ...(hasOwnData
      ? [
          {
            label: t('navigation.financialReport'),
            path: slug ? paths.share.bySlug.laporanKeuangan(slug) : paths.share.laporanKeuangan,
            icon: 'chart-square' as const,
          },
          {
            label: t('navigation.duesReport'),
            path: slug
              ? paths.share.bySlug.laporanTunggakanIuran(slug)
              : paths.share.laporanTunggakanIuran,
            icon: 'bill-list' as const,
          },
        ]
      : []),
    {
      label: t('navigation.contactRt'),
      path: waUrl ?? '',
      icon: 'chat-round-dots',
      external: true,
    },
  ];

  return (
    <Box
      component="nav"
      aria-label={t('navigation.label')}
      sx={(theme) => ({
        left: '50%',
        zIndex: theme.zIndex.drawer + 1,
        bottom: { xs: 'max(12px, env(safe-area-inset-bottom))', sm: 20 },
        width: 'calc(100% - 24px)',
        maxWidth: 760,
        p: { xs: 0.5, sm: 0.75 },
        display: 'grid',
        position: 'fixed',
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: varAlpha(theme.vars.palette.grey['500Channel'], 0.16),
        borderRadius: 999,
        boxShadow: `0 12px 40px ${varAlpha(theme.vars.palette.grey['900Channel'], 0.18)}, 0 2px 8px ${varAlpha(theme.vars.palette.grey['900Channel'], 0.08)}`,
        transform: 'translateX(-50%)',
        gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
        '@media print': { display: 'none' },
      })}
    >
      {items.map((item) => {
        const active =
          !item.external &&
          (pathname === item.path ||
            barePathname === item.path ||
            !!item.match?.some((base) => barePathname === base || barePathname.startsWith(`${base}/`)));

        return (
          <Link
            key={item.path}
            href={item.external ? item.path : withQuery(item.path)}
            component={item.external ? 'a' : RouterLink}
            target={item.external ? '_blank' : undefined}
            rel={item.external ? 'noopener' : undefined}
            aria-current={active ? 'page' : undefined}
            underline="none"
            sx={(theme) => ({
              m: 0.25,
              gap: { xs: 0.5, sm: 0.375 },
              px: { xs: 0.5, sm: 1.5 },
              py: { xs: 0.375, sm: 0.5 },
              minWidth: 0,
              minHeight: { xs: 48, sm: 54 },
              display: 'flex',
              color: active ? 'primary.main' : 'text.secondary',
              borderRadius: 999,
              alignItems: 'center',
              flexDirection: 'column',
              justifyContent: 'center',
              bgcolor: active
                ? varAlpha(theme.vars.palette.primary.mainChannel, 0.1)
                : 'transparent',
              transition: theme.transitions.create(['color', 'background-color', 'transform'], {
                duration: 180,
                easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
              }),
              '&:hover': {
                bgcolor: active
                  ? varAlpha(theme.vars.palette.primary.mainChannel, 0.14)
                  : varAlpha(theme.vars.palette.grey['500Channel'], 0.08),
              },
              '&:active': {
                transform: 'scale(0.97)',
                transitionDuration: '100ms',
              },
              '&:focus-visible': {
                outline: `3px solid ${varAlpha(theme.vars.palette.primary.mainChannel, 0.28)}`,
                outlineOffset: 2,
              },
            })}
          >
            <ShareReportIcon name={item.icon} active={active} width={22} />
            <Typography
              component="span"
              sx={{
                maxWidth: '100%',
                fontSize: { xs: 'clamp(10.5px, 3.1vw, 12px)', sm: 12 },
                fontWeight: active ? 700 : 600,
                lineHeight: 1.2,
                textAlign: 'center',
                textWrap: 'balance',
              }}
            >
              {item.label}
            </Typography>
          </Link>
        );
      })}
    </Box>
  );
}
