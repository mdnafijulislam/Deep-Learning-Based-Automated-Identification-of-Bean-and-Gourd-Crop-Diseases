// Keeps the app's own files for use without internet. The model and the runtime are stored by js/worker.js.
// VERSION and FILES (path: SHA-256) are written by webapp_tools/stamp.py. Run it after every change in docs/.
const VERSION = "5961d9b4887b", NAME = `agrovision-app-${VERSION}`;
const FILES = {
  "./": "88cdd8c2a1557195e4de64f032d1dfcee888b3531d0844021a6b1b022d64fcc1",
  "app.css?v=5961d9b4887b": "5a777a775e56ac5ea7f04e4d9c1d2db87dc2aa502d1a852c6419e3a7dd3491a9",
  "js/app.js?v=5961d9b4887b": "fae4659077fa9d58bde44946c21c10007d23a457d677b69533b71283d42a9fff",
  "js/classes.js?v=5961d9b4887b": "e29a1279dba6c4b1c0fcbe668493ae6821109261c8fbeeda9d2d2f0435cc1d06",
  "js/text.js?v=5961d9b4887b": "5c99f6de97a787ab8942af832052a7082720065c01df8345cdfefbad0690c1fb",
  "js/image.js?v=5961d9b4887b": "5cafa587e42184b3800bc45fc4b91c88c0273fb9dc4084e41fe3a9dc8c735dc8",
  "js/decide.js?v=5961d9b4887b": "720e6dbc6ee40d2b18329c7e28cbfd5ff949e6f4091036e65c489cca7ea72a47",
  "js/leaf.js?v=5961d9b4887b": "aae1e632bd31bd4888f53f42838823000d0770b71675f757d6c3167419a42482",
  "js/report.js?v=5961d9b4887b": "dcd88019083ee26c8c5d60d49436cf7a8f35b48f2c74fdfdc6ca20e18e369ce5",
  "js/worker.js?v=5961d9b4887b": "7a76288aef70704a7c348fa4f7c304f4221f0fc597f16400a222401fbf2a4c31",
  "model/model.json?v=5961d9b4887b": "6dc6ae86e6d1bd5b5f03e171108a2f6a580507de49670c49198e6d9ec963574f",
  "vendor/ort.wasm.min.mjs?v=5961d9b4887b": "c21d9c326d453a4a61398270c804d5979e118540597cb0c07f7b3d64e6098234",
  "manifest.webmanifest": "50104943335b0446036924710e32f760cc7764299df0bf8795cd6ac8946a4593",
  "vendor/ort-wasm-simd-threaded.mjs": "30ed0b5cd1182ede931fea448afb567d4dc705ec957af09f108a2be5f770dac3",
  "icons/icon-192.png": "85b08f9c32c11e6415d5681b0f8e4fbe0e46856252f2d50f6464a7ee0e06decb",
  "icons/leaf.webp": "510ec50371efdd837032907a7ea6371a79ca239d7d0857a5473d612228d39581",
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
