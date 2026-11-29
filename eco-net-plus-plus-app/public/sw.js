const CACHE_NAME = "econet-plus-plus-static-v1";
const STATIC_PREFIXES = ["/_next/static/", "/icons/", "/brand/", "/apple-touch-icon.png", "/icon.png", "/econet-plus-plus.png", "/econet-plus-plus-logo.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("/shell", copy));
          }
          return response;
        })
        .catch(async () =>
          (await caches.match("/shell")) ??
          (await caches.match(event.request)) ??
          new Response("EcoNet++ is offline", {
            status: 503,
            headers: { "Content-Type": "text/plain" },
          }),
        ),
    );
    return;
  }

  if (
    STATIC_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))
  ) {
    event.respondWith(
      caches.match(event.request).then((cached) =>
        cached ??
        fetch(event.request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        }),
      ),
    );
  }
});
