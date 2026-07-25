// Regenerates src/module/report/features/share-report/data/local.ts.
// One coherent RT story: "RT 004/08 - BERTAKWA", period Juli 2026, tarif iuran
// Rp 30.000/bulan. Warga bayar s/d bulan tertentu, menunggak sesudahnya.
// Now 11 blok (A..K). Every invariant is asserted before the file is written.
//   node scratchpad/gen-local.mjs
import { writeFileSync } from 'node:fs';

const PERIOD = '2026-07';
const RATE = 30000;
const HUT = 25000; // Iuran HUT RI ke-81
const DUKA = 15000; // Kas Kematian

// months behind: from lastPaymentMonth+1 .. PERIOD inclusive (matches
// buildMonthlyBreakdown in the view; monthlyAmount MUST equal RATE * that count).
function monthsBehind(last) {
  if (!last) return 0;
  const [ly, lm] = last.split('-').map(Number);
  const [py, pm] = PERIOD.split('-').map(Number);
  return (py - ly) * 12 + (pm - lm); // e.g. Jun 2026 -> 1, Des 2025 -> 7
}
function monthLabel(ym) {
  const M = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  const [y, m] = ym.split('-').map(Number);
  return `${M[m - 1]} ${y}`;
}
// year-level monthly breakdown (view ignores it, but keep it honest & summing).
function monthlyDetails(last, amount) {
  if (amount === 0) return [];
  const [ly] = last.split('-').map(Number);
  const [py, pm] = PERIOD.split('-').map(Number);
  if (ly === py) return [{ year: py, label: String(py), amount }];
  // spans a year boundary: split at the year edge.
  const inPy = pm * RATE; // Jan..PERIOD of current year
  return [
    { year: ly, label: String(ly), amount: amount - inPy },
    { year: py, label: String(py), amount: inPy },
  ];
}

// Arrears profiles: lastPaymentMonth menentukan berapa bulan menunggak.
const PROFILE = {
  lunas: '2026-07', // 0 bulan
  r1: '2026-06', // 30rb
  r2: '2026-05', // 60rb
  s3: '2026-04', // 90rb
  s5: '2026-02', // 150rb
  b7: '2025-12', // 210rb
  b10: '2025-09', // 300rb
  b14: '2025-05', // 420rb
};
const PROFILE_KEYS = Object.keys(PROFILE);

const FIRST = [
  'Ahmad', 'Bambang', 'Slamet', 'Dewi', 'Eko', 'Hendra', 'Indah', 'Joko', 'Kartika',
  'Muhammad', 'Nur', 'Rudi', 'Siti', 'Teguh', 'Wahyu', 'Riska', 'Fitri', 'Gunawan',
  'Agus', 'Budi', 'Citra', 'Dian', 'Fajar', 'Gita', 'Hari', 'Ika', 'Kurnia',
  'Lina', 'Maman', 'Nanda', 'Puji', 'Rahmat', 'Sri', 'Yusuf', 'Andi', 'Bayu',
  'Erni', 'Firman', 'Herlambang', 'Intan', 'Lukman', 'Ratna', 'Wulan', 'Aditya',
  'Bella', 'Candra', 'Dodi', 'Endang', 'Farhan', 'Galih', 'Hesti', 'Ivan',
];
const LAST = [
  'Fauzi', 'Sutrisno', 'Riyadi', 'Anggraini', 'Prasetyo', 'Wijaya', 'Permatasari',
  'Susilo', 'Sari', 'Rizki', 'Halimah', 'Hartono', 'Aminah', 'Santoso', 'Nugroho',
  'Amelia', 'Handayani', 'Saputra', 'Salim', 'Cahyono', 'Lestari', 'Kusuma',
  'Ramadhan', 'Pratiwi', 'Yanto', 'Widiastuti', 'Wan', 'Marlina', 'Suherman',
  'Pratama', 'Rahayu', 'Hidayat', 'Wahyuni', 'Maulana', 'Setiawan', 'Aji',
  'Susanti', 'Purnama', 'Hakim', 'Dewi', 'Iskandar', 'Firmansyah',
];

