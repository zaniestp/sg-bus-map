// SG Bus Map – Cloudflare Worker proxy for LTA DataMall (v2.12.2 – access codes + NEA weather & lightning + OneMap block numbers + address search + MRT/LRT alerts & platform crowds + ACRA business search + feedback)
// Keeps your LTA AccountKey secret and adds CORS so the web page can call it.
//
// Setup (Cloudflare dashboard):
//   1. Workers & Pages → sg-bus-proxy → Edit code → replace everything with this file → Deploy
//   2. Settings → Variables and Secrets → LTA_KEY (Secret) must already be set
//   3. (Optional) Text variable ALLOWED_ORIGINS – which websites may call this Worker from a browser.
//      Default (not set): only https://zaniestp.github.io. Comma-separated list, or * for any website.
//   4. (Optional) Access codes – add Secrets APP_PASSWORD_1, APP_PASSWORD_2 and/or APP_PASSWORD_3.
//      Any one unlocks live data. With none set, the Worker stays open.
//      APP_PASSWORD_1 (yours) is never locked out and clears a lockout – make it long (16+ random characters).
//      The app sends the code in the X-App-Key header (entered in the app's ⚙ settings).
//   5. (For 💬 feedback) Storage & Databases → Workers KV → Create a namespace called FEEDBACK, then
//      sg-bus-proxy → Settings → Bindings → Add → KV namespace: Variable name FEEDBACK, namespace FEEDBACK → Deploy.
//      Read the feedback in Workers KV → FEEDBACK → KV Pairs (keys starting "fb:"; "rl:" keys are the daily limit and expire by themselves).
//   6. (For the feedback download) Settings → Variables and Secrets → Add → Secret FEEDBACK_KEY = a password you make up.
//      Then open /feedback.csv?key=YOURPASSWORD to download every rating as a spreadsheet.
//
// Endpoints:
//   GET /health                                   → {"ok":true}
//   GET /arrival?stop=83139[&service=15]          → LTA Bus Arrival JSON for one stop
//   GET /service-arrivals?service=105&stops=a,b,c → every bus of one service, per stop (for 3D animation)
//   GET /multi-arrival?stops=a,b,c                → all services at several stops (connecting buses)
//   GET /buses?service=105&stops=a,b,c            → de-duplicated live bus positions (v1, kept for compatibility)
//   GET /weather                                  → NEA 2-hour forecast per area (cached 10 min)
//      (optional Secret DATAGOV_KEY = your data.gov.sg API key, for higher rate limits)
//   GET /blocks?cell=12,-30                       → OneMap block numbers + postal codes in one 200 m map square (h:1 = HDB block)
//      (needs Secrets ONEMAP_EMAIL and ONEMAP_PASSWORD = your OneMap API account login;
//       the Worker gets OneMap's 3-day token itself and renews it automatically)
//   GET /search?q=520844                          → OneMap address search (postal code, block + street, building name)
//   GET /lightning                                → NEA lightning strikes in the last 30 min (cached 2 min; uses DATAGOV_KEY if set)
//   GET /train-alerts                             → LTA MRT/LRT service alerts: disrupted lines + stations (cached 60 s)
//   GET /train-crowd                              → LTA live platform crowd level for every MRT/LRT station, all lines in one go:
//      {"asOf":"…","levels":{"NS24":"l","NE6":"m",…}}  l = not crowded, m = busy, h = crowded (LTA updates every 10 min; cached 5 min)
//   GET /biz?q=goodwill bird 154                  → businesses registered with ACRA (data.gov.sg open data): name, type,
//      registered street + postal code; live ones only; a block number in the words is matched against the postal code
//      (cached 1 day; uses Secret DATAGOV_KEY = your data.gov.sg API key for the higher rate limits)
//   POST /feedback  {"r":1-5,"t":"up to 50 words","v":"5.17","how":"apk|app|ios-app|web"}
//      → saves one "How am I doing?" rating in the KV namespace FEEDBACK (no access code needed;
//        5 per day per connection; the IP address is only used, hashed, for that limit and is never stored)
//   GET /feedback.csv?key=YOURPASSWORD            → downloads all feedback (newest first) as a CSV file for Excel / Google Sheets
//      (needs Secret FEEDBACK_KEY; a wrong or missing password just gets "Not found")

// Abuse guards (v2.12):
//   • more than 300 requests a minute from one connection → 429 "Too many requests" for the rest of that minute
//   • 10 *different* wrong access codes (or feedback-download passwords) from one connection → locked out for 1 hour,
//     even with the right code. The same wrong code sent again and again (a phone still holding an old code after
//     you changed it) counts once. The reply stays "Live times not available" / "Not found", so it gives nothing away.
//   • APP_PASSWORD_1 is the owner's code: it always works, even on a locked connection, and clears that lockout.
//   Counts are kept per Cloudflare data centre (in memory + Cloudflare's cache); connections are only stored hashed.
const DEFAULT_ORIGINS = 'https://zaniestp.github.io';
const SPEED_LIMIT = 300, WRONG_LIMIT = 10, LOCK_SECONDS = 3600;

