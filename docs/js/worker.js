// Runs the model off the main thread, so the page stays responsive. Everything happens on the device.
import * as ort from "../vendor/ort.wasm.min.mjs?v=babf3259fb6c";
import { closeUp, cut } from "./leaf.js?v=babf3259fb6c";
import { modelSquare, prepare, upsampleMap, INPUT } from "./image.js?v=babf3259fb6c";
import { decide } from "./decide.js?v=babf3259fb6c";

const VERSION = "babf3259fb6c";
const base = new URL("../", import.meta.url);
const tell = (message, move = []) => postMessage({ version: VERSION, ...message }, move);
let session = null;

/** Read a file from the app's own cache, or download it once and keep it. */
async function load(path, version, onBytes) {
  const url = new URL(path, base).href, key = `${url}?v=${version}`;
  const store = self.caches ? await caches.open("agrovision-model").catch(() => null) : null;
  const hit = store && (await store.match(key));
  if (hit) { const b = await hit.arrayBuffer(); onBytes(b.byteLength); return b; }
  const res = await fetch(key);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  const chunks = [], reader = res.body.getReader();
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value); size += value.length; onBytes(value.length);
  }
  const blob = new Blob(chunks);
  if (store) {
    for (const old of await store.keys()) if (old.url.split("?")[0] === url) await store.delete(old);
    await store.put(key, new Response(blob, { headers: { "Content-Length": String(size) } })).catch(() => {});
  }
  return blob.arrayBuffer();
}

async function start() {
  const t0 = performance.now();
  const info = await (await fetch(new URL("model/model.json?v=babf3259fb6c", base))).json();
  const total = info.bytes + info.runtime_bytes;
  let got = 0;
  const step = (n) => { got += n; tell({ type: "progress", value: Math.min(1, got / total) }); };
  const [wasm, model] = await Promise.all([
    load("vendor/ort-wasm-simd-threaded.wasm", info.runtime_version, step),
    load(`model/${info.file}`, info.sha256.slice(0, 12), step),
  ]);
  const t1 = performance.now();
  ort.env.wasm.numThreads = 1;               // threads need special server headers that static hosting does not send
  ort.env.wasm.wasmBinary = wasm;
  ort.env.wasm.wasmPaths = new URL("vendor/", base).href;
  session = await ort.InferenceSession.create(new Uint8Array(model), { executionProviders: ["wasm"] });
  return { downloadMs: t1 - t0, startMs: performance.now() - t1 };
}

const ready = start();
ready.then((t) => tell({ type: "ready", ...t }), (e) => tell({ type: "failed", message: String(e) }));

function softmax(x) {
  const m = Math.max(...x), e = Array.from(x, (v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}

onmessage = async ({ data: job }) => {
  try {
    await ready;
    const t0 = performance.now();
    const photo = { data: new Uint8ClampedArray(job.pixels), width: job.width, height: job.height, channels: 4 }, turned = job.width > job.height;
    const near = closeUp(photo), used = near ? cut(photo, near) : photo, part = modelSquare(used.width, used.height);
    const input = prepare(used, turned), view = near ? { ...part, x: near.x + part.x, y: near.y + part.y } : part;       // view: what the model sees
    const t1 = performance.now();
    const out = await session.run({ image: new ort.Tensor("uint8", input, [1, INPUT, INPUT, 3]) });
    const t2 = performance.now();
    const probs = softmax(out.logits.data);
    const scope = out.scope.data[0], answer = decide(probs, scope, job.crop);
    const map = upsampleMap(out.cams.data.subarray(answer.best * 49, answer.best * 49 + 49), turned);
    tell({ type: "result", id: job.id, ...answer, probs, scope, map, view, closer: !!near, prepareMs: t1 - t0, modelMs: t2 - t1, mapMs: performance.now() - t2 }, [map.buffer]);
  } catch (e) {
    tell({ type: "error", id: job.id, message: String(e) });
  }
};
