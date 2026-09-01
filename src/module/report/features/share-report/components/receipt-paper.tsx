import { useId } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';

import { CONFIG } from 'src/shared/config';

// ----------------------------------------------------------------------
// Dekorasi "struk cetak" (referensi: bukti transaksi e-wallet). Dipakai bersama
// oleh struk tunggakan (dialog) dan halaman bukti pembayaran — satu bahasa
// visual, jadi dua dokumen yang sama-sama diteruskan ke grup WhatsApp tidak
// terlihat datang dari dua aplikasi berbeda.
//
// Takik samping harus benar-benar melubangi kertas — warna backdrop tidak bisa
// ditebak — jadi dipakai CSS mask, bukan lingkaran berwarna. Konsekuensinya
// background pindah dari Paper ke tiap blok anak: mask cuma butuh koordinat
// relatif terhadap bloknya sendiri (50% / 100%), tidak perlu mengukur tinggi
// header.
// Semua dekorasi ini hilang saat cetak (displayPrint) — gigi dan perforasi itu
// bahasa struk termal, bukan bahasa lembar tagihan A4.

// Gigi scallop tepi bawah. Pusat lingkaran sengaja diturunkan di bawah tepi kertas
// supaya yang tergigit cuma busur dangkalnya: kalau pusatnya pas di tepi, dua gigitan
// bersinggungan di cusp dan ujungnya jadi lancip. Jarak antar gigi juga dibikin lebih
// lebar dari tali busurnya, jadi ada dataran rata di antara gigi, bukan ujung runcing.
const TOOTH_R = 10; // radius lingkaran pemotong
const TOOTH_DROP = 4; // seberapa jauh pusatnya turun di bawah tepi bawah
const TOOTH_TILE = 28; // jarak antar gigi
const TOOTH_EDGE = 14; // sisa kertas rata di sudut kiri & kanan sebelum gigi pertama
const TOOTH_DEPTH = TOOTH_R - TOOTH_DROP; // dalam gigitan ke dalam kertas

const NOTCH = 9; // radius takik perforasi kiri/kanan

// Watermark logo, dimiringkan ala struk e-wallet. `background-image` tidak dipakai:
// properti background tidak bisa diputar, dan tile-nya selalu sebesar gambarnya
// sendiri — tidak ada cara memberi jarak antar logo. SVG <pattern> memberi dua-duanya
// (patternTransform untuk miring, tile lebih besar dari logo untuk jarak) dan boleh
// mereferensi PNG eksternal selama SVG-nya inline di DOM, bukan data-URI background.
const WATERMARK_TILT = -20; // deg
const WATERMARK_LOGO_W = 116; // px
const WATERMARK_LOGO_H = Math.round((WATERMARK_LOGO_W * 66) / 247); // rasio asli PNG
const WATERMARK_TILE_W = 250; // jarak antar logo — sisa tile jadi ruang kosong
const WATERMARK_TILE_H = 165;

export function ReceiptWatermark() {
  // Dipakai di beberapa blok struk sekaligus, jadi id pattern-nya tidak boleh kembar:
  // titik dua bawaan useId() dibuang karena tidak valid di dalam url(#...).
  const patternId = `receipt-watermark-${useId().replace(/:/g, '')}`;

  return (
    <Box
      component="svg"
      aria-hidden
      sx={(theme) => ({
        top: 0,
        left: 0,
        zIndex: 0,
        width: '100%',
        height: '100%',
        opacity: 0.05,
        position: 'absolute',
        pointerEvents: 'none',
        // Logonya navy — di paper gelap harus dibalik dulu, kalau tidak hilang total.
        ...theme.applyStyles('dark', { opacity: 0.12, filter: 'grayscale(1) invert(1)' }),
      })}
    >
      <defs>
        <pattern
          id={patternId}
          width={WATERMARK_TILE_W}
          height={WATERMARK_TILE_H}
          patternUnits="userSpaceOnUse"
          patternTransform={`rotate(${WATERMARK_TILT})`}
        >
          <image
            href={`${CONFIG.assetsDir}/logo/rtonline-logo.png`}
            x={(WATERMARK_TILE_W - WATERMARK_LOGO_W) / 2}
            y={(WATERMARK_TILE_H - WATERMARK_LOGO_H) / 2}
            width={WATERMARK_LOGO_W}
            height={WATERMARK_LOGO_H}
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </Box>
  );
}

export const receiptSurfaceSx = {
  bgcolor: 'background.paper',
  position: 'relative',
  overflow: 'hidden',
  // Menahan isi struk tetap di atas lapisan watermark.
  '& > *:not(svg)': { position: 'relative' },
} as const;

// Tiap tile opaque penuh kecuali busur transparan di tengah-bawahnya, diulang
// horizontal — hasilnya deretan gigi bulat dangkal. `round` (bukan `repeat-x`)
// merenggangkan tile tipis-tipis supaya jumlahnya bulat: gigi pertama dan terakhir
// selalu utuh, tidak pernah kepotong separuh di ujung, berapa pun lebar kertasnya.
const scallopEdgeSx = {
  mask: `radial-gradient(circle ${TOOTH_R}px at 50% calc(100% + ${TOOTH_DROP}px), transparent 98%, #000) 0 100% / ${TOOTH_TILE}px 100% round no-repeat`,
} as const;

// Dua lingkaran di titik tengah tepi kiri & kanan. `intersect` wajib: default
// composite `add` justru menyatukan area terlihat, bikin takiknya tidak memotong.
// WebKit lama menamai nilai yang sama `source-in`, jadi ditulis dua-duanya.
const notchSx = {
  mask: `radial-gradient(circle ${NOTCH}px at left 50%, transparent 98%, #000), radial-gradient(circle ${NOTCH}px at right 50%, transparent 98%, #000)`,
  maskComposite: 'intersect',
  WebkitMaskComposite: 'source-in',
} as const;

// Pita perforasi: garis dashed + takik setengah lingkaran di kedua tepi.
// Tinggi harus > 2×NOTCH supaya takik tidak menyentuh tepi atas/bawah pita.
export function PerforationBand() {
  return (
    <Box
      sx={{
        height: 20,
        flexShrink: 0,
        displayPrint: 'none',
        position: 'relative',
        bgcolor: 'background.paper',
        ...notchSx,
      }}
    >
      <Box
        sx={{
          top: '50%',
          position: 'absolute',
          left: NOTCH + 6,
          right: NOTCH + 6,
          borderTop: '1px dashed',
          borderColor: 'divider',
        }}
      />
    </Box>
  );
}

// Tepi sobek, dipecah tiga. Sudut kiri/kanan dapat sisa kertas rata selebar
// TOOTH_EDGE; mask sendiri tidak bisa dijamin berhenti sebelum tepi karena lebar
// kertas ikut lebar layar. Pita terpisah (bukan mask di blok isi) juga bikin gigi
// tidak lagi menggigit konten yang lagi di-scroll.
export function ScallopEdge() {
  return (
    <Stack direction="row" sx={{ flexShrink: 0, height: TOOTH_DEPTH, displayPrint: 'none' }}>
      <Box sx={{ width: TOOTH_EDGE, bgcolor: 'background.paper' }} />
      <Box sx={{ flexGrow: 1, bgcolor: 'background.paper', ...scallopEdgeSx }} />
      <Box sx={{ width: TOOTH_EDGE, bgcolor: 'background.paper' }} />
    </Stack>
  );
}
