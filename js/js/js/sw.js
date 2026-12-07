const CACHE_NAME = "mizan-nova-v1";

const APP_FILES = [
  "./",
  "./index.html",
  "./css/app.css",
  "./js/main.js",
  "./js/db.js",
  "./js/router.js",
  "./manifest.webmanifest"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request)
      .then(cachedResponse => {
        if (cachedResponse) return cachedResponse;

        return fetch(event.request)
          .then(networkResponse => {
            if (
              networkResponse &&
              networkResponse.status === 200 &&
              new URL(event.request.url).origin === self.location.origin
            ) {
              const responseCopy = networkResponse.clone();

              caches.open(CACHE_NAME)
                .then(cache => cache.put(event.request, responseCopy));
            }

            return networkResponse;
          });
      })
      .catch(() => {
        if (event.request.mode === "navigate") {
          return caches.match("./index.html");
        }
      })
  );
});
