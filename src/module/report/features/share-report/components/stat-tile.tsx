import type { Theme } from '@mui/material/styles';
import type { ReactNode, ElementType } from 'react';
import type { StackProps } from '@mui/material/Stack';
import type { ShareReportIconName } from './share-report-icon';

import { pxToRem, varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { ShareReportIcon } from './share-report-icon';
import { SHARE_CARD_PAD } from './share-report-shell';

// ----------------------------------------------------------------------
// Satu bentuk untuk semua mini dashboard di share-report (Beranda, Laporan
// Keuangan, Tunggakan). Sebelumnya tiap view menulis <Stack> sendiri dan
// spacing-nya pelan-pelan melenceng — label antar tile jadi tidak lurus.

// alignItems flex-start (bukan center) supaya label tile sempit dan tile lebar
// mulai dari garis atas yang sama, walau tinggi nominalnya beda.
export const STAT_TILE_SX = {
  p: SHARE_CARD_PAD,
  gap: 1.5,
  minWidth: 0,
  alignItems: 'flex-start',
} as const;

export const STAT_AMOUNT_SX = {
  lineHeight: 1.1,
  flexShrink: 0,
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums',
} as const;

// Nominal utama — dipakai bareng variant="h2". Ikon lingkaran sudah dilepas dari
// tile saldo, jadi kolomnya cukup lebar untuk ukuran h2 asli theme (32→48px)
// tanpa FitAmount jatuh ke bentuk ringkas "Rp37,4 jt".
export const STAT_AMOUNT_LG_SX = {
  // Turun dari ExtraBold (800) bawaan h2: di ukuran penuh 32→48px stroke Barlow 800
  // terlalu tebal. 700 sudah ter-load lewat @fontsource/barlow/700.css, bukan faux-bold.
  fontWeight: 700,
  color: 'primary.main',
  // h2 mentah (32→48px) terlalu besar buat tile yang berbagi kartu dengan tile
  // lain (mis. Warga di Beranda) — turunkan satu tingkat supaya nominal tidak
  // mepet ke tepi kolom.
  fontSize: { xs: pxToRem(26), sm: pxToRem(30), md: pxToRem(34) },
  ...STAT_AMOUNT_SX,
} as const;

export const STAT_TILE_CLICKABLE_SX = (theme: Theme) => ({
  color: 'inherit',
  cursor: 'pointer',
  textAlign: 'left',
  textDecoration: 'none',
  transition: theme.transitions.create(['background-color', 'transform'], {
    duration: 180,
    easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
  }),
  '&:hover': { bgcolor: varAlpha(theme.vars.palette.grey['500Channel'], 0.08) },
  '&:active': { transform: 'scale(0.985)', transitionDuration: '100ms' },
});

// Ornamen dekoratif untuk tile nominal besar: separuh kanan tile selalu kosong
// (nominal rata kiri) dan tidak ada angka yang pantas ditaruh di sana — kalau
// diisi data, isinya cuma mengulang kartu Arus Kas / footer tabel. Titik-titik +
// glow ini murni hiasan, ditulis pakai gradient dan bukan shape-circle-*.svg
// bawaan Minimals (74–148 KB, fill hitam, butuh mask) karena share link dibuka
// warga lewat kuota HP.
export const STAT_TILE_ORNAMENT_SX = (theme: Theme) => ({
  position: 'relative',
  '&::after': {
    content: '""',
    top: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
    position: 'absolute',
    pointerEvents: 'none',
    width: { xs: '48%', sm: '40%' },
    backgroundImage: [
      `radial-gradient(circle at 78% 50%, ${varAlpha(theme.vars.palette.primary.mainChannel, 0.12)}, transparent 70%)`,
      `radial-gradient(${varAlpha(theme.vars.palette.primary.mainChannel, 0.18)} 1.1px, transparent 1.2px)`,
    ].join(', '),
    backgroundSize: 'auto, 12px 12px',
    // Fade ke kiri: nominal (FitAmount bisa memanjang) tidak pernah duduk di atas titik.
    maskImage: 'linear-gradient(to right, transparent, #000 60%)',
    WebkitMaskImage: 'linear-gradient(to right, transparent, #000 60%)',
    '@media print': { display: 'none' },
  },
  // ::after absolut menimpa konten in-flow yang tidak diposisikan; angkat isinya satu lapis.
  '& > *': { position: 'relative', zIndex: 1 },
});

// `color` di-Omit dari StackProps: system prop-nya menerima nyaris apa saja dan
// bikin indexing theme.vars.palette[color] jadi implicit any.
type StatTileProps = Omit<StackProps, 'children' | 'color'> & {
  label: string;
  // Default biru: tile saldo/warga memang minta penekanan. FlowTile (pemasukan/
  // pengeluaran) opt-out ke text.secondary supaya labelnya tidak ikut hijau/merah.
  labelColor?: string;
  children: ReactNode;
  icon?: ShareReportIconName;
  /** Tile sempit (FlowTile) lebih rapi center; tile nominal besar tetap rata kiri. */
  center?: boolean;
  color?: 'primary' | 'info' | 'success' | 'error';
  // Stack polymorphic — dipakai buat RouterLink (butuh `to`) dan ButtonBase.
  component?: ElementType;
  to?: string;
};

export function StatTile({
  sx,
  label,
  labelColor = 'primary.main',
  children,
  icon,
  center = false,
  color = 'primary',
  ...other
}: StatTileProps) {
  return (
    <Stack direction="row" sx={[STAT_TILE_SX, ...(Array.isArray(sx) ? sx : [sx])]} {...other}>
      {/* Tetap block (bukan flex column): FitAmount mengukur clientWidth wrapper-nya,
          dan flex + alignItems bikin wrapper itu menyusut ke lebar teks — probe-nya
          jadi selalu "muat". Center dikerjakan textAlign, bukan alignItems. */}
      <Box sx={{ flexGrow: 1, minWidth: 0, textAlign: center ? 'center' : 'left' }}>
        {/* Ikon duduk sebaris label, bukan jadi kolom sendiri: kolom ikon memotong
            lebar nominal sampai FitAmount jatuh ke bentuk ringkas ("Rp27,8 jt")
            padahal angka penuhnya masih muat. Ukurannya ikut tinggi baris label. */}
        <Stack
          direction="row"
          sx={{
            gap: 0.75,
            mb: 0.5,
            minWidth: 0,
            alignItems: 'center',
            justifyContent: center ? 'center' : 'flex-start',
          }}
        >
          {icon && (
            <Box
              sx={(theme) => ({
                width: 20,
                height: 20,
                flexShrink: 0,
                display: 'flex',
                borderRadius: '50%',
                alignItems: 'center',
                justifyContent: 'center',
                color: `${color}.main`,
                bgcolor: varAlpha(theme.vars.palette[color].mainChannel, 0.12),
              })}
            >
              <ShareReportIcon name={icon} width={13} />
            </Box>
          )}
          {/* caption theme = 12px/regular. Di kartu ringkasan labelnya terlalu lirih,
              jadi naik satu tingkat: 13px + Medium (500). pxToRem supaya ikut skala
              font-size di settings drawer. */}
          <Typography
            variant="caption"
            noWrap
            sx={{ display: 'block', color: labelColor, fontSize: pxToRem(13), fontWeight: 500 }}
          >
            {label}
          </Typography>
        </Stack>
        {children}
      </Box>
    </Stack>
  );
}
