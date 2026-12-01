// Network first, the cache only when offline: the game stays playable without a connection and never serves a stale build while online.
const CACHE = "v1"
addEventListener("install", () => skipWaiting())
addEventListener("activate", (e) => e.waitUntil(clients.claim()))
addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith("http")) return
  e.respondWith(
    fetch(e.request)
      .then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)) } return r })
      .catch(() => caches.match(e.request).then((r) => r ?? Promise.reject(new Error("offline")))),
  )
})
