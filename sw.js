// SG Bus Map – service worker (makes the app installable and lets it open without signal)
// Change VERSION with every release so installed apps pick up the update.
//
// What is kept on the phone:
//   index.html      – internet first (always the newest), saved copy only when there's no signal
//   sounds, icons   – saved copy first for a quick start, refreshed in the background
//   map library (unpkg), bus route data (sgbusdata) and the map's style, fonts and icons (OpenFreeMap) –
//                     same: saved copy first, refreshed in the background, so the app can open without signal
// Never kept: live bus times, weather, OneMap, map tiles and anything else from other websites.

const VERSION = '5.15';
const CACHE = 'sgbus3d-' + VERSION;
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}));
  // the new version waits until the app says "update now" (the "New version ready" notice)
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('sgbus3d-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

// tapping a stop alert brings SGBus3D back to the front
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) if (c.url.startsWith(self.registration.scope)) return c.focus();
    return self.clients.openWindow((e.notification.data && e.notification.data.url) || './');
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  const lib = (url.host === 'unpkg.com' && url.pathname.startsWith('/maplibre-gl')) ||
              (url.host === 'cdn.jsdelivr.net' && url.pathname.includes('/sgbusdata')) ||
              (url.host === 'raw.githubusercontent.com' && url.pathname.includes('/sgbusdata/')) ||
              (url.host === 'tiles.openfreemap.org' && !/\/\d+\/\d+\/\d+\.pbf$/.test(url.pathname));   // style/fonts/icons, not map tiles
  if (url.origin !== self.location.origin && !lib) return;     // everything else from other websites: straight to the internet

  // the page itself: internet first, saved copy when offline
  if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html')) {
    e.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (res.ok) { const c = await caches.open(CACHE); c.put('index.html', res.clone()); }
        return res;
      } catch {
        return (await caches.match('index.html')) || (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }

  // sounds, icons, manifest: saved copy first, refresh in the background
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(req);
    const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => null);
    return hit || (await net) || Response.error();
  })());
});
