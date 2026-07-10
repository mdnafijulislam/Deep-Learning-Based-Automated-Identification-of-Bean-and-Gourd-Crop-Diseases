const CACHE_NAME = "agrovision-pwa-v1";

const APP_SHELL = [
    "/",
    "/manifest.json",
    "/static/offline.html",
    "/static/css/style.css",
    "/static/js/script.js",
    "/static/assets/icons/icon-192.png",
    "/static/assets/icons/icon-512.png"
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(APP_SHELL);
        })
    );

    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );

    self.clients.claim();
});

self.addEventListener("fetch", (event) => {
    const request = event.request;

    if (request.method !== "GET") {
        return;
    }

    const url = new URL(request.url);

    if (
        url.pathname.startsWith("/predict") ||
        url.pathname.startsWith("/static/uploads/") ||
        url.pathname.startsWith("/static/gradcam/")
    ) {
        event.respondWith(fetch(request));
        return;
    }

    if (request.mode === "navigate") {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    return response;
                })
                .catch(() => {
                    return caches.match("/static/offline.html");
                })
        );
        return;
    }

    event.respondWith(
        caches.match(request).then((cachedResponse) => {
            if (cachedResponse) {
                return cachedResponse;
            }

            return fetch(request).then((networkResponse) => {
                const responseClone = networkResponse.clone();

                if (
                    url.pathname.startsWith("/static/css/") ||
                    url.pathname.startsWith("/static/js/") ||
                    url.pathname.startsWith("/static/assets/") ||
                    url.pathname.startsWith("/static/samples/")
                ) {
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(request, responseClone);
                    });
                }

                return networkResponse;
            });
        })
    );
});