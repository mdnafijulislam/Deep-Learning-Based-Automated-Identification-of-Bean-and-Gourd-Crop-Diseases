import { CLASSES, SOURCES } from "./classes.js?v=5961d9b4887b";
import { TEXT, bnNum } from "./text.js?v=5961d9b4887b";
import { modelSquare } from "./image.js?v=5961d9b4887b";
import { makeReport } from "./report.js?v=5961d9b4887b";

const VERSION = "5961d9b4887b";                       // written by webapp_tools/stamp.py, the same in every file
const $ = (id) => document.getElementById(id);
const stored = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const asked = new URLSearchParams(location.search).get("lang");
let lang = asked in TEXT ? asked : stored("lang") in TEXT ? stored("lang") : "bn";
let t = TEXT[lang];
let progress = 0, state = "loading", startup = null, last = null, photo = null, crop = "", checking = false, jobs = 0, updated = false;
const waiting = new Map();
let report = null;                                         // the finished report of the result on the screen: { file, pages }

// ---------------------------------------------------------------- install button
// Chrome, Edge and Samsung Internet offer their own install window; elsewhere the button shows how to do it by hand.
let offer = null;
const hideInstall = () => { offer = null; $("install").hidden = true; };
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); offer = e; $("install").hidden = false; });
addEventListener("appinstalled", hideInstall);
if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) hideInstall();                          // this is the installed app
navigator.getInstalledRelatedApps?.().then((apps) => { if (apps.length && !offer) hideInstall(); }).catch(() => {});   // it is on this phone already
const device = () => {
  const ua = navigator.userAgent, apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (/FBAN|FBAV|FB_IAB|Instagram|; wv\)/.test(ua)) return "inside";
  return apple ? "iphone" : /Android/.test(ua) ? "android" : "computer";
};
$("install").onclick = async () => {
  if (offer) {
    const o = offer; offer = null;                         // the browser accepts one use of each offer and then sends a new one
    try { o.prompt(); if ((await o.userChoice).outcome === "accepted") hideInstall(); return; } catch (e) { console.error(e); }
  }
  const d = device();
  $("howtoSteps").innerHTML = t.howto[d].map((x) => `<li>${x}</li>`).join("");
  $("howtoNote").textContent = t.installNote;
  $("howto").showModal();
};
$("howtoClose").onclick = () => $("howto").close();
$("howto").onclick = (e) => { if (e.target === $("howto")) $("howto").close(); };

// ---------------------------------------------------------------- one version of every file
let cleaning = false;
/** The browser mixed files of two versions of the app: throw away the stored ones, get all of them again and reload the page.
    When that did not help, try again after a minute. */
async function startClean(found) {
  if (cleaning) return;
  cleaning = true;
  console.error(`app ${VERSION} met a file of version ${found}`);
  state = "failed"; showLoad();
  let last = Date.now();                                   // without storage: wait too, so that it can never go round in circles
  try { last = +sessionStorage.getItem("clean"); sessionStorage.setItem("clean", Date.now()); } catch { /* storage is blocked */ }
  await new Promise((r) => { setTimeout(r, Math.max(0, last + 60000 - Date.now())); });
  for (const r of (await navigator.serviceWorker?.getRegistrations()) ?? []) await r.unregister();
  for (const k of self.caches ? await caches.keys() : []) if (k.startsWith("agrovision-app-")) await caches.delete(k);
  const scripts = ["app", "classes", "text", "image", "report", "worker", "decide", "leaf"].map((n) => `js/${n}.js?v=${VERSION}`);
  await Promise.all(["./", ...scripts].map((f) => fetch(f, { cache: "reload" })));
  location.reload();
}

// ---------------------------------------------------------------- model worker
const worker = new Worker(new URL("worker.js?v=5961d9b4887b", import.meta.url), { type: "module" });
worker.onmessage = ({ data }) => {
  if (data.version !== VERSION) return startClean(data.version);
  if (data.type === "progress") { progress = data.value; showLoad(); }
  else if (data.type === "ready") { state = "ready"; startup = data; showLoad(); }
  else if (data.type === "failed") { state = "failed"; console.error(data.message); showLoad(); }
  else { const w = waiting.get(data.id); waiting.delete(data.id); if (data.type === "result") w.ok(data); else w.no(new Error(data.message)); }
};
worker.onerror = (e) => { state = "failed"; console.error(e.message); showLoad(); };

/** Classify RGBA pixels. */
export function classify(img, crop = "") {
  return new Promise((ok, no) => {
    const id = ++jobs, pixels = img.data.buffer;
    waiting.set(id, { ok, no });
    worker.postMessage({ id, pixels, width: img.width, height: img.height, crop }, [pixels]);
  });
}

