// Builds places.json for SG Bus Map: official building information from data.gov.sg (Singapore Open Data Licence)
//   - HDB Property Information (HDB): what each HDB block is (homes, shops, hawker, car park, pavilion, other)
//   - General information of schools (MOE): school postal codes
//   - URA No of Dwelling Units (URA): postal codes of private homes (condos, landed)
//   - SFA licensed eating establishments (two GeoJSON lists, merged): the food licences at each premises' postal code.
//     Counts go into places.json (food band / Food colour); the names go into eats.json, which the app loads only
//     when you open a building card
//   - ACRA Information on Corporate Entities (ACRA, collection 2: 27 files A–Z + others): for each postal code, how many
//     live businesses are registered there as food & drink (SSIC 56), shops (47) or offices – used only for buildings
//     that no other official list and no map pin explains (e.g. a business park with a food court)
// Run by .github/workflows/places.yml once a month (and on demand). Node 20+, no packages needed.
// Optional: repo secret DATAGOV_KEY (your data.gov.sg API key) for higher rate limits.
import { readFile, writeFile } from 'node:fs/promises';

const DATASETS = {
  hdb: 'd_17f5382f26140b1fdae0ba2ef6239d2f',
  schools: 'd_688b934f82c1059ed0a6993d2a829089',
  priv: 'd_be71daeab5930f96b90ad2857454d876'
};
const API = process.env.DATAGOV_API || 'https://api-open.data.gov.sg/v1/public/api/datasets/';   // (override only for testing)
const KEY = process.env.DATAGOV_KEY || '';
const OUT = 'places.json';
const EATS_OUT = 'eats.json';
const SFA_IDS = ['d_546a95c5e6a0a264a82247ec107a0629', 'd_795cd2ffc806f38da83b144a0ec2d64b'];   // grading list, eating establishments
const ACRA_COLLECTION = 'https://api-production.data.gov.sg/v2/public/api/collections/2/metadata';
// in case the collection list can't be read: the files we know of (the job still works, with fewer businesses)
const ACRA_KNOWN = ['d_8575e84912df3c28995b8e6e0e05205a', 'd_acbc938ec77af18f94cecc4a7c9ec720', 'd_b58303c68e9cf0d2ae93b73ffdbfbfa1',
  'd_85518d970b8178975850457f60f1e738', 'd_5573b0db0575db32190a2ad27919a7aa', 'd_181005ca270b45408b4cdfc954980ca2', 'd_2b8c54b2a490d2fa36b925289e5d9572',
  'd_df7d2d661c0c11a7c367c9ee4bf896c1', 'd_e97e8e7fc55b85a38babf66b0fa46b73', 'd_af2042c77ffaf0db5d75561ce9ef5688', 'd_31af23fdb79119ed185c256f03cb5773',
  'd_4e3db8955fdcda6f9944097bef3d2724'];
const sleep = ms => new Promise(r => setTimeout(r, ms));

// street names: HDB writes "MARSILING DR", OneMap "MARSILING DRIVE" – both become the same key.
// (The app uses the identical function – keep the two in step.)
const ABBR = { AVE: 'AVENUE', AV: 'AVENUE', DR: 'DRIVE', ST: 'STREET', RD: 'ROAD', CRES: 'CRESCENT', CTRL: 'CENTRAL', NTH: 'NORTH', STH: 'SOUTH',
  UPP: 'UPPER', LOR: 'LORONG', BT: 'BUKIT', JLN: 'JALAN', TG: 'TANJONG', KG: 'KAMPONG', CL: 'CLOSE', PL: 'PLACE', PK: 'PARK', TER: 'TERRACE',
  GDNS: 'GARDENS', GDN: 'GARDEN', HTS: 'HEIGHTS', CTR: 'CENTRE', VW: 'VIEW', MKT: 'MARKET', CWEALTH: 'COMMONWEALTH', GR: 'GROVE', LK: 'LINK',
  SQ: 'SQUARE', BLVD: 'BOULEVARD', MT: 'MOUNT', HWY: 'HIGHWAY', EXPY: 'EXPRESSWAY', WK: 'WALK' };
