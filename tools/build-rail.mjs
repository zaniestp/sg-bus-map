// SG Bus Map – refreshes the MRT / LRT station list built into index.html (RAIL_RAW) from sgraildata.
// Run by .github/workflows/rail.yml once a month (or by hand: node tools/build-rail.mjs).
//
// What it does:
//   • downloads sg-rail.geojson from github.com/cheeaun/sgraildata (stations + exits, open data)
//   • keeps every station the app already knows in the same order (so line lists stay valid),
//     updates names, positions and exits, and adds new stations at the end; a station that isn't in the data
//     (e.g. added by hand before the data caught up) is kept as it is
//   • rebuilds the straight lines (NS, EW, NE, DT, TE) in code order, e.g. … TE29, TE30, TE31
//   • leaves the loop lines (Circle Line, Changi Airport branch, LRT loops) as they are – if one of
//     them gains or loses a station, it says so in the report so a person can check it
//   • writes index.html (and bumps the app version, sw.js and CHANGELOG.txt) only when something changed
//   • writes tools/rail-report.md for the pull request text
//
// Exit code: 0 always; the file rail-changed.txt says "yes" or "no".
import { readFile, writeFile } from 'node:fs/promises';

const SOURCES = [
  'https://raw.githubusercontent.com/cheeaun/sgraildata/master/data/v1/sg-rail.geojson',
  'https://cdn.jsdelivr.net/gh/cheeaun/sgraildata@master/data/v1/sg-rail.geojson'
];
const LINEAR = ['NS', 'EW', 'NE', 'DT', 'TE'];           // straight lines: rebuilt in code order
const LINE_OF = code => (code.match(/^[A-Z]+/) || [''])[0]; // "TE30" → "TE"
const NUM_OF = code => parseInt((code.match(/\d+/) || ['0'])[0], 10);

async function getJSON(urls) {
  let last;
  for (const u of urls) {
    try { const r = await fetch(u); if (r.ok) return await r.json(); last = new Error(u + ' → ' + r.status); }
    catch (e) { last = e; }
  }
  throw last;
}

const html = await readFile('index.html', 'utf8');
const m = html.match(/^const RAIL_RAW = (\{.*\});$/m);
if (!m) throw new Error('RAIL_RAW not found in index.html');
const old = JSON.parse(m[1]);
const geo = process.env.RAIL_GEOJSON ? JSON.parse(await readFile(process.env.RAIL_GEOJSON, 'utf8')) : await getJSON(SOURCES);   // RAIL_GEOJSON = a local file, for testing

// ---- stations from sgraildata ----
const fix = n => Number(n.toFixed(6));
// "EW4-CG" → "EW4": a bare line prefix (two letters, no number) is a branch marker, not a station code
const cleanCodes = s => String(s).split('-').map(x => x.trim()).filter(x => x && !/^[A-Z]{2}$/.test(x)).join(' ');
const src = new Map();                                  // codes "NS24 NE6 CC1" → station
for (const f of geo.features) {
  const p = f.properties || {};
  if (p.stop_type !== 'station' || !p.station_codes) continue;
  const codes = cleanCodes(p.station_codes);
  const [lng, lat] = f.geometry.coordinates;
  src.set(codes, { name: p.name, codes, lng: fix(lng), lat: fix(lat), exits: [] });
}
for (const f of geo.features) {
  const p = f.properties || {};
  if (p.stop_type !== 'entrance' || !p.station_codes) continue;
  const st = src.get(cleanCodes(p.station_codes));
  if (!st) continue;
  const [lng, lat] = f.geometry.coordinates;
  st.exits.push({ n: String(p.name || '?').replace(/[,;]/g, ' ').trim(), lng, lat });
}
// one exit per name (the data sometimes has two points for exit A); where the app already had that exit,
// keep the point nearest to it so exits don't jump about; numbers in number order, letters in letter order
const exitOrder = (a, b) => (/^\d+$/.test(a) && /^\d+$/.test(b)) ? a - b : a.localeCompare(b, 'en', { numeric: true });
function pickExits(list, oldStr) {
  const old = new Map((oldStr ? oldStr.split(';') : []).map(e => { const [n, x, y] = e.split(','); return [n, [+x, +y]]; }));
  const by = new Map();
  for (const e of list) {
    const o = old.get(e.n), cur = by.get(e.n);
    const d = o ? Math.hypot(e.lng - o[0], e.lat - o[1]) : 0;
    if (!cur || (o && d < cur.d)) by.set(e.n, { ...e, d });
  }
  return [...by.values()].sort((a, b) => exitOrder(a.n, b.n)).map(e => e.n + ',' + e.lng.toFixed(6) + ',' + e.lat.toFixed(6)).join(';');
}
if (src.size < 150) throw new Error('Only ' + src.size + ' stations in sgraildata – looks wrong, stopping');

