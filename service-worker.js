// Atomic Minds — service worker
// Deliberately conservative while this app is still under active
// development: the app shell itself (index.html / any navigation) is
// ALWAYS fetched fresh from the network when online — never served from
// cache — so a new deployment is visible on the very next reload, with
// zero stale-content risk. Only truly static assets that almost never
// change (the manifest and icons) are cached, purely for a bit of offline
// resilience. Firebase, Firestore's realtime channel, Google Drive,
// YouTube, and MathJax's CDN are never touched by this file at all.

const CACHE_NAME = 'atomic-minds-v14'; // v14: files reorganised into assets/{css,js,icons,img}/ (paths below changed; bump wipes caches holding the old paths). v13: styles.css / tms-player.js split out of index.html and always fetched fresh (see isAppCode below); bump wipes caches that older workers filled. v12: manifest background colour now matches the new icon
const STATIC_ASSETS = ['./manifest.json', './assets/icons/icon-192.png', './assets/icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        // PHASE H FIX: cache.addAll() is all-or-nothing — if even ONE of
        // these URLs 404s or fails to fetch, the whole install event
        // rejects, and a service worker that fails to install is
        // discarded entirely (never reaches "active"). That would make
        // navigator.serviceWorker.ready — which Phase H's notification
        // display now depends on — hang forever with no active worker to
        // resolve to. Caching each asset independently means one missing
        // icon can no longer block the whole worker from installing.
        STATIC_ASSETS.map((url) => cache.add(url).catch((err) => {
          console.warn('[SW] could not cache', url, err);
        }))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k)))) // wipe every old cache, no exceptions
      .then(() => caches.open(CACHE_NAME))
      .then((cache) => Promise.all( // same per-asset tolerance as install, see comment there
        STATIC_ASSETS.map((url) => cache.add(url).catch((err) => {
          console.warn('[SW] could not cache', url, err);
        }))
      ))
      .then(() => self.clients.claim())
  );
});

// Tapping a browser notification (shown by index.html while the app is open
// but not in the foreground — see showAnnouncementNotification) brings the
// app forward. If a window of this app already exists, focus it and tell it
// to show Announcements; otherwise open the app straight onto Announcements.
// This is NOT push: nothing here runs unless the student taps a notification
// that the page itself displayed. No data is fetched or written here.
// Real push from Firebase Cloud Messaging (data-only messages sent by Code.gs).
self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data.json().data || {}; } catch (err) { /* not ours */ }
  if (!d.title) return;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const seen = wins.filter((c) => c.url.startsWith(self.registration.scope) && c.visibilityState === 'visible');
    // App on screen: tell the page instead. iOS insists that every push shows a notification.
    if (seen.length && !/iPad|iPhone|iPod/.test(self.navigator.userAgent)) {
      seen.forEach((c) => c.postMessage({ type: 'tms-push', title: d.title, body: d.body || '' }));
      return;
    }
    const tag = d.tag || undefined;
    const old = tag ? await self.registration.getNotifications({ tag }) : [];
    await self.registration.showNotification(d.title, {
      body: d.body || '', icon: 'assets/icons/icon-192.png', data: { open: d.open || '' },
      tag, renotify: !!tag && !old.some((n) => n.data && n.data.fallback) // don't buzz twice if the page already showed it
    });
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const scopeUrl = self.registration.scope;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const ours = wins.filter((c) => c.url.startsWith(scopeUrl));
    const client = ours.find((c) => c.focused) || ours.find((c) => c.visibilityState === 'visible') || ours[0];
    if (client) {
      try { await client.focus(); } catch (err) { /* focus can be refused; still route the page */ }
      const d = event.notification.data;
      if (!d || d.open !== '') client.postMessage({ type: 'tms-open-announcements' });
      return;
    }
    if (self.clients.openWindow) {
      const d = event.notification.data;
      await self.clients.openWindow(new URL(d && d.open === '' ? './index.html' : './index.html?open=announcements', scopeUrl).href);
    }
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // never intercept Firebase/Drive/YouTube/MathJax

  const isAppShell = req.mode === 'navigate' || url.pathname.endsWith('index.html') || url.pathname.endsWith('/');

  if (isAppShell) {
    // Network-only for the app itself. No cache fallback except a plain
    // "you're offline" notice if there's truly no connection.
    event.respondWith(
      fetch(req).catch(() => new Response(
        '<!DOCTYPE html><meta charset="utf-8"><body style="font-family:sans-serif;background:#12081c;color:#f3f0fa;padding:40px;text-align:center">You\u2019re offline. Reconnect and reload.</body>',
        { headers: { 'Content-Type': 'text/html' } }
      ))
    );
    return;
  }

  // App code that index.html loads (assets/css/styles.css, assets/js/tms-player.js, assets/js/admin.js, any future .js/.css) must
  // behave like the app shell: ALWAYS revalidated with the network, never served from this worker's cache,
  // otherwise a deployment would show new HTML with stale CSS/JS. cache:'no-cache' also bypasses the
  // browser's own HTTP cache freshness window (a cheap 304 when nothing changed). The worker script
  // itself is excluded (the browser updates it on its own, outside this handler).
  const isAppCode = /\.(css|js)$/.test(url.pathname) && !url.pathname.endsWith('service-worker.js');
  if (isAppCode) {
    event.respondWith(fetch(req, { cache: 'no-cache' }));
    return;
  }

  // Everything else same-origin (icons, manifest): cache-first is fine.
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((res) => {
      if (res && res.status === 200) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
      }
      return res;
    }))
  );
});
