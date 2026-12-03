// clean.mjs — cleans dirty.csv into clean.csv.
// Node stdlib only. Every fix is logged; a summary with per-class
// counts is printed at the end. Run: node clean.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const log = [];
const counts = {
  date_format_normalized: 0,
  duplicate_removed: 0,
  missing_price_dropped: 0,
  missing_volume_imputed: 0,
  negative_volume_fixed: 0,
  fat_finger_price_fixed: 0,
  rows_sorted: 0,
};
const say = (msg) => { log.push(msg); console.log(msg); };

// --- Minimal quote-aware CSV parser (stdlib has none) ----------------
function parseCSV(text) {
  const rows = [];
  let row = [], field = '', inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.length > 1 || r[0] !== '');
}

// --- Date normalization ----------------------------------------------
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
function normalizeDate(raw) {
  const s = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return { iso: s, changed: false };
  let m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/); // DD/MM/YYYY
  if (m) return { iso: `${m[3]}-${m[2]}-${m[1]}`, changed: true };
  m = s.match(/^([A-Za-z]{3}) (\d{1,2}), (\d{4})$/); // Mon D, YYYY
  if (m && MONTHS[m[1].toLowerCase()]) {
    const iso = `${m[3]}-${String(MONTHS[m[1].toLowerCase()]).padStart(2, '0')}-${String(Number(m[2])).padStart(2, '0')}`;
    return { iso, changed: true };
  }
  return { iso: null, changed: false };
}

const median = (arr) => {
  const a = [...arr].sort((x, y) => x - y);
  return a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2;
};

// --- Load --------------------------------------------------------------
const text = readFileSync(new URL('./dirty.csv', import.meta.url), 'utf8');
const table = parseCSV(text);
const header = table[0].map((h) => h.trim());
say(`input: ${table.length - 1} data rows, columns: ${header.join(', ')}`);

let rows = table.slice(1).map((r, i) => ({
  line: i + 2,
  dateRaw: (r[0] ?? '').trim(),
  priceRaw: (r[1] ?? '').trim(),
  volumeRaw: (r[2] ?? '').trim(),
}));

// --- Step 1: normalize dates, drop unparseable -------------------------
for (const r of rows) {
  const { iso, changed } = normalizeDate(r.dateRaw);
  if (!iso) { say(`DROP line ${r.line}: unparseable date "${r.dateRaw}"`); r.dead = true; continue; }
  if (changed) { counts.date_format_normalized++; say(`FIX date format line ${r.line}: "${r.dateRaw}" -> ${iso}`); }
  r.date = iso;
}
rows = rows.filter((r) => !r.dead);

// --- Step 2: missing price -> drop row ---------------------------------
for (const r of rows) {
  r.price = r.priceRaw === '' ? NaN : Number(r.priceRaw);
  if (!Number.isFinite(r.price)) {
    counts.missing_price_dropped++;
    say(`DROP ${r.date}: missing/invalid price`);
    r.dead = true;
  }
}
rows = rows.filter((r) => !r.dead);

// --- Step 3: volumes — negative -> abs, missing -> median impute -------
const validVols = rows.map((r) => Number(r.volumeRaw)).filter((v) => Number.isFinite(v) && v > 0);
const medVol = Math.round(median(validVols));
for (const r of rows) {
  const v = Number(r.volumeRaw);
  if (r.volumeRaw === '' || !Number.isFinite(v)) {
    counts.missing_volume_imputed++;
    say(`FIX ${r.date}: missing volume imputed with median ${medVol}`);
    r.volume = medVol;
  } else if (v < 0) {
    counts.negative_volume_fixed++;
    say(`FIX ${r.date}: negative volume ${v} -> ${-v}`);
    r.volume = -v;
  } else r.volume = v;
}

// --- Step 4: sort chronologically (log if input was out of order) ------
const before = rows.map((r) => r.date).join('|');
rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
if (rows.map((r) => r.date).join('|') !== before) {
  counts.rows_sorted = 1;
  say('FIX row order: input was not chronological, sorted ascending by date');
}

// --- Step 5: duplicate dates -> keep first ------------------------------
const seen = new Set();
rows = rows.filter((r) => {
  if (seen.has(r.date)) {
    counts.duplicate_removed++;
    say(`FIX duplicate removed: ${r.date} (price ${r.price})`);
    return false;
  }
  seen.add(r.date);
  return true;
});

// --- Step 6: fat-finger prices — compare against local median ----------
for (let i = 0; i < rows.length; i++) {
  const neigh = [];
  for (let j = Math.max(0, i - 3); j <= Math.min(rows.length - 1, i + 3); j++) {
    if (j !== i) neigh.push(rows[j].price);
  }
  const med = median(neigh);
  const ratio = rows[i].price / med;
  if (ratio > 3 || ratio < 1 / 3) {
    const down = rows[i].price / 10, up = rows[i].price * 10;
    const fixed = Math.abs(down / med - 1) < Math.abs(up / med - 1) ? down : up;
    if (fixed / med > 0.5 && fixed / med < 2) {
      counts.fat_finger_price_fixed++;
      say(`FIX fat-finger price ${rows[i].date}: ${rows[i].price} -> ${fixed.toFixed(2)} (local median ${med.toFixed(2)})`);
      rows[i].price = Number(fixed.toFixed(2));
    } else {
      say(`WARN ${rows[i].date}: price ${rows[i].price} is an outlier vs local median ${med.toFixed(2)} but no x10 fix fits; kept as-is`);
    }
  }
}

// --- Write ---------------------------------------------------------------
const out = ['date,price_usd,volume_usd', ...rows.map((r) => `${r.date},${r.price.toFixed(2)},${r.volume}`)];
writeFileSync(new URL('./clean.csv', import.meta.url), out.join('\n') + '\n');

say('');
say(`output: ${rows.length} data rows -> clean.csv`);
say('summary of fixes:');
for (const [k, v] of Object.entries(counts)) say(`  ${k}: ${v}`);
writeFileSync(new URL('./cleaning-log.txt', import.meta.url), log.join('\n') + '\n');
