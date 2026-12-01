/*
 * Service worker for the Zone B Simulation PWA.
 *
 * Strategy: NETWORK FIRST, falling back to cache.
 *   - Online: you always get the latest page, so edits to config.py (which is
 *     rendered into the HTML) show up immediately.
 *   - Offline: the last copy of the page and its files is served from cache.
 *
 * Bump CACHE_VERSION if you ever want to force-clear old caches.
 */
const CACHE_VERSION = "zoneb-v1";
const PRECACHE = [
  "/",
  "/static/style_instructor_page_bffr.css",
  "/static/sim_instructor_page_bffr.js",
  "/static/manifest.webmanifest",
  "/static/icons/icon-192.png",
  "/static/icons/icon-512.png",
  "/static/icons/icon-maskable-512.png",
  "/static/icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === "navigate" ? caches.match("/") : undefined))
      )
  );
});