function showLoad(bad = "") {
  const text = state === "failed" ? t.loadFail : state === "ready" ? (navigator.serviceWorker?.controller || self.caches ? t.ready : t.readyOnline) : t.loading(Math.round(progress * 100));
  $("load").textContent = bad || text;
  $("load").classList.toggle("bad", !!bad || state === "failed");
  if (checking) say(state === "ready" ? t.busy : text);
}

// ---------------------------------------------------------------- photo
const MAX_PIXELS = 16e6;    // iPhones refuse larger canvases
/** Decode with the camera's rotation applied and without colour conversion, on white (as in training). */
async function decode(blob) {
  const bmp = await createImageBitmap(blob, { imageOrientation: "from-image", colorSpaceConversion: "none" });
  const k = Math.min(1, Math.sqrt(MAX_PIXELS / (bmp.width * bmp.height)));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = "high";
  g.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c;
}
const pixelsOf = (c) => c.getContext("2d").getImageData(0, 0, c.width, c.height);

/** Show the part of the photo that the model sees. */
function drawPhoto({ x, y, side }) {
  const p = $("photo"), g = p.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(photo, x, y, side, side, 0, 0, p.width, p.height);
}

/** A new photo: show it on the result page and check it. Nothing from the photo before is kept, the named crop included. */
async function open(blob) {
  let next;
  try { next = await decode(blob); } catch { return showLoad(t.badFile); }
  photo = next; last = report = null; crop = "";
  drawPhoto(modelSquare(photo.width, photo.height));
  $("side").hidden = $("wipeRow").hidden = $("map").hidden = $("seam").hidden = true;
  if (location.hash === "#result") route(); else location.hash = "#result";
  showLoad();
  await check();
}

async function check() {
  const mine = photo;
  checking = true; showLoad();
  try {
    const r = await classify(pixelsOf(photo), crop);
    if (mine !== photo) return;
    checking = false; last = r; report = null; say(""); drawPhoto(r.view); drawMap(r.map); showResult();
    if (r.state === "ok") revealMap();
  } catch (e) { console.error(e); checking = false; say(state === "failed" ? t.loadFail : t.failed); }
}
function say(msg) { $("busy").textContent = msg; $("busy").hidden = !msg; }

// ---------------------------------------------------------------- result
const list = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;
/** Symptoms, remedy, prevention and sources of one class. */
function facts(c, H = "h2") {
  const part = (title, items) => (items ? `<${H}>${title}</${H}>${list(items[lang])}` : "");
  const links = (c.src ?? []).map((k) => `<a href="${SOURCES[k].url}">${SOURCES[k][lang]}</a>`).join(", ");
  return `${c.healthy ? `<${H}>${t.looks}</${H}><p>${c.look[lang]}</p>` : part(t.signs, c.signs)}${part(t.now, c.now)}${part(c.healthy ? t.todo : t.next, c.next)}
    ${c.note ? `<p class="fine-print">${c.note[lang]}</p>` : ""}${links ? `<p class="fine-print">${t.sources} ${links}</p>` : ""}`;
}
/** How sure the app is, in whole percent. Never 100. */
const percent = () => Math.min(99, Math.round(last.sure * 100));
function showResult() {
  const c = CLASSES[last.best], ok = last.state === "ok";
  if (ok) {
    $("result").innerHTML = `<div class="verdict ${c.healthy ? "fine" : "sick"}"><p>${c.healthy ? t.fine : t.sick}</p><h1>${c.name[lang]}</h1><small>${t.crop[c.crop]}, ${t.part[c.part]}</small>
      <p class="sure">${t.sure(percent())}</p><i class="gauge" style="--sure:${percent()}%"></i><small>${c.healthy ? t.sureNoteFine : t.sureNote}</small></div>`;
    $("facts").innerHTML = facts(c);
  } else {
    const [title, text] = last.state === "other" ? t.other_ : last.state === "mismatch" ? t.mismatch(t.crop[crop], t.of[crop]) : crop ? t.unknownNamed : t.unknown;
    $("result").innerHTML = `<div class="verdict lost" role="alert"><h1>${title}</h1><p>${text}</p></div>`;
  }
  $("cropRow").hidden = last.state === "other";
  $("cropAsk").textContent = ok ? t.cropFix : t.cropAsk;
  document.querySelectorAll("[name=crop]").forEach((r) => { r.checked = r.value === (crop || (ok ? c.crop : "")); });
  $("facts").hidden = $("reportRow").hidden = $("confirm").hidden = !ok;
  $("retry").hidden = ok;
  $("again").classList.toggle("main", !ok);
  $("wipeRow").hidden = $("map").hidden = $("seam").hidden = !ok;
  $("side").hidden = false;
}