// Kode blok = "Blok-" + huruf urut A..K.
// `comp` = berapa KK per profil tunggakan. Sengaja timpang: ada blok tertib
// (Blok-F, 14 dari 18 lunas) dan blok bermasalah (Blok-J, nol lunas, mayoritas
// menunggak >7 bulan) supaya chart komposisi punya spread nyata (~15x).
// Jumlah seluruh KK harus 143 (= beranda.hunian/warga).
const BLOKS = [
  { comp: { lunas: 10, r1: 4, r2: 2 } }, // 16
  { comp: { lunas: 2, r1: 3, r2: 2, s3: 2, s5: 1, b7: 1, b10: 1 } }, // 12
  { comp: { lunas: 1, r1: 1, s3: 1, b7: 2, b10: 2, b14: 2 } }, // 9
  { comp: { lunas: 6, r1: 3, r2: 3, s3: 2 } }, // 14
  { comp: { r2: 2, s3: 3, s5: 2, b7: 2, b10: 2 } }, // 11
  { comp: { lunas: 14, r1: 3, r2: 1 } }, // 18
  { comp: { lunas: 3, r1: 2, s3: 2, b7: 1, b10: 1, b14: 1 } }, // 10
  { comp: { lunas: 1, r1: 4, r2: 3, s3: 2, s5: 1, b7: 1, b14: 1 } }, // 13
  { comp: { lunas: 9, r1: 3, r2: 2, s5: 1 } }, // 15
  { comp: { s3: 1, b7: 2, b10: 3, b14: 2 } }, // 8
  { comp: { lunas: 5, r1: 5, r2: 3, s3: 2, s5: 1, b10: 1 } }, // 17
];
const TOTAL_RUMAH = 143; // = beranda.hunian / beranda.warga
const BLOK_CODES = BLOKS.map((_b, i) => `Blok-${String.fromCharCode(65 + i)}`);
const blokSize = (comp) => Object.values(comp).reduce((s, n) => s + n, 0);

// Komposisi -> daftar profil, round-robin antar bucket supaya profil sejenis
// tidak menggumpal di nomor rumah yang berurutan.
function expandComp(comp) {
  const buckets = PROFILE_KEYS.filter((k) => comp[k]).map((k) => Array(comp[k]).fill(k));
  const out = [];
  while (buckets.some((b) => b.length > 0)) {
    for (const b of buckets) if (b.length > 0) out.push(b.pop());
  }
  return out;
}

let nameSeq = 0;
function nextName() {
  const f = FIRST[nameSeq % FIRST.length];
  const l = LAST[(nameSeq * 7 + 3) % LAST.length];
  nameSeq += 1;
  return `${f} ${l}`;
}

let wargaSeq = 0;
function buildWarga(blokCode, idx, houseNo, key) {
  const last = PROFILE[key];
  const behind = monthsBehind(last);
  const monthlyAmount = RATE * behind;
  const seq = wargaSeq;
  wargaSeq += 1;
  // Insidentil lepas dari profil arrears, tapi hanya untuk yang belum lunas —
  // warga lunas harus tetap totalAmount 0 (view menampilkan chip "Lunas").
  const incidentalDetails = [];
  if (monthlyAmount > 0) {
    if (seq % 3 === 0) {
      incidentalDetails.push({ year: null, label: 'Iuran HUT RI ke-81', amount: HUT });
    }
    if (seq % 5 === 0) {
      incidentalDetails.push({ year: null, label: 'Kas Kematian', amount: DUKA });
    }
  }
  const incidentalAmount = incidentalDetails.reduce((s, d) => s + d.amount, 0);
  const houseCode = `${blokCode}-${String(houseNo).padStart(2, '0')}`;
  return {
    id: `${blokCode}-${idx}`,
    name: nextName(),
    houseCode,
    photoUrl: null,
    lastPaymentMonth: last,
    lastPaymentLabel: monthLabel(last),
    monthlyAmount,
    monthlyDetails: monthlyDetails(last, monthlyAmount),
    incidentalAmount,
    incidentalDetails,
    totalAmount: monthlyAmount + incidentalAmount,
  };
}

const rt = {
  name: 'RT 004/08 - Perumahan Bumi Bertakwa',
  logoUrl: null,
  housingName: 'Perumahan Bumi Bertakwa',
  address: 'RT 004/08',
};

const bloks = BLOKS.map(({ comp }, bi) => {
  const code = BLOK_CODES[bi];
  const items = expandComp(comp).map((key, i) => buildWarga(code, i, i * 2 + 2, key));
  const sum = (f) => items.reduce((s, w) => s + f(w), 0);
  return {
    code,
    wargaCount: items.length,
    totalAmount: sum((w) => w.totalAmount),
    monthlyAmount: sum((w) => w.monthlyAmount),
    incidentalAmount: sum((w) => w.incidentalAmount),
    items,
  };
});