// ---- merge: keep the old order, update, append new ones ----
const report = { added: [], kept: [], renamed: [], moved: [], exits: [], manual: [] };
const byCode = new Map();                                // any single code → src station
for (const st of src.values()) for (const c of st.codes.split(' ')) byCode.set(c, st);
const used = new Set();
const st2 = [];
const oldIndexToNew = [];
old.st.forEach(([name, codes, lng, lat, ex], i) => {
  // the same station in sgraildata: same codes, or any shared code (codes can change, e.g. CE1 → CC34)
  let s = src.get(codes);
  if (!s) s = codes.split(' ').map(c => byCode.get(c)).find(Boolean);
  // not in the data: keep it (it may have been added by hand before the open data caught up, e.g. a new station)
  if (!s || used.has(s.codes)) { report.kept.push(name + ' (' + codes + ')'); oldIndexToNew[i] = st2.length; st2.push([name, codes, lng, lat, ex]); return; }
  used.add(s.codes);
  if (s.name !== name || s.codes !== codes) report.renamed.push(name + ' (' + codes + ') → ' + s.name + ' (' + s.codes + ')');
  if (Math.abs(s.lng - lng) > 0.0005 || Math.abs(s.lat - lat) > 0.0005) report.moved.push(s.name);
  const exits = s.exits.length ? pickExits(s.exits, ex) : ex;   // never lose exits we already had
  if (exits !== ex) report.exits.push(s.name + ': exits ' + (ex ? ex.split(';').map(e => e.split(',')[0]).join(' ') : 'none') + ' → ' + (exits ? exits.split(';').map(e => e.split(',')[0]).join(' ') : 'none'));
  oldIndexToNew[i] = st2.length;
  st2.push([s.name, s.codes, s.lng, s.lat, exits]);
});
for (const s of src.values()) {
  if (used.has(s.codes)) continue;
  report.added.push(s.name + ' (' + s.codes + ')' + (s.exits.length ? ', ' + new Set(s.exits.map(e => e.n)).size + ' exits' : ', no exits yet'));
  st2.push([s.name, s.codes, s.lng, s.lat, pickExits(s.exits, '')]);
}

// ---- lines ----
const ln2 = {};
const idxOfCode = new Map();
st2.forEach(([, codes], i) => codes.split(' ').forEach(c => idxOfCode.set(c, i)));
for (const [k, L] of Object.entries(old.ln)) {
  if (LINEAR.includes(k)) {
    const list = [...idxOfCode.entries()].filter(([c]) => LINE_OF(c) === k).sort((a, b) => NUM_OF(a[0]) - NUM_OF(b[0])).map(([, i]) => i);
    ln2[k] = { ...L, r: [list, [...list].reverse()] };
  } else {
    const r = L.r.map(q => q.map(i => oldIndexToNew[i]));
    if (r.some(q => q.includes(-1))) { report.manual.push(L.n + ' (' + k + '): a station on it was removed – check by hand'); ln2[k] = { ...L, r: r.map(q => q.filter(i => i >= 0)) }; }
    else ln2[k] = { ...L, r };
    // a new station whose code belongs to this loop line?
    const inLine = new Set(ln2[k].r.flat());
    for (const [c, i] of idxOfCode) if (LINE_OF(c) === k && !inLine.has(i)) report.manual.push(L.n + ' (' + k + '): new station ' + st2[i][0] + ' (' + c + ') is not on the line yet – add it by hand');
  }
}
for (const c of idxOfCode.keys()) {
  const k = LINE_OF(c);
  if (!old.ln[k] && !['PTC', 'STC'].includes(c) && !report.manual.some(x => x.includes(' ' + k + ' '))) report.manual.push('New line code ' + k + ' (' + c + ') – needs a line colour and route by hand');
}

const changed = report.added.length || report.renamed.length || report.moved.length || report.exits.length || report.manual.length;
const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
const lines = [];
const sec = (t, a) => { if (a.length) lines.push('**' + t + '**', ...a.map(x => '- ' + x), ''); };
sec('New stations', report.added);  sec('Renamed / new codes', report.renamed);
sec('Moved more than ~50 m', report.moved); sec('Exit changes', report.exits); sec('⚠ Needs a person to check', report.manual);
await writeFile('tools/rail-report.md', (changed ? lines.join('\n') : 'No changes.') + '\n');
await writeFile('rail-changed.txt', changed ? 'yes' : 'no');
if (!changed) { console.log('No station changes.'); process.exit(0); }

// ---- write index.html, sw.js, CHANGELOG.txt ----
const raw2 = { v: today, st: st2, ln: ln2 };
let out = html.replace(m[0], 'const RAIL_RAW = ' + JSON.stringify(raw2) + ';');
const vm = out.match(/const APP_VERSION = '([\d.]+)', APP_DATE = '[^']*';/);
let ver = '';
if (vm) {
  const parts = vm[1].split('.').map(Number); while (parts.length < 3) parts.push(0); parts[2]++;
  ver = parts.join('.');
  const d = new Date(Date.now() + 8 * 3600000), mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()];
  out = out.replace(vm[0], "const APP_VERSION = '" + ver + "', APP_DATE = '" + d.getUTCDate() + ' ' + mon + ' ' + d.getUTCFullYear() + "';");
  const sw = await readFile('sw.js', 'utf8');
  await writeFile('sw.js', sw.replace(/const VERSION = '[^']*';/, "const VERSION = '" + ver + "';"));
}
await writeFile('index.html', out);
try {
  const cl = await readFile('CHANGELOG.txt', 'utf8');
  const d = new Date(Date.now() + 8 * 3600000), nice = d.getUTCDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  const head = 'v' + ver + ' – ' + nice + '  (station data update, automatic)';
  const entry = head + '\n' + '-'.repeat(head.length) + '\n' + lines.join('\n').replace(/\*\*/g, '') + '\n';
  const at = cl.search(/^v\d/m);
  await writeFile('CHANGELOG.txt', at >= 0 ? cl.slice(0, at) + entry + '\n' + cl.slice(at) : cl + '\n' + entry);
} catch {}
console.log('Station data changed – version ' + ver + '\n' + lines.join('\n'));