const RAMP = [[48, 18, 59, 30], [122, 42, 110, 120], [212, 72, 61, 165], [249, 142, 9, 185], [252, 238, 107, 205]];
function drawMap(map) {
  const g = $("map").getContext("2d"), img = g.createImageData(224, 224);
  for (let i = 0; i < map.length; i++) {
    const v = Math.min(map[i], 0.9999) * (RAMP.length - 1), k = Math.floor(v), f = v - k;
    for (let j = 0; j < 4; j++) img.data[i * 4 + j] = RAMP[k][j] * (1 - f) + RAMP[k + 1][j] * f;
  }
  g.putImageData(img, 0, 0);
}
function wipe(v) { $("frame").style.setProperty("--wipe", v + "%"); $("wipe").value = v; $("seam").style.opacity = v > 0 && v < 100 ? 1 : 0; }
/** Uncover half of the map once, so it is clear what the slider does. */
function revealMap() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return wipe(50);
  const t0 = performance.now(), mine = last;
  (function step(now) {
    const p = Math.min(1, Math.max(0, (now - t0) / 900));
    if (last !== mine || (p < 1 && p > 0 && document.activeElement === $("wipe"))) return;
    wipe(50 * (1 - (1 - p) ** 3));
    if (p < 1) requestAnimationFrame(step);
  })(t0);
}

