// make-dirty.mjs — takes raw.csv and produces dirty.csv by planting
// realistic data-entry errors. Deterministic (seeded picks) so the
// cleaning demo is reproducible. Run: node make-dirty.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const lines = readFileSync(new URL('./raw.csv', import.meta.url), 'utf8').trim().split('\n');
const header = lines[0];
const rows = lines.slice(1).map((l) => l.split(',').map((s) => s.trim()));
// rows: [date, price, volume]

// 1) Fat-finger prices: extra zero on 3 rows.
const fatFinger = [12, 47, 71];
for (const i of fatFinger) rows[i][1] = String(Math.round(Number(rows[i][1]) * 10));

// 2) Missing values: blank the price on 2 rows, blank the volume on 2 rows.
for (const i of [20, 63]) rows[i][1] = '';
for (const i of [33, 80]) rows[i][2] = '';

// 3) Negative volumes on 2 rows (sign flip, a classic export bug).
for (const i of [8, 55]) rows[i][2] = '-' + rows[i][2];

// 4) Mixed date formats on 6 rows: DD/MM/YYYY and "Mon D, YYYY".
const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function altFormat(iso, style) {
  const [y, m, d] = iso.split('-').map(Number);
  if (style === 0) return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
  return `"${monthNames[m - 1]} ${d}, ${y}"`; // quoted: contains a comma
}
[5, 26, 41].forEach((i) => { rows[i][0] = altFormat(rows[i][0], 0); });
[15, 58, 84].forEach((i) => { rows[i][0] = altFormat(rows[i][0], 1); });

// 5) Duplicate rows: repeat 4 existing rows verbatim.
const dupIdx = [10, 30, 52, 77];
const dups = dupIdx.map((i) => [...rows[i]]);

// 6) Shuffle everything (rows out of chronological order).
const all = [...rows, ...dups];
// Deterministic Fisher-Yates with a tiny LCG so runs are reproducible.
let seed = 42;
const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
for (let i = all.length - 1; i > 0; i--) {
  const j = Math.floor(rand() * (i + 1));
  [all[i], all[j]] = [all[j], all[i]];
}

writeFileSync(new URL('./dirty.csv', import.meta.url), header + '\n' + all.map((r) => r.join(',')).join('\n') + '\n');
console.log(`dirty.csv written: ${all.length} data rows (from ${rows.length} clean rows)`);
console.log('planted: 3 fat-finger prices, 2 missing prices, 2 missing volumes, 2 negative volumes, 6 mixed-format dates, 4 duplicate rows, full shuffle');
