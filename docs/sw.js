// Keeps the app's own files for use without internet. The model and the runtime are stored by js/worker.js.
// Raise VERSION whenever a file below changes.
const VERSION = "2026-12-28-2", NAME = `agrovision-app-${VERSION}`;
const IDS = ["Bacterial_Pathogen", "Bean_Halo_Blight", "Bean_Healthy", "Bean_No_Disease", "Bean_Yellow_Mosaic", "Gourd_Blossom_Rot", "Gourd_Downy_Mildew", "Gourd_Gray_Mold", "Gourd_Healthy", "Gourd_Healthy_Leaf"];
const FILES = ["./", "app.css", "js/app.js", "js/classes.js", "js/text.js", "js/image.js", "js/decide.js", "js/report.js", "js/worker.js", "model/model.json", "manifest.webmanifest",
  "vendor/ort.wasm.min.mjs", "vendor/ort-wasm-simd-threaded.mjs", "fonts/anek-bangla-bengali-wght-normal.woff2", "fonts/anek-bangla-latin-wght-normal.woff2",
  "icons/icon-192.png", ...IDS.map((i) => `samples/${i}.jpg`)];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("agrovision-app-") && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then((c) => c.match(e.request, { ignoreSearch: e.request.mode === "navigate" })).then((hit) => hit || fetch(e.request)));
});