// ---------------------------------------------------------------- pages and language
const sample = (c) => `samples/${c.id}.jpg`;
function render() {
  document.documentElement.lang = lang;
  $("lang").textContent = t.other;
  $("lang").lang = lang === "bn" ? "en" : "bn";
  document.querySelectorAll("[data-t]").forEach((e) => { e.textContent = t[e.dataset.t]; });
  $("tips").innerHTML = $("retry").innerHTML = t.tips.map((x) => `<li>${x}</li>`).join("");
  $("aboutText").innerHTML = t.about;
  $("strip").innerHTML = CLASSES.map((c, i) => `<button type="button" data-i="${i}"><img src="${sample(c)}" alt="" loading="lazy"><span>${c.name[lang]}</span></button>`).join("");
  $("classList").innerHTML = ["bean", "gourd"].map((crop) => `<h2>${t.crop[crop]}</h2><div class="kinds">${CLASSES.filter((c) => c.crop === crop).map((c) =>
    `<article class="kind ${c.healthy ? "" : "sick"}"><img src="${sample(c)}" alt="" loading="lazy"><div><h3>${c.name[lang]}</h3>
     <p class="part">${t.part[c.part]}</p><p>${c.look[lang]}</p></div>${c.healthy ? "" : `<details><summary>${t.more}</summary><div class="facts">${facts(c, "h4")}</div></details>`}</article>`).join("")}</div>`).join("");
  showLoad();
  report = null;
  if (last) showResult();
}
function route() {
  const reading = location.hash === "#report" && !!report, box = $("report");
  if (reading) { if (!box.open) box.showModal(); return; }
  if (box.open) { box.close(); if (location.hash === "#result") return; }      // back to the result, at the same place
  if (location.hash === "#report") history.replaceState(null, "", "#result");
  let id = ["check", "result", "classes", "about"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "check";
  if (id === "result" && !photo) { id = "check"; history.replaceState(null, "", "#check"); }
  document.querySelectorAll(".view").forEach((v) => { v.hidden = v.id !== `page-${id}`; });
  document.querySelectorAll(".bar nav a").forEach((a) => { if (a.hash === (id === "result" ? "#check" : "#" + id)) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  if (id === "check" && updated) return location.reload();
  scrollTo(0, 0);
}

$("lang").onclick = () => { lang = lang === "bn" ? "en" : "bn"; t = TEXT[lang]; try { localStorage.setItem("lang", lang); } catch { /* private mode */ } render(); };
for (const id of ["camera", "gallery"]) $(id).onchange = (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) open(f); };
$("strip").onclick = async (e) => { const b = e.target.closest("button"); if (b) open(await (await fetch(sample(CLASSES[b.dataset.i]))).blob()); };
document.querySelectorAll("[name=crop]").forEach((r) => { r.onchange = () => { crop = r.value; check(); }; });
$("wipe").oninput = (e) => wipe(e.target.value);
$("drop").ondragover = (e) => { e.preventDefault(); $("drop").classList.add("over"); };
$("drop").ondragleave = () => $("drop").classList.remove("over");
$("drop").ondrop = (e) => { e.preventDefault(); $("drop").classList.remove("over"); const f = e.dataTransfer.files[0]; if (f) open(f); };
/** Make the report once for every result; `b` is the button that asked for it. */
async function getReport(b) {
  if (report) return report;
  const mine = last, label = b.firstElementChild, name = label.dataset.t, c = CLASSES[last.best], words = t;
  b.setAttribute("aria-disabled", "true"); label.textContent = t.pdfBusy;
  try {
    const made = await makeReport({ c, t, lang, sure: percent(), photo: $("photo"), map: $("map"), sources: (c.src ?? []).map((k) => SOURCES[k][lang]) });
    if (mine === last && words === t) report = made;           // else: another photo or language in the meantime
    label.textContent = t[name];
  } catch (e) { console.error(e); label.textContent = t.pdfFail; }
  b.removeAttribute("aria-disabled");
  return report;
}
const save = async (e) => {
  const r = await getReport(e.currentTarget);
  if (!r) return;
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(r.file), download: r.file.name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};
$("pdf").onclick = $("reportSave").onclick = save;
$("preview").onclick = async (e) => {
  const r = await getReport(e.currentTarget);
  if (!r) return;
  $("sheets").replaceChildren(...r.pages);
  $("sheets").classList.remove("large");
  location.hash = "#report";                                  // the phone's back button closes the preview
};
$("reportClose").onclick = () => history.back();
$("report").oncancel = (e) => { e.preventDefault(); history.back(); };       // Escape key
$("sheets").onclick = () => $("sheets").classList.toggle("large");
addEventListener("hashchange", route);

// ---------------------------------------------------------------- speed test
const median = (a, q = 0.5) => { const s = [...a].sort((x, y) => x - y), p = (s.length - 1) * q, i = Math.floor(p); return s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (p - i); };
/** Whole check on a 12-megapixel photo (a phone camera's size), n times after 3 warm-up runs. */
export async function speedTest(n = 50, onStep = () => {}) {
  const src = await decode(await (await fetch(sample(CLASSES[1]))).blob());
  const big = document.createElement("canvas"); big.width = 3000; big.height = 4000;
  big.getContext("2d").drawImage(src, 0, 0, 3000, 4000);
  const jpg = await new Promise((r) => big.toBlob(r, "image/jpeg", 0.92));
  const runs = [];
  for (let i = -3; i < n; i++) {
    const t0 = performance.now(), px = pixelsOf(await decode(jpg)), t1 = performance.now(), r = await classify(px), t2 = performance.now();
    if (i >= 0) { runs.push({ total: t2 - t0, decode: t1 - t0, prepare: r.prepareMs, model: r.modelMs }); onStep(i + 1, n); }
  }
  const stat = (k) => ({ median: median(runs.map((r) => r[k])), p95: median(runs.map((r) => r[k]), 0.95) });
  return { runs: n, photo: "3000 x 4000 JPEG", startMs: startup?.startMs, downloadOrCacheMs: startup?.downloadMs, total: stat("total"), decode: stat("decode"), prepare: stat("prepare"), model: stat("model"),
    cores: navigator.hardwareConcurrency, memoryGB: navigator.deviceMemory, browser: navigator.userAgent, date: new Date().toISOString().slice(0, 10) };
}
$("speed").onclick = async () => {
  const b = $("speed"), out = $("speedOut");
  b.setAttribute("aria-disabled", "true"); out.hidden = false;
  try {
    const r = await speedTest(50, (i, n) => { out.textContent = t.speedBusy(i, n); });
    const row = (label, s) => `${label}: ${s.median.toFixed(0)} ms (95th percentile ${s.p95.toFixed(0)} ms)`;
    out.textContent = [row("Whole check, 12-megapixel photo", r.total), row("Open the photo", r.decode), row("Prepare the photo", r.prepare), row("Model with map", r.model),
      `Model start: ${r.startMs.toFixed(0)} ms`, `Runs: ${r.runs}, processor cores: ${r.cores ?? "?"}, memory: ${r.memoryGB ?? "?"} GB`, r.browser, r.date].join("\n");
    $("speedCopy").hidden = false;
  } catch (e) { console.error(e); out.textContent = t.failed; }
  b.removeAttribute("aria-disabled");
};
$("speedCopy").onclick = async () => { await navigator.clipboard.writeText($("speedOut").textContent); $("speedCopy").textContent = t.copied; };

window.agrovision = { classify, decode, pixelsOf, speedTest, get startup() { return startup; } };   // used by webapp_tools/check_app.py
render(); route();
if (document.documentElement.dataset.v !== VERSION) startClean(document.documentElement.dataset.v);
if ("serviceWorker" in navigator && isSecureContext) {
  // A new version is stored, checked and complete: use it at once, but never while a result is on the screen.
  const first = !navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (first && !cleaning) return;
    updated = true;
    if (!photo || !["#result", "#report"].includes(location.hash)) location.reload();
  });
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
}