// ---- keuangan Iuran Warga children: 11 blok summing exactly 19_500_000 ----
// Bobot = jumlah bulan yang benar-benar terbayar tahun ini (7 bulan Jan..Jul
// dikurangi bulan menunggak, di-cap 7), jadi blok tertib menyetor paling besar
// dan blok bermasalah paling kecil. Dibulatkan 50rb, blok terakhir serap sisa.
const IURAN_TOTAL = 19_500_000;
const MONTHS_YTD = 7; // Jan..Jul 2026
const paidMonths = (b) =>
  b.items.reduce((s, w) => s + (MONTHS_YTD - Math.min(w.monthlyAmount / RATE, MONTHS_YTD)), 0);
const weights = bloks.map(paidMonths);
const weightTotal = weights.reduce((s, w) => s + w, 0);
const iuranChildren = bloks.map((b, i) => ({
  label: b.code,
  amount: Math.round((IURAN_TOTAL * weights[i]) / weightTotal / 50000) * 50000,
  children: [],
}));
iuranChildren[iuranChildren.length - 1].amount =
  IURAN_TOTAL - iuranChildren.slice(0, -1).reduce((s, c) => s + c.amount, 0);

// ---------------------------- assertions ----------------------------
function assert(cond, msg) {
  if (!cond) throw new Error(`INVARIANT FAILED: ${msg}`);
}
for (const blok of bloks) {
  for (const w of blok.items) {
    assert(
      w.monthlyAmount === RATE * monthsBehind(w.lastPaymentMonth),
      `${w.id} monthly ${w.monthlyAmount} != rate*behind`
    );
    assert(
      w.totalAmount === w.monthlyAmount + w.incidentalAmount,
      `${w.id} total mismatch`
    );
    assert(
      w.monthlyDetails.reduce((s, d) => s + d.amount, 0) === w.monthlyAmount,
      `${w.id} monthlyDetails sum mismatch`
    );
    assert(
      w.incidentalDetails.reduce((s, d) => s + d.amount, 0) === w.incidentalAmount,
      `${w.id} incidentalDetails sum mismatch`
    );
    assert(
      w.monthlyAmount > 0 || w.totalAmount === 0,
      `${w.id} lunas tapi totalAmount != 0`
    );
  }
  const s = (f) => blok.items.reduce((a, w) => a + f(w), 0);
  assert(blok.wargaCount === blok.items.length, `${blok.code} wargaCount`);
  assert(blok.totalAmount === s((w) => w.totalAmount), `${blok.code} totalAmount`);
  assert(blok.monthlyAmount === s((w) => w.monthlyAmount), `${blok.code} monthlyAmount`);
  assert(blok.incidentalAmount === s((w) => w.incidentalAmount), `${blok.code} incidentalAmount`);
}
assert(iuranChildren.reduce((s, c) => s + c.amount, 0) === IURAN_TOTAL, 'iuran children sum');
assert(iuranChildren.every((c) => c.amount > 0), 'iuran children ada yang <= 0');
assert(
  BLOKS.reduce((s, b) => s + blokSize(b.comp), 0) === TOTAL_RUMAH,
  `total KK != ${TOTAL_RUMAH} (beranda.hunian/warga)`
);
BLOK_CODES.forEach((code, i) => {
  assert(code === `Blok-${String.fromCharCode(65 + i)}`, `${code} suffix tidak urut`);
  assert(bloks[i].items.length === blokSize(BLOKS[i].comp), `${code} size != komposisi`);
  assert(bloks[i].items.every((w) => w.houseCode.startsWith(`${code}-`)), `${code} houseCode prefix`);
});

const totalItems = bloks.reduce((s, b) => s + b.items.length, 0);
const totalMenunggak = bloks.reduce(
  (s, b) => s + b.items.filter((w) => w.totalAmount > 0).length,
  0
);
console.log(`bloks=${bloks.length} rumah=${totalItems} menunggak=${totalMenunggak}`);
console.log(`total tunggakan=${bloks.reduce((s, b) => s + b.totalAmount, 0).toLocaleString('id')}`);

