/* AUTOVERSE service worker: makes the site installable and usable offline after the first visit.
   Bump VERSION whenever you change files so visitors get the update. */
const VERSION = "autoverse-v1";
const SHELL = ["./", "index.html", "css/style.css", "css/features.css", "js/data.js", "js/extras-data.js", "js/features.js", "js/app.js", "manifest.json", "icons/icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x != VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method != "GET" || r.headers.has("range")) return;
  const u = new URL(r.url); if (/openstreetmap\.org$/.test(u.hostname)) return;      // never cache map tiles
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(r);
    const net = fetch(r).then(res => { if (res && (res.ok || res.type == "opaque")) c.put(r, res.clone()); return res; }).catch(() => hit);
    return hit || net;                                                                  // cache first, refresh in background
  }));
});