const LTA_URL = 'https://datamall2.mytransport.sg/ltaodataservice/v3/BusArrival';
const MAX_STOPS = 25;     // Cloudflare free plan allows 50 sub-requests per call
const MAX_MULTI = 12;
const CACHE_SECONDS = 15; // LTA updates arrivals roughly every 20 s

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || DEFAULT_ORIGINS).split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean);
    const allowOrigin = allowed.includes('*') ? '*' : (allowed.includes(origin) ? origin : '');

    const cors = {
      'Access-Control-Allow-Origin': allowOrigin || 'null',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-App-Key',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin'
    };

    const json = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
      });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (tooFast(ip)) return new Response(JSON.stringify({ error: 'Too many requests – try again in a minute' }), { status: 429, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Retry-After': '60', 'Cache-Control': 'no-store' } });
    const isFeedback = url.pathname === '/feedback';
    if (request.method !== 'GET' && !(request.method === 'POST' && isFeedback)) return json({ error: 'Method not allowed' }, 405);
    if (!allowOrigin && origin) return json({ error: 'Origin not allowed' }, 403);
    // 📥 Feedback download – protected by its own password (Secret FEEDBACK_KEY), not the access codes
    if (url.pathname === '/feedback.csv') {
      try { return await exportFeedback(url, env, ip, ctx); }
      catch (err) { return json({ error: String(err && err.message || err) }, 502); }
    }
    // 💬 Feedback needs no access code and no LTA key
    if (isFeedback) {
      if (request.method !== 'POST') return json({ error: 'Use POST' }, 405);
      try { const [body, status] = await saveFeedback(request, env); return json(body, status); }
      catch (err) { return json({ error: String(err && err.message || err) }, 502); }
    }
    // Access codes: APP_PASSWORD_1, _2 or _3 unlocks live data (health check stays open).
    // The reply never mentions passwords – the app just shows "Live times not available".
    const codes = [env.APP_PASSWORD_1, env.APP_PASSWORD_2, env.APP_PASSWORD_3].filter(Boolean);
    if (codes.length && url.pathname !== '/health') {
      const given = request.headers.get('X-App-Key') || '';
      // the owner's code (APP_PASSWORD_1) always gets in, and clears this connection's lockout
      if (env.APP_PASSWORD_1 && await matchesAny(given, [env.APP_PASSWORD_1])) { await clearWrong(ip, 'code'); }
      else {
        if (await isLocked(ip, 'code')) return json({ error: 'Live times not available' }, 401);
        if (!(await matchesAny(given, codes))) { if (given) await addWrong(ip, 'code', given); return json({ error: 'Live times not available' }, 401); }
      }
    }
    if (!env.LTA_KEY && url.pathname !== '/weather' && url.pathname !== '/blocks' && url.pathname !== '/search' && url.pathname !== '/lightning' && url.pathname !== '/biz') return json({ error: 'LTA_KEY secret is not set on this Worker' }, 500);

    const isStop = s => /^\d{5}$/.test(s);
    const isService = s => /^[0-9A-Za-z]{1,6}$/.test(s);
    const stopList = (max) => [...new Set((url.searchParams.get('stops') || '').split(','))]
      .filter(isStop)
      .slice(0, max);

    try {
      if (url.pathname === '/health') {
        return json({ ok: true, version: '2.12.2', feedback: !!env.FEEDBACK });
      }

      if (url.pathname === '/arrival') {
        const stop = url.searchParams.get('stop') || '';
        const service = url.searchParams.get('service') || '';
        if (!isStop(stop)) return json({ error: 'stop must be a 5-digit bus stop code' }, 400);
        if (service && !isService(service)) return json({ error: 'invalid service' }, 400);
        return json(await ltaArrival(stop, service, env, ctx));
      }

      if (url.pathname === '/service-arrivals') {
        const service = url.searchParams.get('service') || '';
        if (!isService(service)) return json({ error: 'invalid service' }, 400);
        const stops = stopList(MAX_STOPS);
        if (!stops.length) return json({ error: 'stops is required' }, 400);

        const results = allOrError(await Promise.allSettled(stops.map(s => ltaArrival(s, service, env, ctx))));
        const out = {};
        results.forEach((r, i) => {
          if (r.status !== 'fulfilled') return;
          const svc = (r.value.Services || []).find(x => x.ServiceNo === service);
          if (!svc) { out[stops[i]] = []; return; }
          out[stops[i]] = ['NextBus', 'NextBus2', 'NextBus3']
            .map(k => svc[k])
            .filter(b => b && b.EstimatedArrival)
            .map(slimBus);
        });
        return json({ service, updated: new Date().toISOString(), stops: out });
      }

      if (url.pathname === '/multi-arrival') {
        const stops = stopList(MAX_MULTI);
        if (!stops.length) return json({ error: 'stops is required' }, 400);
        const results = allOrError(await Promise.allSettled(stops.map(s => ltaArrival(s, '', env, ctx))));
        const out = {};
        results.forEach((r, i) => {
          if (r.status !== 'fulfilled') return;
          out[stops[i]] = (r.value.Services || []).map(svc => ({
            ServiceNo: svc.ServiceNo,
            Operator: svc.Operator,
            buses: ['NextBus', 'NextBus2', 'NextBus3']
              .map(k => svc[k])
              .filter(b => b && b.EstimatedArrival)
              .map(slimBus)
          }));
        });
        return json({ updated: new Date().toISOString(), stops: out });
      }

      if (url.pathname === '/buses') {
        const service = url.searchParams.get('service') || '';
        if (!isService(service)) return json({ error: 'invalid service' }, 400);
        const stops = stopList(MAX_STOPS);
        if (!stops.length) return json({ error: 'stops is required' }, 400);

        const results = allOrError(await Promise.allSettled(stops.map(s => ltaArrival(s, service, env, ctx))));
        const seen = new Map();
        results.forEach((r, i) => {
          if (r.status !== 'fulfilled') return;
          const svc = (r.value.Services || []).find(x => x.ServiceNo === service);
          if (!svc) return;
          for (const key of ['NextBus', 'NextBus2', 'NextBus3']) {
            const b = svc[key];
            if (!b || !b.EstimatedArrival) continue;
            const s = slimBus(b);
            if (!s.lat || !s.lng) continue;
            const id = s.lat.toFixed(5) + ',' + s.lng.toFixed(5);
            const prev = seen.get(id);
            if (!prev || new Date(s.eta) < new Date(prev.eta)) seen.set(id, { ...s, stop: stops[i] });
          }
        });
        return json({ service, updated: new Date().toISOString(), buses: [...seen.values()] });
      }

      if (url.pathname === '/weather') return json(await neaForecast(env, ctx));

      if (url.pathname === '/lightning') return json(await neaLightning(env, ctx));

      if (url.pathname === '/train-alerts') return json(await ltaTrainAlerts(env, ctx));

      if (url.pathname === '/train-crowd') return json(await ltaTrainCrowd(env, ctx));

      if (url.pathname === '/blocks') {
        if (!env.ONEMAP_EMAIL || !env.ONEMAP_PASSWORD) return json({ error: 'OneMap is not set up on this Worker' }, 501);
        const m = /^(-?\d{1,3}),(-?\d{1,3})$/.exec(url.searchParams.get('cell') || '');
        if (!m) return json({ error: 'cell must look like 12,-30' }, 400);
        const gx = +m[1], gy = +m[2];
        if (gx < -160 || gx > 160 || gy < -110 || gy > 110) return json({ error: 'cell is outside Singapore' }, 400);
        const data = await oneMapCell(gx, gy, env, ctx);
        return new Response(JSON.stringify(data), { headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, max-age=86400' } });
      }

      if (url.pathname === '/search') {
        const q = (url.searchParams.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 60);
        if (q.length < 3) return json({ error: 'q must be at least 3 characters' }, 400);
        return json(await oneMapSearch(q, env, ctx));
      }

      if (url.pathname === '/biz') {
        const q = (url.searchParams.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 60);
        if (!/[a-z]{3}/i.test(q)) return json({ error: 'q needs at least 3 letters' }, 400);
        return json(await acraSearch(q, env, ctx));
      }

      return json({ error: 'Not found. Use /arrival, /service-arrivals, /multi-arrival, /buses, /weather, /lightning, /train-alerts, /train-crowd, /blocks, /search, /biz, /feedback (POST) or /health' }, 404);
    } catch (err) {
      return json({ error: String(err && err.message || err) }, 502);
    }
  }
};

// ---------- 🛡 abuse guards ----------
const SPEED = new Map();          // hashed connection → { t: minute start, n }  (this Worker instance)
function tooFast(ip) {
  const now = Date.now();
  let e = SPEED.get(ip);
  if (!e || now - e.t >= 60000) { e = { t: now, n: 0 }; SPEED.set(ip, e); }
  if (SPEED.size > 20000) SPEED.clear();
  return ++e.n > SPEED_LIMIT;
}
// wrong codes: the *different* wrong codes from a connection (stored as short hashes), in memory and in Cloudflare's
// cache (shared by every instance in the same data centre). Entries from v2.12 (a plain count) are ignored.
const WRONG = new Map();
const hex = (b, n) => [...b].slice(0, n).map(x => x.toString(16).padStart(2, '0')).join('');
const wrongKey = async (ip, kind) => new Request('https://guard.internal/v2/' + kind + '/' + hex(await sha256('guard|' + ip), 12));
async function wrongList(ip, kind) {
  const mem = WRONG.get(kind + ip);
  if (mem && Date.now() < mem.until) return mem;
  try {
    const hit = await caches.default.match(await wrongKey(ip, kind));
    if (hit) { const d = await hit.json(); if (Array.isArray(d.codes) && Date.now() < d.until) return d; }
  } catch {}
  return { codes: [], until: 0 };
}
async function isLocked(ip, kind) { return (await wrongList(ip, kind)).codes.length >= WRONG_LIMIT; }
async function addWrong(ip, kind, given) {
  const cur = await wrongList(ip, kind), h = hex(await sha256('wrong|' + given), 6);
  if (cur.codes.includes(h)) return;                         // the same wrong code again – already counted
  const d = { codes: [...cur.codes, h].slice(-WRONG_LIMIT), until: Date.now() + LOCK_SECONDS * 1000 };
  WRONG.set(kind + ip, d);
  if (WRONG.size > 20000) WRONG.clear();
  try { await caches.default.put(await wrongKey(ip, kind), new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=' + LOCK_SECONDS } })); } catch {}
}

async function clearWrong(ip, kind) {
  WRONG.delete(kind + ip);
  try { await caches.default.delete(await wrongKey(ip, kind)); } catch {}
}

// Compare codes via SHA-256 digests in constant time, so timing can't reveal a code
async function sha256(text) { return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))); }
async function matchesAny(given, codes) {
  const g = await sha256(given);
  let ok = false;
  for (const c of codes) {
    const h = await sha256(c);
    let diff = 0;
    for (let i = 0; i < h.length; i++) diff |= h[i] ^ g[i];
    ok = ok || (diff === 0 && given.length > 0);
  }
  return ok;
}

// ---------- 💬 Feedback: one rating (1–5) + up to 50 words, saved in KV namespace FEEDBACK ----------
const FB_FACES = ['', '😞 Bad', '🙁 Not good', '😐 OK', '🙂 Good', '😍 Love it'];
const FB_PER_DAY = 5;
async function saveFeedback(request, env) {
  if (!env.FEEDBACK) return [{ error: 'Feedback is not set up on this Worker' }, 503];
  const raw = await request.text();
  if (raw.length > 4000) return [{ error: 'Too long' }, 413];
  let b; try { b = JSON.parse(raw); } catch { return [{ error: 'Bad JSON' }, 400]; }
  const r = Math.round(Number(b && b.r));
  if (!(r >= 1 && r <= 5)) return [{ error: 'r must be 1 to 5' }, 400];
  const t = String(b.t || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim()
    .split(' ').slice(0, 50).join(' ').slice(0, 400);
  const v = String(b.v || '').replace(/[^0-9A-Za-z.\-]/g, '').slice(0, 12);
  const how = ['apk', 'app', 'ios-app', 'web'].includes(b.how) ? b.how : 'web';
  // Singapore time, e.g. "2026-12-10 07:45:12"
  const sg = new Date(Date.now() + 8 * 3600000).toISOString(), day = sg.slice(0, 10), at = day + ' ' + sg.slice(11, 19);
  // daily limit per connection: the IP is hashed with the date and never stored as-is
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const hex = [...await sha256(ip + '|' + day)].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
  const rlKey = 'rl:' + day + ':' + hex;
  const n = parseInt(await env.FEEDBACK.get(rlKey) || '0', 10) || 0;
  if (n >= FB_PER_DAY) return [{ error: 'Thanks – that\'s enough feedback for today' }, 429];
  await env.FEEDBACK.put(rlKey, String(n + 1), { expirationTtl: 2 * 86400 });
  const id = crypto.getRandomValues(new Uint8Array(3)).reduce((s, x) => s + x.toString(16).padStart(2, '0'), '');
  const entry = { at, r, face: FB_FACES[r], t, v, how };
  await env.FEEDBACK.put('fb:' + at + ' r' + r + ' ' + id, JSON.stringify(entry), { metadata: { r, t: t.slice(0, 80) } });
  return [{ ok: true }, 200];
}

// ---------- 📥 Feedback download: every "fb:" entry as one CSV file, newest first ----------
// Free plan: up to 1000 KV operations per request, so the newest 900 ratings are included.
const FB_EXPORT_MAX = 900;
async function exportFeedback(url, env, ip, ctx) {
  const notFound = () => new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  if (!env.FEEDBACK || !env.FEEDBACK_KEY) return notFound();
  if (await isLocked(ip, 'csv')) return notFound();
  const key = url.searchParams.get('key') || '';
  if (!(await matchesAny(key, [env.FEEDBACK_KEY]))) { if (key) await addWrong(ip, 'csv', key); return notFound(); }
  // list the keys (oldest first, by time in the name), then keep the newest
  let names = [], cursor;
  for (let page = 0; page < 20; page++) {
    const r = await env.FEEDBACK.list({ prefix: 'fb:', cursor });
    names.push(...r.keys.map(k => k.name));
    if (r.list_complete || !r.cursor) break;
    cursor = r.cursor;
  }
  names = names.sort().reverse().slice(0, FB_EXPORT_MAX);
  const rows = [];
  for (let i = 0; i < names.length; i += 50) {
    const vals = await Promise.all(names.slice(i, i + 50).map(n => env.FEEDBACK.get(n, 'json').catch(() => null)));
    vals.forEach(v => { if (v) rows.push(v); });
  }
  const HOW = { apk: 'Android app (APK)', app: 'Installed app', 'ios-app': 'iPhone home screen', web: 'Browser' };
  // quote every cell; a cell starting with = + - @ gets a ' in front so Excel never runs it as a formula
  const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const lines = [['Time (SGT)', 'Face', 'Rating (1-5)', 'Comment', 'App version', 'How opened'].map(cell).join(',')];
  for (const e of rows) lines.push([e.at, e.face, e.r, e.t, e.v, HOW[e.how] || e.how].map(cell).join(','));
  const day = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  return new Response('\ufeff' + lines.join('\r\n') + '\r\n', {     // the BOM makes Excel show emoji and Chinese text properly
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="sgbus3d-feedback-' + day + '.csv"',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex'
    }
  });
}

// If every LTA call failed (e.g. wrong key → 401), report the error instead of an empty result
function allOrError(results) {
  if (results.length && results.every(r => r.status === 'rejected')) {
    const msg = String(results[0].reason && results[0].reason.message || results[0].reason);
    throw new Error(msg + (/40[13]/.test(msg) ? ' – check the LTA_KEY secret' : ''));
  }
  return results;
}

// ---------- NEA 2-hour weather forecast (data.gov.sg), cached 10 minutes ----------
const NEA_URL = 'https://api-open.data.gov.sg/v2/real-time/api/two-hr-forecast';
let WX_MEM = null;   // in-memory copy for this Worker instance
async function neaForecast(env, ctx) {
  const now = Date.now();
  if (WX_MEM && now - WX_MEM.t < 600000) return WX_MEM.data;
  const cache = caches.default, key = new Request(NEA_URL + '?slim=1');
  const hit = await cache.match(key);
  if (hit) { const data = await hit.json(); WX_MEM = { t: now, data }; return data; }
  const headers = { accept: 'application/json' };
  if (env.DATAGOV_KEY) headers['x-api-key'] = env.DATAGOV_KEY;
  const res = await fetch(NEA_URL, { headers });
  if (!res.ok) throw new Error('Weather service responded ' + res.status);
  const raw = await res.json();
  const d = raw.data || raw;                                    // v2 wraps everything in "data"
  const meta = d.area_metadata || [];
  const item = (d.items || [])[0] || {};
  const fc = {};
  for (const f of item.forecasts || []) fc[f.area] = typeof f.forecast === 'string' ? f.forecast : (f.forecast && (f.forecast.text || f.forecast.code)) || '';
  const data = {
    updated: item.update_timestamp || item.timestamp || null,
    valid: item.valid_period ? (item.valid_period.text || [item.valid_period.start, item.valid_period.end].join(' – ')) : null,
    areas: meta.map(m => ({ name: m.name, lat: m.label_location && m.label_location.latitude, lng: m.label_location && m.label_location.longitude, forecast: fc[m.name] || '' }))
               .filter(a => a.lat && a.lng && a.forecast)
  };
  WX_MEM = { t: now, data };
  ctx.waitUntil(cache.put(key, new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=600' } })));
  return data;
}

// ---------- NEA lightning strikes (Lightning Detection System), cached 2 minutes ----------
// NEA reply: data.records[].item.readings[] → { location: { latitude, longitude }, type: 'C' (cloud) / 'G' (ground), datetime }
const LT_URL = 'https://api-open.data.gov.sg/v2/real-time/api/weather?api=lightning';
let LT_MEM = null;
async function neaLightning(env, ctx) {
  const now = Date.now();
  if (LT_MEM && now - LT_MEM.t < 120000) return LT_MEM.data;
  const cache = caches.default, key = new Request(LT_URL + '&slim=1');
  const hit = await cache.match(key).catch(() => null);
  if (hit) { const data = await hit.json(); LT_MEM = { t: now, data }; return data; }
  const headers = { accept: 'application/json' };
  if (env.DATAGOV_KEY) headers['x-api-key'] = env.DATAGOV_KEY;
  const res = await fetch(LT_URL, { headers });
  if (!res.ok) throw new Error('Lightning service responded ' + res.status);
  const raw = await res.json();
  const d = raw.data || raw;
  const strikes = [], seen = new Set();
  for (const rec of d.records || []) {
    const item = rec.item || rec;
    for (const r of item.readings || []) {
      const loc = r.location || {};
      const lat = parseFloat(loc.latitude ?? loc.lat ?? r.latitude), lng = parseFloat(loc.longitude ?? loc.lng ?? loc.lon ?? r.longitude);
      const t = Date.parse(r.datetime || r.timestamp || rec.datetime || item.datetime || '');
      if (!isFinite(lat) || !isFinite(lng) || !isFinite(t) || now - t > 30 * 60000) continue;   // last 30 minutes only
      const id = t + '|' + lat.toFixed(4) + ',' + lng.toFixed(4);
      if (seen.has(id)) continue; seen.add(id);
      strikes.push({ lat: +lat.toFixed(5), lng: +lng.toFixed(5), t, type: r.type || '' });
    }
  }
  strikes.sort((a, b) => b.t - a.t);
  const data = { updated: new Date(now).toISOString(), strikes: strikes.slice(0, 300) };
  LT_MEM = { t: now, data };
  ctx.waitUntil(cache.put(key, new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=120' } })).catch(() => {}));
  return data;
}

function slimBus(b) {
  return {
    eta: b.EstimatedArrival,
    lat: parseFloat(b.Latitude) || 0,
    lng: parseFloat(b.Longitude) || 0,
    load: b.Load || '',
    type: b.Type || '',
    feature: b.Feature || '',
    origin: b.OriginCode || '',
    dest: b.DestinationCode || '',
    monitored: Number(b.Monitored) === 1
  };
}

async function ltaArrival(stop, service, env, ctx) {
  const u = new URL(LTA_URL);
  u.searchParams.set('BusStopCode', stop);
  if (service) u.searchParams.set('ServiceNo', service);

  const cache = caches.default;
  const cacheKey = new Request(u.toString());
  const hit = await cache.match(cacheKey);
  if (hit) return hit.json();

  const res = await fetch(u.toString(), {
    headers: { AccountKey: env.LTA_KEY, accept: 'application/json' }
  });
  if (!res.ok) throw new Error('LTA responded ' + res.status);
  const data = await res.json();

  ctx.waitUntil(cache.put(cacheKey, new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=' + CACHE_SECONDS }
  })));
  return data;
}

// ---------- MRT / LRT service alerts ----------
// LTA TrainServiceAlerts: Status 1 = normal service, 2 = disrupted. Slimmed to what the app needs.
const LTA_TRAIN_URL = 'https://datamall2.mytransport.sg/ltaodataservice/TrainServiceAlerts';
async function ltaTrainAlerts(env, ctx) {
  const cache = caches.default;
  const cacheKey = new Request(LTA_TRAIN_URL + '?slim=1');
  const hit = await cache.match(cacheKey);
  if (hit) return hit.json();
  const res = await fetch(LTA_TRAIN_URL, { headers: { AccountKey: env.LTA_KEY, accept: 'application/json' } });
  if (!res.ok) throw new Error('LTA responded ' + res.status);
  const d = await res.json();
  const v = d.value || d.Value || {};
  const segs = Array.isArray(v.AffectedSegments) ? v.AffectedSegments : [];
  const msgs = Array.isArray(v.Message) ? v.Message : [];
  const out = {
    updated: new Date().toISOString(),
    status: Number(v.Status) || 1,
    lines: segs.map(a => ({
      line: String(a.Line || ''),                                   // e.g. NSL, EWL, CCL, BPL
      direction: String(a.Direction || ''),
      stations: String(a.Stations || '').split(',').map(x => x.trim()).filter(Boolean),
      freeBus: String(a.FreePublicBus || '').split(',').map(x => x.trim()).filter(Boolean),
      shuttle: String(a.FreeMRTShuttle || '').split(',').map(x => x.trim()).filter(Boolean)
    })),
    messages: msgs.map(m => ({ text: String(m.Content || ''), at: String(m.CreatedDate || '') })).filter(m => m.text)
  };
  ctx.waitUntil(cache.put(cacheKey, new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=60' } })));
  return out;
}

// ---------- MRT / LRT platform crowd levels (LTA "Platform Crowd Density Real Time") ----------
// One LTA call per line (11 lines), merged into one small list and cached 5 minutes for everybody.
const LTA_CROWD_URL = 'https://datamall2.mytransport.sg/ltaodataservice/PCDRealTime';
const CROWD_LINES = ['NSL', 'EWL', 'CGL', 'NEL', 'CCL', 'CEL', 'DTL', 'TEL', 'BPL', 'SLRT', 'PLRT'];
let CROWD_MEM = null;
async function ltaTrainCrowd(env, ctx) {
  const now = Date.now();
  if (CROWD_MEM && now - CROWD_MEM.t < 300000) return CROWD_MEM.data;
  const cache = caches.default, key = new Request(LTA_CROWD_URL + '?all=1');
  const hit = await cache.match(key).catch(() => null);
  if (hit) { const data = await hit.json(); CROWD_MEM = { t: now, data }; return data; }
  const results = await Promise.allSettled(CROWD_LINES.map(async line => {
    const res = await fetch(LTA_CROWD_URL + '?TrainLine=' + line, { headers: { AccountKey: env.LTA_KEY, accept: 'application/json' } });
    if (!res.ok) throw new Error('LTA responded ' + res.status);
    const d = await res.json();
    return Array.isArray(d.value) ? d.value : [];
  }));
  allOrError(results);
  const levels = {}; let asOf = '';
  for (const r of results) {
    if (r.status !== 'fulfilled') continue;
    for (const x of r.value) {
      const code = String(x.Station || x.StationCode || '').trim().toUpperCase();
      const lv = String(x.CrowdLevel || '').trim().toLowerCase();
      if (!code || !['l', 'm', 'h'].includes(lv)) continue;              // "NA" = no reading
      levels[code] = lv;
      const t = String(x.StartTime || '');
      if (t > asOf) asOf = t;
    }
  }
  const data = { updated: new Date(now).toISOString(), asOf: asOf || null, levels };
  CROWD_MEM = { t: now, data };
  ctx.waitUntil(cache.put(key, new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=300' } })).catch(() => {}));
  return data;
}

// ---------- OneMap block numbers ----------
// The app splits the map into 200 m squares (same flat projection as the app: 0,0 = 103.8 E, 1.35 N).
// Each square is one reverse-geocode call (split into four smaller calls in very dense areas),
// kept in memory and in Cloudflare's cache for 30 days – addresses hardly ever change.
const OM_BASE = 'https://www.onemap.gov.sg';
const OM_CELL = 200, OM_KEEP = 30 * 86400;
const OM_LNG0 = 103.8, OM_LAT0 = 1.35, OM_KX = 111320 * Math.cos(OM_LAT0 * Math.PI / 180), OM_KY = 110574;
const omLL = (x, y) => [x / OM_KX + OM_LNG0, y / OM_KY + OM_LAT0];
let OM_TOKEN = null;            // { token, exp (ms) } for this Worker instance
const OM_MEM = new Map();       // cell → result, for this Worker instance

async function oneMapToken(env, ctx, force) {
  const now = Date.now();
  if (!force && OM_TOKEN && OM_TOKEN.exp - now > 3600000) return OM_TOKEN.token;   // renew an hour before expiry
  const cache = caches.default, key = new Request('https://onemap-token.internal/v1');
  if (!force) {
    const hit = await cache.match(key).catch(() => null);
    if (hit) { const t = await hit.json(); if (t.exp - now > 3600000) { OM_TOKEN = t; return t.token; } }
  }
  const res = await fetch(OM_BASE + '/api/auth/post/getToken', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ email: env.ONEMAP_EMAIL, password: env.ONEMAP_PASSWORD })
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok || !d.access_token) throw new Error('OneMap login failed (' + res.status + ') – check the ONEMAP_EMAIL / ONEMAP_PASSWORD secrets');
  let exp = Number(d.expiry_timestamp) || 0;
  if (exp && exp < 1e12) exp *= 1000;                      // seconds → ms
  if (!exp || exp < now) exp = now + 2 * 86400000;         // fallback: assume 2 days
  OM_TOKEN = { token: d.access_token, exp };
  ctx.waitUntil(cache.put(key, new Response(JSON.stringify(OM_TOKEN), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=' + Math.max(60, Math.floor((exp - now) / 1000) - 3600) }
  })).catch(() => {}));
  return OM_TOKEN.token;
}

async function oneMapRev(lat, lng, buffer, env, ctx, type = 'All') {
  const u = OM_BASE + '/api/public/revgeocode?location=' + lat.toFixed(6) + ',' + lng.toFixed(6) +
            '&buffer=' + buffer + '&addressType=' + type + '&otherFeatures=N';
  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await oneMapToken(env, ctx, attempt > 0);
    const res = await fetch(u, { headers: { Authorization: token, accept: 'application/json' } });
    if (res.status === 401 || res.status === 403) continue;      // token expired early → log in again once
    if (!res.ok) throw new Error('OneMap responded ' + res.status);
    const d = await res.json().catch(() => ({}));
    return Array.isArray(d.GeocodeInfo) ? d.GeocodeInfo : [];
  }
  throw new Error('OneMap refused the token – check the ONEMAP_EMAIL / ONEMAP_PASSWORD secrets');
}

async function oneMapCell(gx, gy, env, ctx) {
  const k = gx + ',' + gy;
  if (OM_MEM.has(k)) return OM_MEM.get(k);
  const cache = caches.default, key = new Request('https://onemap-cells.internal/v2/' + k);
  const hit = await cache.match(key).catch(() => null);
  if (hit) { const d = await hit.json(); OM_MEM.set(k, d); return d; }

  const x0 = gx * OM_CELL, y0 = gy * OM_CELL;
  const [w, s] = omLL(x0, y0), [e, n] = omLL(x0 + OM_CELL, y0 + OM_CELL);
  const ask = (cx, cy, size, type) => { const [lng, lat] = omLL(cx, cy); return oneMapRev(lat, lng, Math.ceil(size * 0.71) + 5, env, ctx, type); };
  const askAll = async type => {      // whole square; very dense squares are asked again in four quarters in case OneMap trimmed the list
    let r = await ask(x0 + OM_CELL / 2, y0 + OM_CELL / 2, OM_CELL, type);
    if (r.length >= 30) {
      const q = OM_CELL / 2;
      const more = await Promise.all([[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => ask(x0 + q * i + q / 2, y0 + q * j + q / 2, q, type)));
      r = r.concat(...more);
    }
    return r;
  };
  const [raw, hdbRaw] = await Promise.all([askAll('All'), askAll('HDB')]);   // second list tells which addresses are HDB blocks
  const addrKey = r => String(r.BLOCK || '').trim() + '|' + String(r.POSTALCODE || '').trim();
  const hdb = new Set(hdbRaw.map(addrKey));
  for (const r of hdbRaw) raw.push(r);                                      // in case "All" missed one
  const seen = new Set(), blocks = [];
  for (const r of raw) {
    const b = String(r.BLOCK || '').trim(), lat = parseFloat(r.LATITUDE), lng = parseFloat(r.LONGITUDE);
    if (!b || b === 'NIL' || !isFinite(lat) || !isFinite(lng)) continue;
    if (lng < w || lng >= e || lat < s || lat >= n) continue;     // keep only this square's own addresses
    const p = String(r.POSTALCODE || '').trim(), id = b + '|' + p + '|' + lat.toFixed(5) + ',' + lng.toFixed(5);
    if (seen.has(id)) continue; seen.add(id);
    const a = { b, p, r: String(r.ROAD || '').trim(), n: String(r.BUILDINGNAME || '').trim(), lat: +lat.toFixed(6), lng: +lng.toFixed(6) };
    if (hdb.has(addrKey(r))) a.h = 1;
    blocks.push(a);
  }
  const data = { cell: k, blocks };
  if (OM_MEM.size > 3000) OM_MEM.clear();
  OM_MEM.set(k, data);
  ctx.waitUntil(cache.put(key, new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=' + OM_KEEP }
  })).catch(() => {}));
  return data;
}

// ---------- OneMap address search (postal code, "844 tampines st 82", building names) ----------
const OM_SEARCH_MEM = new Map();
async function oneMapSearch(q, env, ctx) {
  const k = q.toLowerCase();
  if (OM_SEARCH_MEM.has(k)) return OM_SEARCH_MEM.get(k);
  const cache = caches.default, key = new Request('https://onemap-search.internal/v1/' + encodeURIComponent(k));
  const hit = await cache.match(key).catch(() => null);
  if (hit) { const d = await hit.json(); OM_SEARCH_MEM.set(k, d); return d; }
  const u = OM_BASE + '/api/common/elastic/search?searchVal=' + encodeURIComponent(q) + '&returnGeom=Y&getAddrDetails=Y&pageNum=1';
  const headers = { accept: 'application/json' };
  if (env.ONEMAP_EMAIL && env.ONEMAP_PASSWORD) { try { headers.Authorization = await oneMapToken(env, ctx); } catch {} }   // search also works without a login
  const res = await fetch(u, { headers });
  if (!res.ok) throw new Error('OneMap search responded ' + res.status);
  const d = await res.json().catch(() => ({}));
  const seen = new Set(), results = [];
  for (const r of d.results || []) {
    const lat = parseFloat(r.LATITUDE), lng = parseFloat(r.LONGITUDE);
    if (!isFinite(lat) || !isFinite(lng)) continue;
    const a = { b: String(r.BLK_NO || '').trim(), r: String(r.ROAD_NAME || '').trim(), n: String(r.BUILDING || '').trim(),
                p: String(r.POSTAL || '').trim(), lat: +lat.toFixed(6), lng: +lng.toFixed(6) };
    if (a.r === 'NIL') a.r = '';
    if (/^HDB/i.test(a.n)) a.h = 1;
    const id = a.b + '|' + a.r + '|' + a.p + '|' + a.n;
    if (seen.has(id)) continue; seen.add(id);
    results.push(a);
    if (results.length >= 10) break;
  }
  const data = { q, found: Number(d.found) || results.length, results };
  if (OM_SEARCH_MEM.size > 2000) OM_SEARCH_MEM.clear();
  OM_SEARCH_MEM.set(k, data);
  ctx.waitUntil(cache.put(key, new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=' + 7 * 86400 }
  })).catch(() => {}));
  return data;
}