// ---------------------------- keuangan: 6 months ----------------------------
// July stays the hand-anchored BERTAKWA story (saldoAwal 29.75jt, saldoAkhir
// 37.35jt = beranda.saldoKas; Iuran Warga carries the per-blok children). The
// five months before it (Feb..Jun 2026) are chained history for the demo: each
// saldoAkhir feeds the next saldoAwal, and three months showcase edge cases —
// Feb: zero expenses; Mar: expenses > income; Jun: no operational income.
// Apr/Mei/Jun totals mirror the beranda cash chart.
const line = (label, amount) => ({ label, amount, children: [] });
const section = (lines) => ({ lines, total: lines.reduce((s, l) => s + l.amount, 0) });
// Split a saldo total into Kas/Bank/QRIS (25/65/10, rounded 50rb, QRIS absorbs
// the remainder) — same "last bucket serap sisa" trick as iuranChildren.
function splitSaldo(total) {
  const kas = Math.round((total * 0.25) / 50000) * 50000;
  const bank = Math.round((total * 0.65) / 50000) * 50000;
  return [line('Kas Tunai', kas), line('Bank BCA', bank), line('QRIS', total - kas - bank)];
}

// July's saldoAwal breakdown, reused as June's saldoAkhir so the 06->07 pager
// boundary matches exactly (same total 29.75jt AND same per-storage split).
const JULY_SALDO_AWAL_LINES = [
  line('Kas Tunai', 8250000),
  line('Bank BCA', 18750000),
  line('QRIS', 2750000),
];
const OPENING_SALDO = 4_750_000; // Feb saldoAwal (opening anchor; chains up to July's 29.75jt)
const OPERASIONAL_ORDER = ['Iuran Kebersihan', 'Sewa Fasilitas Warga', 'Pendapatan Lainnya'];

// Pre-July months. operasional: omit a key (or set 0) to drop that penerimaan
// line; empty operasional -> only Iuran Warga. pengeluaran: [] -> zero expenses.
const KEUANGAN_MONTHS = [
  {
    period: '2026-02', // showcase: NO EXPENSES (pengeluaran total Rp 0)
    iuran: 14_000_000,
    operasional: { 'Iuran Kebersihan': 1_500_000, 'Sewa Fasilitas Warga': 750_000, 'Pendapatan Lainnya': 250_000 },
    pengeluaran: [],
  },
  {
    period: '2026-03', // showcase: EXPENSES > INCOME (net -5.0jt; big Perawatan)
    iuran: 13_500_000,
    operasional: { 'Iuran Kebersihan': 2_500_000, 'Sewa Fasilitas Warga': 1_000_000, 'Pendapatan Lainnya': 500_000 },
    pengeluaran: [
      ['Keamanan Lingkungan', 8_000_000],
      ['Kebersihan dan Pengangkutan Sampah', 4_500_000],
      ['Perawatan Lingkungan', 6_500_000],
      ['Listrik Fasilitas Umum', 2_800_000],
      ['Administrasi', 700_000],
    ],
  },
  {
    period: '2026-04', // normal (totals = beranda cash chart)
    iuran: 18_600_000,
    operasional: { 'Iuran Kebersihan': 4_800_000, 'Sewa Fasilitas Warga': 2_000_000, 'Pendapatan Lainnya': 1_000_000 },
    pengeluaran: [
      ['Keamanan Lingkungan', 7_500_000],
      ['Kebersihan dan Pengangkutan Sampah', 4_200_000],
      ['Listrik Fasilitas Umum', 2_800_000],
      ['Perawatan Lingkungan', 3_100_000],
      ['Kegiatan Warga', 1_300_000],
      ['Administrasi', 600_000],
    ],
  },
  {
    period: '2026-05', // normal (totals = beranda cash chart)
    iuran: 18_900_000,
    operasional: { 'Iuran Kebersihan': 5_000_000, 'Sewa Fasilitas Warga': 2_000_000, 'Pendapatan Lainnya': 1_000_000 },
    pengeluaran: [
      ['Keamanan Lingkungan', 7_500_000],
      ['Kebersihan dan Pengangkutan Sampah', 4_200_000],
      ['Listrik Fasilitas Umum', 2_900_000],
      ['Perawatan Lingkungan', 3_300_000],
      ['Kegiatan Warga', 1_250_000],
      ['Administrasi', 650_000],
    ],
  },
  {
    period: '2026-06', // showcase: NO OPERATIONAL INCOME (only Iuran Warga; net -0.5jt)
    iuran: 19_700_000,
    operasional: {},
    pengeluaran: [
      ['Keamanan Lingkungan', 7_500_000],
      ['Kebersihan dan Pengangkutan Sampah', 4_200_000],
      ['Listrik Fasilitas Umum', 2_900_000],
      ['Perawatan Lingkungan', 3_200_000],
      ['Kegiatan Warga', 1_750_000],
      ['Administrasi', 650_000],
    ],
  },
];