export function canonStreet(s) {
  return String(s || '').toUpperCase().replace(/\bST\.\s*/g, 'SAINT ').replace(/['’.]/g, '').replace(/[^A-Z0-9]+/g, ' ').trim()
    .split(' ').map(w => ABBR[w] || w).join(' ');
}

async function api(path) {
  for (let i = 0; i < 6; i++) {
    const r = await fetch(API + path, { headers: KEY ? { 'x-api-key': KEY } : {} });
    if (r.status === 429) { await sleep(5000 * (i + 1)); continue; }
    const d = await r.json().catch(() => ({}));
    return d;
  }
  throw new Error('data.gov.sg keeps saying "too many requests" – add a DATAGOV_KEY secret or try later');
}
async function download(id) {
  let d = await api(id + '/poll-download');
  if (!(d.data && d.data.url)) {
    await api(id + '/initiate-download');
    for (let i = 0; i < 30 && !(d.data && d.data.url); i++) { await sleep(3000); d = await api(id + '/poll-download'); }
  }
  if (!(d.data && d.data.url)) throw new Error('no download link for ' + id + ': ' + JSON.stringify(d).slice(0, 300));
  const r = await fetch(d.data.url);
  if (!r.ok) throw new Error('download ' + id + ' failed: ' + r.status);
  return r.text();
}
function parseCSV(text) {                 // small CSV reader (quotes, commas and newlines inside quotes)
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift().map(h => h.trim().toLowerCase().replace(/^﻿/, ''));
  return rows.filter(r => r.length > 1).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
}
const pc6 = v => { const s = String(v ?? '').replace(/\D/g, ''); return s && s.length <= 6 ? s.padStart(6, '0') : ''; };

async function buildHdb() {
  const rows = parseCSV(await download(DATASETS.hdb));
  const yes = v => /^y/i.test(v || '');
  const out = {}; let n = 0;
  for (const r of rows) {
    const blk = (r.blk_no || '').toUpperCase(), st = canonStreet(r.street);
    if (!blk || !st) continue;
    const f = (yes(r.residential) ? 'R' : '') + (yes(r.commercial) ? 'C' : '') + (yes(r.market_hawker) ? 'H' : '') +
              (yes(r.multistorey_carpark) ? 'P' : '') + (yes(r.precinct_pavilion) ? 'V' : '') + (yes(r.miscellaneous) ? 'M' : '');
    (out[st] ||= []).push(blk + ':' + (f || '-')); n++;
  }
  if (n < 8000) throw new Error('HDB list looks too short (' + n + ' blocks)');
  for (const k in out) out[k] = out[k].join(',');
  return { data: out, count: n };
}
async function buildSchools() {
  const rows = parseCSV(await download(DATASETS.schools));
  const out = {};
  for (const r of rows) { const p = pc6(r.postal_code); if (p && r.school_name) out[p] = r.school_name.toUpperCase(); }
  const n = Object.keys(out).length;
  if (n < 250) throw new Error('school list looks too short (' + n + ')');
  return { data: out, count: n };
}
async function buildPriv() {
  const gj = JSON.parse(await download(DATASETS.priv));
  const set = new Set();
  for (const f of gj.features || []) { const p = pc6(f.properties && f.properties.POSTALCODE); if (p) set.add(+p); }
  if (set.size < 5000) throw new Error('private homes list looks too short (' + set.size + ')');
  const sorted = [...set].sort((a, b) => a - b);
  // postal codes as gaps from the previous one, in base 36 → much smaller file
  let prev = 0; const enc = sorted.map(v => { const d = (v - prev).toString(36); prev = v; return d; }).join(',');
  return { data: enc, count: set.size };
}

// ---- ACRA: what kind of businesses are registered at each postal code ----
// a light CSV walker: calls back with each row's cells (arrays, no objects – the files are big)
function eachCSVRow(text, cb) {
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (q) { if (c === 34) { if (text.charCodeAt(i + 1) === 34) { cell += '"'; i++; } else q = false; } else cell += text[i]; }
    else if (c === 34) q = true;
    else if (c === 44) { row.push(cell); cell = ''; }
    else if (c === 10 || c === 13) { if (c === 13 && text.charCodeAt(i + 1) === 10) i++; row.push(cell); cb(row); row = []; cell = ''; }
    else cell += text[i];
  }
  if (cell !== '' || row.length) { row.push(cell); cb(row); }
}
const DEAD = /cancel|terminat|struck|dissolv|ceased|expired|gazett|wound|liquidat|deregist|de-regist|amalgamat|converted|inactive/i;
// SSIC 2020 → f = food & drink (56), s = shop (47), c = office / commercial (46 wholesale, 58–66, 68–75, 77–82), else nothing
function ssicKind(code) {
  const d2 = parseInt(String(code).slice(0, 2), 10);
  if (!d2) return '';
  if (d2 === 56) return 'f';
  if (d2 === 47) return 's';
  if (d2 === 46 || (d2 >= 58 && d2 <= 66) || (d2 >= 68 && d2 <= 75) || (d2 >= 77 && d2 <= 82)) return 'c';
  return '';
}
// the colour a postal code gets – only with enough businesses to be sure (registered addresses aren't always shops)
function acraCat(f, s, c) {
  const retail = f >= 5 || s >= 5, low = f >= s ? 'F' : 'S';
  // lots of offices: food / shops at the bottom – unless they're a tiny share (a corporate-secretary address
  // where hundreds of companies are registered, including a few restaurants elsewhere)
  if (retail && c >= 10 && c >= 2 * (f + s)) return (f + s) * 20 >= c ? 'C' + low : 'C';
  if (retail) return low;
  if (c >= 10) return 'C';
  return '';
}
async function acraIds() {
  try {
    const r = await fetch(ACRA_COLLECTION, { headers: KEY ? { 'x-api-key': KEY } : {} });
    const d = await r.json();
    const ids = (d.data && d.data.collectionMetadata && d.data.collectionMetadata.childDatasets) || [];
    if (ids.length >= 20) return { ids, all: true };
  } catch {}
  return { ids: ACRA_KNOWN, all: false };
}
async function buildAcra() {
  const { ids, all } = await acraIds();
  const per = new Map();                                     // postal → [f, s, c]
  let live = 0, files = 0;
  for (const id of ids) {
    let text;
    try { text = await download(id); } catch (e) { console.log('  ACRA file', id, 'skipped:', e.message); continue; }
    let head = null, iP = -1, iSt = -1, iS1 = -1, iS2 = -1;
    eachCSVRow(text, row => {
      if (!head) {
        head = row.map(h => h.trim().toLowerCase().replace(/^\ufeff/, ''));
        iP = head.indexOf('postal_code'); iSt = head.findIndex(h => /status/.test(h));
        iS1 = head.indexOf('primary_ssic_code'); iS2 = head.indexOf('secondary_ssic_code');
        return;
      }
      if (iP < 0 || iS1 < 0 || row.length <= iS1) return;
      if (iSt >= 0 && DEAD.test(row[iSt] || '')) return;
      const p = pc6(row[iP]); if (!p || p === '000000') return;
      const k = ssicKind(row[iS1]) || ssicKind(iS2 >= 0 ? row[iS2] : '');
      if (!k) return;
      live++;
      const v = per.get(p) || per.set(p, [0, 0, 0]).get(p);
      v[k === 'f' ? 0 : k === 's' ? 1 : 2]++;
    });
    files++; text = null;
    console.log('  ACRA file', files + '/' + ids.length, 'done');
  }
  if (files < 10 || live < 50000) throw new Error('ACRA data looks too small (' + files + ' files, ' + live + ' businesses)');
  // only postal codes that get a colour; as gaps from the previous postal code (base 36) + category + counts
  const keep = [...per.entries()].map(([p, [f, s, c]]) => [+p, acraCat(f, s, c), f, s, c]).filter(x => x[1]).sort((a, b) => a[0] - b[0]);
  let prev = 0;
  const enc = keep.map(([p, cat, f, s, c]) => { const g = (p - prev).toString(36); prev = p; return g + ':' + cat + ':' + [f, s, c].map(n => n.toString(36)).join('.'); }).join(',');
  if (!all) console.log('  (could not read the ACRA collection list – used the ' + ids.length + ' files we know)');
  return { data: enc, count: keep.length };
}

// ---- SFA: licensed eating establishments, grouped by premises postal code ----
// Each GeoJSON feature has its fields either as properties or inside an HTML table in "Description".
function sfaFields(f) {
  const p = f.properties || {}, o = {};
  for (const [k, v] of Object.entries(p)) if (typeof v !== 'object') o[k.toUpperCase()] = String(v ?? '');
  const html = String(p.Description || p.description || '');
  for (const m of html.matchAll(/<th>\s*([^<]+?)\s*<\/th>\s*<td>([^<]*)<\/td>/g)) o[m[1].trim().toUpperCase()] = m[2].trim();
  return o;
}
// "BURGER KING SINGAPORE PTE. LTD." → "Burger King"
function shopName(n) {
  let s = String(n || '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  s = s.replace(/\b(PTE\.?|PRIVATE)\s*(LTD\.?|LIMITED)\b\.?|\bLTD\.?$|\bLIMITED$|\bL\.?L\.?P\.?$|\bLLC$|\bINC\.?$/gi, '')
       .replace(/\(\s*(S|SINGAPORE|SG)\s*\)|\bSINGAPORE\b/gi, '').replace(/[\s,.\-&]+$/, '').replace(/\s+/g, ' ').trim();
  return s.toLowerCase().replace(/(^|[\s(\-/&'])([a-z])/g, (m, a, b) => a + b.toUpperCase()).slice(0, 40);
}
async function buildEats() {
  const per = new Map(), seen = new Set();                 // postal → Set of names
  let n = 0, keysShown = false, newest = '';
  for (const id of SFA_IDS) {
    let geo;
    try { geo = JSON.parse(await download(id)); } catch (e) { console.log('  SFA list', id, 'skipped:', e.message); continue; }
    for (const f of geo.features || []) {
      const o = sfaFields(f);
      if (!keysShown) { console.log('  SFA fields:', Object.keys(o).filter(k => k !== 'DESCRIPTION').join(', ')); keysShown = true; }
      const p = pc6(o.POSTAL_CODE || o.POSTALCODE || o.POSTCODE || o.PREMISES_POSTAL_CODE);
      const name = shopName(o.BUSINESS_NAME || o.TRADE_NAME || o.SHOP_NAME || o.LICENSEE_NAME || o.NAME_OF_ESTABLISHMENT || '');
      if (!p || p === '000000' || !name || /^kml_\d+$/i.test(name)) continue;
      const key = (o.LICENCE_NUMBER || o.LICENCE_NO || o.LIC_NO || name) + '|' + p;
      if (seen.has(key)) continue; seen.add(key); n++;
      (per.get(p) || per.set(p, new Map()).get(p)).set(name, ((per.get(p).get(name)) || 0) + 1);
      for (const [k, v] of Object.entries(o)) if (/DATE|UPD|INC_CRC/.test(k) && /^\d{4}|\d{8}/.test(v) && v > newest) newest = v;
    }
  }
  if (n < 5000) throw new Error('SFA list looks too small (' + n + ' licences)');
  if (newest) console.log('  SFA newest date field:', newest);
  // places.json: postal codes with 3+ licences (gap base 36 : count base 36); eats.json: names (max 40 per building)
  const keep = [...per.entries()].map(([p, m]) => [+p, [...m.values()].reduce((a, b) => a + b, 0)]).filter(x => x[1] >= 3).sort((a, b) => a[0] - b[0]);
  let prev = 0;
  const enc = keep.map(([p, c]) => { const g = (p - prev).toString(36); prev = p; return g + ':' + c.toString(36); }).join(',');
  const names = {};
  for (const [p, m] of [...per.entries()].sort()) names[p] = [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 40).map(([nm, c]) => c > 1 ? nm + ' ×' + c : nm);
  return { data: enc, count: keep.length, names, licences: n };
}

const old = await readFile(OUT, 'utf8').then(JSON.parse).catch(() => null);
const out = { v: new Date().toISOString().slice(0, 10), src: 'data.gov.sg: HDB Property Information (HDB), General information of schools (MOE), URA No of Dwelling Units (URA), ACRA Information on Corporate Entities (ACRA), SFA licensed eating establishments (SFA)', counts: {} };
let eatNames = null;
let failed = 0;
for (const [k, fn] of Object.entries({ hdb: buildHdb, schools: buildSchools, priv: buildPriv, acra: buildAcra, eat: buildEats })) {
  try { const r = await fn(); out[k] = r.data; out.counts[k] = r.count; if (r.names) eatNames = r.names; console.log('✓', k, r.count, r.licences ? '(' + r.licences + ' licences)' : ''); }
  catch (e) {
    failed++; console.log('✗', k, e.message);
    if (old && old[k]) { out[k] = old[k]; out.counts[k] = (old.counts || {})[k] || 0; console.log('  keeping last month\'s', k); }
  }
}
if (!out.hdb || !out.schools) { console.log('Not enough data to write places.json'); process.exit(1); }
await writeFile(OUT, JSON.stringify(out));
if (eatNames) await writeFile(EATS_OUT, JSON.stringify({ v: out.v, p: eatNames }));     // otherwise last month's eats.json stays
console.log('places.json written:', JSON.stringify(out.counts), failed ? '(' + failed + ' list(s) kept from last time)' : '');