// ---------- ACRA business search (data.gov.sg "Entities Registered with ACRA", open data, updated monthly) ----------
// Record fields: uen, uen_status_desc ("Registered" / "De-registered"), entity_name, entity_type_desc,
// uen_issue_date, reg_street_name, reg_postal_code. Field names are matched loosely in case data.gov.sg renames them.
const ACRA_DATASET = 'd_3f960c10fed6145404ca7b821f263b87';
const ACRA_URL = 'https://data.gov.sg/api/action/datastore_search';
async function acraSearch(q, env, ctx) {
  const words = q.toUpperCase().match(/[A-Z0-9&'@.-]+/g) || [];
  const blk = words.find(w => /^\d{1,4}[A-Z]?$/.test(w)) || '';               // "154" = a block number to look for
  const nameQ = words.filter(w => w !== blk).join(' ');
  if (nameQ.replace(/[^A-Z]/g, '').length < 3) return { results: [], total: 0 };
  const cache = caches.default, key = new Request('https://acra.cache/biz?q=' + encodeURIComponent((nameQ + '|' + blk).toLowerCase()));
  const hit = await cache.match(key).catch(() => null);
  if (hit) return await hit.json();
  const headers = { accept: 'application/json' };
  if (env.DATAGOV_KEY) headers['x-api-key'] = env.DATAGOV_KEY;
  const res = await fetch(ACRA_URL + '?resource_id=' + ACRA_DATASET + '&limit=60&q=' + encodeURIComponent(nameQ), { headers });
  if (res.status === 429) throw new Error('Business search is busy – try again in a few seconds');
  if (!res.ok) throw new Error('Business search responded ' + res.status);
  const raw = await res.json();
  const recs = (raw.result && raw.result.records) || [];
  const pick = (r, re) => { const k = Object.keys(r).find(k => re.test(k)); return k ? String(r[k] ?? '').trim() : ''; };
  const out = [];
  for (const r of recs) {
    const status = pick(r, /status/i);
    if (/de-?regist|struck|cancel|terminat|ceased|expired|dissolv|wound|gazett/i.test(status)) continue;   // live ones only
    const postal = pick(r, /postal/i).replace(/\D/g, '');
    const item = {
      name: pick(r, /^entity_name$|entity_name/i),
      uen: pick(r, /^uen$/i),
      type: pick(r, /entity_type|type_desc/i),
      since: pick(r, /issue_date|registration.*date|incorporation_date/i).slice(0, 10),
      street: pick(r, /street/i),
      block: pick(r, /^block$|reg_block/i),
      unit: [pick(r, /level/i), pick(r, /unit/i)].filter(Boolean).join('-'),
      building: pick(r, /building/i),
      postal: /^\d{6}$/.test(postal) ? postal : '',
      activity: pick(r, /ssic.*desc/i)
    };
    if (!item.name) continue;
    // HDB postal codes end in the block number (Blk 154 → 5x0154): use that when the record has no block
    item.blkMatch = blk ? (item.block ? item.block.toUpperCase() === blk : !!item.postal && item.postal.endsWith(blk.replace(/[A-Z]$/, '').padStart(3, '0').slice(-3))) : false;
    out.push(item);
  }
  // all the words of the name first, then the block you typed, then shorter names (closer matches)
  const all = nameQ.split(' ');
  out.sort((a, b) => (all.every(w => b.name.toUpperCase().includes(w)) - all.every(w => a.name.toUpperCase().includes(w)))
                  || (b.blkMatch - a.blkMatch) || (a.name.length - b.name.length));
  const data = { results: out.slice(0, 12), total: raw.result && raw.result.total || out.length, block: blk || null };
  ctx.waitUntil(cache.put(key, new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=86400' } })));
  return data;
}