const allMonths = {};
let prevAkhirLines = splitSaldo(OPENING_SALDO); // Feb saldoAwal
for (const cfg of KEUANGAN_MONTHS) {
  const saldoAwal = section(prevAkhirLines);
  const penerimaan = section([
    line('Iuran Warga', cfg.iuran),
    ...OPERASIONAL_ORDER.filter((k) => cfg.operasional[k]).map((k) => line(k, cfg.operasional[k])),
  ]);
  const pengeluaran = section(cfg.pengeluaran.map(([l, a]) => line(l, a)));
  const akhirTotal = saldoAwal.total + penerimaan.total - pengeluaran.total;
  const akhirLines = cfg.period === '2026-06' ? JULY_SALDO_AWAL_LINES : splitSaldo(akhirTotal);
  allMonths[cfg.period] = { rt, saldoAwal, penerimaan, pengeluaran, saldoAkhir: section(akhirLines) };
  prevAkhirLines = akhirLines;
}

// July — unchanged BERTAKWA statement (Iuran Warga keeps the per-blok children).
allMonths['2026-07'] = {
  rt,
  saldoAwal: section(JULY_SALDO_AWAL_LINES),
  penerimaan: section([
    { label: 'Iuran Warga', amount: IURAN_TOTAL, children: iuranChildren },
    line('Iuran Kebersihan', 4800000),
    line('Sewa Fasilitas Warga', 2250000),
    line('Pendapatan Lainnya', 1250000),
  ]),
  pengeluaran: section([
    line('Keamanan Lingkungan', 7500000),
    line('Kebersihan dan Pengangkutan Sampah', 4200000),
    line('Listrik Fasilitas Umum', 2850000),
    line('Perawatan Lingkungan', 3250000),
    line('Kegiatan Warga', 1750000),
    line('Administrasi', 650000),
  ]),
  saldoAkhir: section([line('Kas Tunai', 9100000), line('Bank BCA', 24800000), line('QRIS', 3450000)]),
};

const KEUANGAN_KEYS = Object.keys(allMonths).sort();

// keuangan assertions
{
  let prevAkhir = null;
  for (const key of KEUANGAN_KEYS) {
    const d = allMonths[key];
    for (const [name, sec] of Object.entries(d)) {
      if (name === 'rt') continue;
      assert(
        sec.lines.reduce((s, l) => s + l.amount, 0) === sec.total,
        `${key} ${name} lines sum != total`
      );
    }
    assert(
      d.saldoAkhir.total === d.saldoAwal.total + d.penerimaan.total - d.pengeluaran.total,
      `${key} saldoAkhir != saldoAwal + penerimaan - pengeluaran`
    );
    assert(d.saldoAwal.total > 0 && d.saldoAkhir.total > 0, `${key} saldo <= 0`);
    if (prevAkhir !== null) assert(d.saldoAwal.total === prevAkhir, `${key} saldoAwal != prev saldoAkhir`);
    prevAkhir = d.saldoAkhir.total;
  }
  assert(allMonths['2026-02'].pengeluaran.total === 0, 'Feb pengeluaran != 0');
  assert(
    allMonths['2026-03'].pengeluaran.total > allMonths['2026-03'].penerimaan.total,
    'Mar bukan pengeluaran>pemasukan'
  );
  assert(
    allMonths['2026-06'].penerimaan.lines.length === 1 &&
      allMonths['2026-06'].penerimaan.lines[0].label === 'Iuran Warga',
    'Jun harus hanya Iuran Warga (tanpa operasional)'
  );
  assert(allMonths['2026-07'].saldoAkhir.total === 37350000, 'Jul saldoAkhir != 37.35jt');
}
console.log(`keuangan months=${KEUANGAN_KEYS.join(',')}`);

