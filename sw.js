const CACHE_NAME = "smart-tap-static-v2";
const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/css/styles.css",
  "/css/themes.css",
  "/js/app.js",
  "/js/state.js",
  "/js/liveTracking.js",
  "/js/mockBusSocket.js",
  "/js/geoUtils.js",
  "/js/data/sampleRoute.json",
  "/js/data/sampleStops.json",
  "/pages/offline.html",
  "/pages/dashboard_home.html",
  "/pages/top_up_recharge.html",
  "/pages/trip_history.html",
  "/pages/login.html",
  "/pages/live_tracking.html",
  "/pages/route_overview.html"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => caches.match("/pages/offline.html"));
    })
  );
});
