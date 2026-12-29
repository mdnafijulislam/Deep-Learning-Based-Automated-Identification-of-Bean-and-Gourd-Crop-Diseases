// Keeps the app's own files for use without internet. The model and the runtime are stored by js/worker.js.
// VERSION and FILES (path: SHA-256) are written by webapp_tools/stamp.py. Run it after every change in docs/.
const VERSION = "69a0d316110f", NAME = `agrovision-app-${VERSION}`;
const FILES = {
  "./": "66522c5368af069433a48e1928c375b37e332882ca0000e6459cb99928533098",
  "app.css?v=69a0d316110f": "da2e51f58c46674e96f0d65c5d994786c47a0f8e71520d2a712a76a6ff6413bb",
  "js/app.js?v=69a0d316110f": "b667d6cc82847b7e1c7531a95f62c1b92b3cc2a67d923f4b629478d83cfab04c",
  "js/classes.js?v=69a0d316110f": "e29a1279dba6c4b1c0fcbe668493ae6821109261c8fbeeda9d2d2f0435cc1d06",
  "js/text.js?v=69a0d316110f": "eee3b94c5d8eb55c3bc5f3223ce23ab449eb5d1c28c0dbf4031b12df2eb9b635",
  "js/image.js?v=69a0d316110f": "5cafa587e42184b3800bc45fc4b91c88c0273fb9dc4084e41fe3a9dc8c735dc8",
  "js/decide.js?v=69a0d316110f": "490f6d8df3f5f7655e36c7c18508a7bf40b60458ab22f57d94fdf378ca53f280",
  "js/leaf.js?v=69a0d316110f": "b5f6c5041b878a966a44c0c0efbb7bdf4b94bc60a0e0120b1ad03f300826a457",
  "js/report.js?v=69a0d316110f": "e7e721daaa7638be8038e059439f0c5412875e037a14118c1e54164324adc13b",
  "js/worker.js?v=69a0d316110f": "06aee6948f57a48d592f71780ecec03d5e61833f4410188565ecda5e3d56b4f1",
  "model/model.json?v=69a0d316110f": "50a23378f0bee9f66bb99485f507ba36b91d6b1f632813816998b77821945d3a",
  "vendor/ort.wasm.min.mjs?v=69a0d316110f": "c21d9c326d453a4a61398270c804d5979e118540597cb0c07f7b3d64e6098234",
  "manifest.webmanifest": "23fdadeb8fd6bc41f5784db7ed128199587848635d7c5b680fd65875fa34612c",
  "vendor/ort-wasm-simd-threaded.mjs": "30ed0b5cd1182ede931fea448afb567d4dc705ec957af09f108a2be5f770dac3",
  "icons/icon-192.png": "5641b77e619d09faabbc03d50e5e6b4625b36536d97540995411a677911e2f4f",
  "fonts/anek-bangla-bengali-wght-normal.woff2": "6465834af8fbe4d4e1df3103d2a23a47b31e24c91106e6ca542bae568008be1e",
  "fonts/anek-bangla-latin-wght-normal.woff2": "1f5db8457ff5835285ac51f1e95dc3a7a11e94e511d2b10e2d44db0a41b673fa",
  "samples/Bacterial_Pathogen.jpg": "4dc235191faa2daae0ed528141ed0c86bfaf071818be01367e0078a44fafb83e",
  "samples/Bean_Halo_Blight.jpg": "d8dc8ab6ad6597e731e956ede9b718882c83c295af5ada32215a6516e1aad1ca",
  "samples/Bean_Healthy.jpg": "dd1b4eec43cee74dd8b150f06a279437b2ab8cd1c8d4d9d2ead15f9e500fd38c",
  "samples/Bean_No_Disease.jpg": "dbeb96a7342e43f0888800bcefa34cb56912bd252e1264908c64503d6d6f9dd1",
  "samples/Bean_Yellow_Mosaic.jpg": "b01cb1b73e503b9177fa6ff8e561b4761b0ac351bcea53566872e78522068d95",
  "samples/Gourd_Blossom_Rot.jpg": "b5eaddd0f5841ef0e76f75ab387d305afc6ebb7ab4299640cc602403010fb00b",
  "samples/Gourd_Downy_Mildew.jpg": "e78a6f67bb99e8f8a550b68ac05619b648e5e2322c4ec4c4140511183745c36e",
  "samples/Gourd_Gray_Mold.jpg": "3234fbb1b89bb1733f96509bc36e5a4757f078d8234adccd5404357015d1eb4e",
  "samples/Gourd_Healthy.jpg": "95ba7e99b381f5bbe13f45ecba64d587e6937e875f0f3a80cd1c0efbaf4fa727",
  "samples/Gourd_Healthy_Leaf.jpg": "8d84f250af4bad45e53e5f08a656b9057c3ccda705103ab686ccf85b844e51d0",
};
const OLD = /^agrovision-app-2026-12-2/;      // versions whose pages do not load themselves again after an update

/** Store a file only if it is exactly the file of this version. A server or browser that still hands out an old one stops the
    installation: the version in use stays complete, and the browser tries again later. */
async function keep(cache, path) {
  const res = await fetch(path, { cache: "reload" });
  const sum = new Uint8Array(await crypto.subtle.digest("SHA-256", await res.clone().arrayBuffer()));
  if (!res.ok || Array.from(sum, (b) => b.toString(16).padStart(2, "0")).join("") !== FILES[path]) throw new Error(`${path} is not the file of version ${VERSION}`);
  await cache.put(path, res);
}
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(NAME).then((c) => Promise.all(Object.keys(FILES).map((f) => keep(c, f)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const past = (await caches.keys()).filter((k) => k.startsWith("agrovision-app-") && k !== NAME);
    for (const k of past) await caches.delete(k);
    await self.clients.claim();
    if (past.some((k) => OLD.test(k))) for (const c of await self.clients.matchAll({ type: "window" })) c.navigate(c.url).catch(() => {});
  })());
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then((c) => c.match(e.request, { ignoreSearch: e.request.mode === "navigate" })).then((hit) => hit || fetch(e.request)));
});
