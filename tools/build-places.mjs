// Builds places.json for SG Bus Map: official building information from data.gov.sg (Singapore Open Data Licence)
//   - HDB Property Information (HDB): what each HDB block is (homes, shops, hawker, car park, pavilion, other)
//   - General information of schools (MOE): school postal codes
//   - URA No of Dwelling Units (URA): postal codes of private homes (condos, landed)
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

const old = await readFile(OUT, 'utf8').then(JSON.parse).catch(() => null);
const out = { v: new Date().toISOString().slice(0, 10), src: 'data.gov.sg: HDB Property Information (HDB), General information of schools (MOE), URA No of Dwelling Units (URA)', counts: {} };
let failed = 0;
for (const [k, fn] of Object.entries({ hdb: buildHdb, schools: buildSchools, priv: buildPriv })) {
  try { const r = await fn(); out[k] = r.data; out.counts[k] = r.count; console.log('✓', k, r.count); }
  catch (e) {
    failed++; console.log('✗', k, e.message);
    if (old && old[k]) { out[k] = old[k]; out.counts[k] = (old.counts || {})[k] || 0; console.log('  keeping last month\'s', k); }
  }
}
if (!out.hdb || !out.schools) { console.log('Not enough data to write places.json'); process.exit(1); }
await writeFile(OUT, JSON.stringify(out));
console.log('places.json written:', JSON.stringify(out.counts), failed ? '(' + failed + ' list(s) kept from last time)' : '');
