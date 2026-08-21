import type { IconifyProps } from 'src/shared/ui/iconify';

import { Iconify } from 'src/shared/ui/iconify';

// ----------------------------------------------------------------------

const ICONS = {
  'home-2': { linear: 'solar:home-2-linear', bold: 'solar:home-2-bold' },
  'chart-square': { linear: 'solar:chart-square-linear', bold: 'solar:chart-square-bold' },
  'chart-2': { linear: 'solar:chart-2-linear', bold: 'solar:chart-2-bold' },
  graph: { linear: 'solar:graph-linear', bold: 'solar:graph-bold' },
  'bill-list': { linear: 'solar:bill-list-linear', bold: 'solar:bill-list-bold' },
  'chat-round-dots': {
    linear: 'solar:chat-round-dots-linear',
    bold: 'solar:chat-round-dots-bold',
  },
  'wad-of-money': { linear: 'solar:wad-of-money-linear', bold: 'solar:wad-of-money-bold' },
  'hand-money': { linear: 'solar:wad-of-money-linear', bold: 'solar:wad-of-money-bold' },
  'home-angle': { linear: 'solar:home-angle-linear', bold: 'solar:home-angle-bold' },
  'users-group-rounded': {
    linear: 'solar:users-group-rounded-linear',
    bold: 'solar:users-group-rounded-bold',
  },
  'map-point': { linear: 'solar:map-point-linear', bold: 'solar:map-point-bold' },
  share: { linear: 'solar:share-linear', bold: 'solar:share-bold' },
  'alt-arrow-left': {
    linear: 'solar:alt-arrow-left-linear',
    bold: 'solar:alt-arrow-left-bold',
  },
  'alt-arrow-right': {
    linear: 'solar:alt-arrow-right-linear',
    bold: 'solar:alt-arrow-right-bold',
  },
  'arrow-up': { linear: 'solar:arrow-up-linear', bold: 'solar:arrow-up-bold' },
  'arrow-down': { linear: 'solar:arrow-down-linear', bold: 'solar:arrow-down-bold' },
  // Registry lokal cuma punya varian bold untuk panah unduh — dipakai untuk dua-duanya.
  // Tidak ada glyph "dokumen + panah" di registry; panah-ke-baki ini sudah tidak ambigu,
  // apalagi tombolnya duduk di dalam dokumennya sendiri.
  download: { linear: 'solar:download-bold', bold: 'solar:download-bold' },
  // Registry lokal cuma punya varian outline untuk gembok — dipakai untuk dua-duanya.
  lock: { linear: 'solar:lock-password-outline', bold: 'solar:lock-password-outline' },
  danger: { linear: 'solar:danger-linear', bold: 'solar:danger-bold' },
  restart: { linear: 'solar:restart-linear', bold: 'solar:restart-bold' },
  'check-circle': {
    linear: 'solar:check-circle-linear',
    bold: 'solar:check-circle-bold',
  },
  magnifer: { linear: 'solar:magnifer-linear', bold: 'solar:magnifer-bold' },
  'info-circle': {
    linear: 'solar:info-circle-linear',
    bold: 'solar:info-circle-bold',
  },
  'close-circle': {
    linear: 'solar:close-circle-linear',
    bold: 'solar:close-circle-bold',
  },
  // Menu share beranda: link bundel eva + WhatsApp mdi (ditambah ke icon-sets).
  link: { linear: 'eva:link-2-fill', bold: 'eva:link-2-fill' },
  whatsapp: { linear: 'mdi:whatsapp', bold: 'mdi:whatsapp' },
} as const satisfies Record<
  string,
  {
    linear: IconifyProps['icon'];
    bold: IconifyProps['icon'];
  }
>;

export type ShareReportIconName = keyof typeof ICONS;

type ShareReportIconProps = Omit<IconifyProps, 'icon'> & {
  name: ShareReportIconName;
  active?: boolean;
};

export function ShareReportIcon({ name, active = false, ...other }: ShareReportIconProps) {
  const icon = ICONS[name][active ? 'bold' : 'linear'];

  return <Iconify icon={icon} {...other} />;
}
