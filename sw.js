// Offline support. Bump VERSION whenever you change any file so phones pick up the update.
const VERSION = "wwasd-v0.4.2";
const FILES = [
  "./", "index.html", "styles.css", "app.js", "data.js", "card-updates.js", "policytext.js", "death-data.js", "cfit-roster.js", "lib/qrcode.js", "lib/jsqr.js", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png",
  "icons/apple-touch-icon.png", "icons/favicon-64.png", "icons/sgt.jpg", "icons/handcuffs.svg"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  // Policy status: always try the network first so revision banners show up quickly.
  if (/(policy-status|policy-live)\.json$|card-updates\.js$/.test(url.pathname)) {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
    return;
  }
  // Everything else: cache first, then refresh the cache in the background.
  e.respondWith(
    caches.match(e.request).then((hit) => {
      const net = fetch(e.request).then((res) => {
        if (res.ok) caches.open(VERSION).then((c) => c.put(e.request, res.clone()));
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
