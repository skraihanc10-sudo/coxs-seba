// HANDYO lightweight PWA Service Worker (Play Store TWA installability + clean offline screen + fast static asset caching)
const CACHE = "handyo-pwa-v5"
const PRECACHE = ["/offline", "/brand/icon-192.png", "/brand/icon-512.png", "/brand/icon-maskable-512.png", "/brand/logo-white.png"]
const STATIC_ASSET_RE = /\.(?:png|jpe?g|webp|svg|ico|avif|woff2?)$/i

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener("fetch", (event) => {
  const req = event.request
  if (req.method !== "GET") return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return

  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match("/offline")))
    return
  }

  // Only cache immutable static media files — NEVER Next.js HTML or ?_rsc= route payloads (such as /services/laundry).
  if (
    !url.search &&
    STATIC_ASSET_RE.test(url.pathname) &&
    (url.pathname.startsWith("/brand/") || url.pathname.startsWith("/services/") || url.pathname.startsWith("/demo/"))
  ) {
    event.respondWith(
      caches.match(req).then((hit) => {
        const net = fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              const copy = res.clone()
              caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {})
            }
            return res
          })
          .catch(() => hit)
        return hit || net
      }),
    )
  }
})
