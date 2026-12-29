// Keeps the app's own files for use without internet. The model and the runtime are stored by js/worker.js.
// VERSION and FILES (path: SHA-256) are written by webapp_tools/stamp.py. Run it after every change in docs/.
const VERSION = "289d780cdd3b", NAME = `agrovision-app-${VERSION}`;
const FILES = {
  "./": "ec1128d6a0fdd8bdacf2fc1120595d572722c849ef33fdaf52523effb22bd9ba",
  "app.css?v=289d780cdd3b": "d9ed958f9a72213b82af4104e44be8cc1f3c41994822dfb243b67377b7debf48",
  "js/app.js?v=289d780cdd3b": "bd1425c0302d8f3178ecb350aa2d5b32fc16d88a754835c48c415d2b76f1870e",
  "js/classes.js?v=289d780cdd3b": "e29a1279dba6c4b1c0fcbe668493ae6821109261c8fbeeda9d2d2f0435cc1d06",
  "js/text.js?v=289d780cdd3b": "2a04ee21d7a809383059d3c65b0389be80bcdefcbfb10202b55efc0659b21d39",
  "js/image.js?v=289d780cdd3b": "5cafa587e42184b3800bc45fc4b91c88c0273fb9dc4084e41fe3a9dc8c735dc8",
  "js/decide.js?v=289d780cdd3b": "8a493dde556f60a3c74972e38050a5eca1557f35454df53dddb835fc3fde72e1",
  "js/leaf.js?v=289d780cdd3b": "377c5092b8a2b9e555b4892e62a0e42cb15a4efcaf60867c522d59ce0437f996",
  "js/report.js?v=289d780cdd3b": "dcd88019083ee26c8c5d60d49436cf7a8f35b48f2c74fdfdc6ca20e18e369ce5",
  "js/worker.js?v=289d780cdd3b": "88ec80583e36946ac66c9a828a2d6cef68cb7b3592383a39cf5b50f6bd91982d",
  "model/model.json?v=289d780cdd3b": "6dc6ae86e6d1bd5b5f03e171108a2f6a580507de49670c49198e6d9ec963574f",
  "vendor/ort.wasm.min.mjs?v=289d780cdd3b": "c21d9c326d453a4a61398270c804d5979e118540597cb0c07f7b3d64e6098234",
  "manifest.webmanifest": "21af7dbf5026d352cdd51009a5c523a21a66b17ef8830e8b515bdb40a0f3e918",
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