// ---------------------------- emit local.ts ----------------------------
const j = (v) => JSON.stringify(v);
function wargaLit(w) {
  return `        {
          id: ${j(w.id)},
          name: ${j(w.name)},
          houseCode: ${j(w.houseCode)},
          photoUrl: null,
          lastPaymentMonth: ${j(w.lastPaymentMonth)},
          lastPaymentLabel: ${j(w.lastPaymentLabel)},
          monthlyAmount: ${w.monthlyAmount},
          monthlyDetails: ${j(w.monthlyDetails)},
          incidentalAmount: ${w.incidentalAmount},
          incidentalDetails: ${j(w.incidentalDetails)},
          totalAmount: ${w.totalAmount},
        },`;
}
function blokLit(b) {
  return `    {
      code: ${j(b.code)},
      wargaCount: ${b.wargaCount},
      totalAmount: ${b.totalAmount},
      monthlyAmount: ${b.monthlyAmount},
      incidentalAmount: ${b.incidentalAmount},
      items: [
${b.items.map(wargaLit).join('\n')}
      ],
    },`;
}
function iuranLit(c) {
  return `          { label: ${j(c.label)}, amount: ${c.amount}, children: [] },`;
}
// Compact literal for a keuangan month (fm:fix reflows it). Handles the July
// Iuran Warga children; every other line has children: [].
function keuLineLit(l) {
  const kids = (l.children || []).map((c) => `{ label: ${j(c.label)}, amount: ${c.amount}, children: [] }`);
  return `{ label: ${j(l.label)}, amount: ${l.amount}, children: [${kids.join(', ')}] }`;
}
function keuSectionLit(sec) {
  return `{ lines: [${sec.lines.map(keuLineLit).join(', ')}], total: ${sec.total} }`;
}
function keuMonthLit(d) {
  return `{ rt, saldoAwal: ${keuSectionLit(d.saldoAwal)}, penerimaan: ${keuSectionLit(d.penerimaan)}, pengeluaran: ${keuSectionLit(d.pengeluaran)}, saldoAkhir: ${keuSectionLit(d.saldoAkhir)} }`;
}

const keuByMonthLit = KEUANGAN_KEYS.map((k) => `  ${j(k)}: ${keuMonthLit(allMonths[k])},`).join('\n');

const out = `import type { LaporanKeuanganData, LaporanTunggakanData } from '../types';

// Local demo dataset for the public share reports. One coherent RT story:
// "RT 004/08 - BERTAKWA", period Juli 2026 — warga sudah bayar sampai bulan
// tertentu, menunggak sesudahnya. Tarif iuran Rp 30.000/bulan. 11 blok rumah
// (${BLOK_CODES[0]}..${BLOK_CODES[BLOK_CODES.length - 1]}), ukuran blok bervariasi ${Math.min(...bloks.map((b) => b.items.length))}-${Math.max(...bloks.map((b) => b.items.length))} KK = ${totalItems} rumah;
// tunggakan per blok sengaja timpang (blok tertib vs blok bermasalah), setoran
// "Iuran Warga" per blok mengikutinya. Angka keuangan internal-consistent:
// 29.75jt + 27.8jt - 20.2jt = 37.35jt, dan saldoAkhir 37.35jt = saldoKas di
// beranda. Regenerated by scratchpad/gen-local.mjs (asserts every invariant).

const rt = {
  name: 'RT 004/08 - Perumahan Bumi Bertakwa',
  logoUrl: null,
  housingName: 'Perumahan Bumi Bertakwa',
  address: 'RT 004/08',
};

// Six chained monthly statements, Feb..Jul 2026. July is the default (unchanged
// BERTAKWA story). Feb has zero expenses, Mar has expenses > income, Jun has no
// operational income — see scratchpad/gen-local.mjs KEUANGAN_MONTHS.
export const localLaporanKeuanganByMonth: Record<string, LaporanKeuanganData> = {
${keuByMonthLit}
};

/** Sorted month keys present in localLaporanKeuanganByMonth ('2026-02'..'2026-07'). */
export const LOCAL_KEUANGAN_MONTHS = Object.keys(localLaporanKeuanganByMonth).sort();

/** Default statement (July 2026) — kept for back-compat with existing imports. */
export const localLaporanKeuangan: LaporanKeuanganData = localLaporanKeuanganByMonth['2026-07'];

export const localLaporanTunggakan: LaporanTunggakanData = {
  rt,
  period: '2026-07',
  bloks: [
${bloks.map(blokLit).join('\n')}
  ],
};
`;

writeFileSync(
  new URL('../src/module/report/features/share-report/data/local.ts', import.meta.url),
  out
);
console.log('wrote local.ts');
