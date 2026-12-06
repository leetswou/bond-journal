// Bond Journal service worker: makes the app load instantly and work offline.
// The page itself is fetched network-first, so new versions show up on the next visit.
// TMDB API calls are never touched or cached (they carry your key); poster images are cached.
const VERSION = "bj-v2.7.1";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("bj-") && k !== VERSION && k !== "bj-img").map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname === "api.themoviedb.org") return; // never cache API calls
  if (req.mode === "navigate" || (url.origin === location.origin)) {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match("./index.html"))));
    return;
  }
  if (url.hostname === "image.tmdb.org" || url.hostname === "fonts.gstatic.com" || url.hostname === "fonts.googleapis.com") {
    const bucket = url.hostname === "image.tmdb.org" ? "bj-img" : VERSION;
    e.respondWith(caches.open(bucket).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(res => { if (res.ok || res.type === "opaque") c.put(req, res.clone()); return res; });
      return hit || net;
    })));
  }
});
