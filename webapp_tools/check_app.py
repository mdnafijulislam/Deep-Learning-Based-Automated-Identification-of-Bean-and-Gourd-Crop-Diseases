"""Checks and measurements of the web app in a real browser (Chromium, driven by Playwright).

    python webapp_tools/check_app.py accuracy TEST_PHOTOS predictions.csv.gz       # all test photos through the app
    python webapp_tools/check_app.py scope    PHOTOS photos.csv                    # photos of other plants and things
    python webapp_tools/check_app.py speed                                         # time, start, memory, download size
    python webapp_tools/check_app.py offline                                       # second visit without network
    python webapp_tools/check_app.py screens  OUT PHOTO UNSURE_PHOTO               # phone screens for the paper

TEST_PHOTOS holds the original files named <image_id>.<ext>; predictions.csv.gz is the file written by notebook 14
of the training code for the app model (ConvNeXt-T, seed 42). Results go to webapp_tools/results/. Set CHROMIUM to use an installed browser.
Run "speed" alone on an idle computer.
"""

from __future__ import annotations

import argparse
import functools
import gzip
import http.server
import json
import os
import platform
import re
import tempfile
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import onnx
import onnx.utils
import pandas as pd
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "webapp_tools" / "results"
CLASSES = ["Bacterial_Pathogen", "Bean_Halo_Blight", "Bean_Healthy", "Bean_No_Disease", "Bean_Yellow_Mosaic",
           "Gourd_Blossom_Rot", "Gourd_Downy_Mildew", "Gourd_Gray_Mold", "Gourd_Healthy", "Gourd_Healthy_Leaf"]
READY = "() => window.agrovision && window.agrovision.startup"
CHECK = """async (url) => {
  const a = window.agrovision, r = await a.classify(a.pixelsOf(await a.decode(await (await fetch(url)).blob())));
  return r.probs;
}"""


def limits() -> np.ndarray:
    """Limit of each class below which the app says it is not sure."""
    found = dict(re.findall(r'id: "(\w+)".*?limit: ([\d.]+)', (ROOT / "docs/js/classes.js").read_text(encoding="utf-8")))
    return np.array([float(found[c]) for c in CLASSES])


class Handler(http.server.SimpleHTTPRequestHandler):
    """Serves the app at / and the photos at /photos/."""

    photos: Path | None = None

    def translate_path(self, path):
        if path.startswith("/photos/") and self.photos:
            return str(self.photos / Path(path.split("?")[0]).name)
        return super().translate_path(path)

    def log_message(self, *a):
        pass


def serve(photos=None):
    handler = type("H", (Handler,), {"photos": photos and Path(photos).resolve()})
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(handler, directory=str(ROOT / "docs")))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_port}/"


def launch(p):
    exe = os.environ.get("CHROMIUM")
    return p.chromium.launch(**({"executable_path": exe} if exe else {}))


def run_photos(photos, files, workers=3) -> np.ndarray:
    """Ten probabilities per photo, computed by the app itself."""
    srv, url = serve(photos)

    def part(chunk):
        with sync_playwright() as p:
            b = launch(p)
            page = b.new_page()
            page.goto(url)
            page.wait_for_function(READY, timeout=60000)
            res = [page.evaluate(CHECK, f"/photos/{f}") for f in chunk]
            b.close()
        return res

    chunks = [files[i::workers] for i in range(workers)]
    out = [None] * len(files)
    with ThreadPoolExecutor(workers) as ex:
        for i, res in enumerate(ex.map(part, chunks)):
            out[i::workers] = res
    srv.shutdown()
    return np.array(out)


def accuracy(args):
    ref = pd.read_csv(args.predictions)
    ref = ref[ref["part"] == "test"].set_index("image_id")
    names = {Path(f).stem: f for f in sorted(os.listdir(args.photos))}
    ids = [i for i in ref.index if i in names][:args.limit]
    print(f"{len(ids)} of {len(ref)} test photos found")
    probs = run_photos(args.photos, [names[i] for i in ids])
    ref = ref.loc[ids]
    old = ref[[f"p_{c}" for c in CLASSES]].to_numpy()
    pred, y = probs.argmax(1), ref["label"].map(CLASSES.index).to_numpy()
    df = pd.DataFrame({"image_id": ids, "label": ref["label"].to_numpy(), "app_pred": [CLASSES[k] for k in pred],
                       "app_confidence": probs.max(1).round(5), "notebook_pred": ref["pred"].to_numpy(),
                       "notebook_confidence": old.max(1).round(5)})
    df.to_csv(OUT / "app_test_predictions.csv", index=False)
    sure = probs.max(1) >= limits()[pred]
    return {"photos": len(ids), "app_correct": int((pred == y).sum()), "notebook_correct": int((old.argmax(1) == y).sum()),
            "same_class_as_notebook": int((pred == old.argmax(1)).sum()),
            "confidence_difference_median": float(np.median(np.abs(probs.max(1) - old.max(1)))),
            "confidence_difference_max": float(np.abs(probs.max(1) - old.max(1)).max()),
            "limits": dict(zip(CLASSES, limits())), "warned": int((~sure).sum()), "correct_without_warning": int((pred == y)[sure].sum())}


def scope(args):
    t = pd.read_csv(args.table, dtype=str)
    t = t[[os.path.exists(Path(args.photos) / f) for f in t["file"]]]
    probs = run_photos(args.photos, list(t["file"]))
    pred = probs.argmax(1)
    t = t.assign(app_pred=[CLASSES[k] for k in pred], app_confidence=probs.max(1).round(5), warned=probs.max(1) < limits()[pred])
    t.drop(columns=["thumb"], errors="ignore").to_csv(OUT / "out_of_scope_predictions.csv", index=False)
    return {"limits": dict(zip(CLASSES, limits())), "photos": len(t), "warned": int(t["warned"].sum()),
            **{k: {"photos": len(g), "warned": int(g["warned"].sum())} for k, g in t.groupby("kind")}}


def app_files():
    skip = {".txt", ".nojekyll"}
    return [f for f in (ROOT / "docs").rglob("*") if f.is_file() and f.suffix not in skip and f.name not in skip]


MAP_COST = """async (n) => {
  const ort = await import(new URL("vendor/ort.wasm.min.mjs", location.href).href);
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL("vendor/", location.href).href;
  const make = async (u) => ort.InferenceSession.create(new Uint8Array(await (await fetch(u)).arrayBuffer()), { executionProviders: ["wasm"] });
  const s = [await make("/photos/no_map.onnx"), await make("model/convnext_layercam.onnx")], t = [[], []];
  const x = new Uint8Array(224 * 224 * 3).map((_, i) => (i * 37) % 251);
  for (let i = -5; i < n; i++) for (const k of [0, 1]) {
    const t0 = performance.now();
    await s[k].run({ image: new ort.Tensor("uint8", x, [1, 224, 224, 3]) });
    if (i >= 0) t[k].push(performance.now() - t0);
  }
  return t;
}"""


def speed(args):
    tmp = Path(tempfile.mkdtemp())
    onnx.utils.extract_model(str(ROOT / "docs/model/convnext_layercam.onnx"), str(tmp / "no_map.onnx"), ["image"], ["logits"])
    with Image.open(ROOT / "docs/samples/Bean_Halo_Blight.jpg") as im:
        im.resize((3000, 4000)).save(tmp / "phone.jpg", quality=92)
    srv, url = serve(tmp)
    with sync_playwright() as p:
        b = launch(p)
        starts = []
        for _ in range(5):                                      # first visits: nothing cached
            c = b.new_context()
            page = c.new_page()
            page.goto(url)
            page.wait_for_function(READY, timeout=60000)
            starts.append(page.evaluate("() => window.agrovision.startup.startMs"))
            c.close()
        page = b.new_context().new_page()
        page.goto(url)
        page.wait_for_function(READY, timeout=60000)
        again = []
        for _ in range(5):                                      # later visits: files come from the app's cache
            page.reload()
            page.wait_for_function(READY, timeout=60000)
            again.append(page.evaluate("() => performance.now()"))
        res = page.evaluate("(n) => window.agrovision.speedTest(n)", args.runs)
        without, with_map = (float(np.median(t)) for t in page.evaluate(MAP_COST, args.runs))
        version = b.version
        b.close()
        b = launch(p)                                           # memory: fresh browser, one 12-megapixel photo
        page = b.new_page()
        page.goto(url)
        page.wait_for_function(READY, timeout=60000)
        page.evaluate(CHECK, "/photos/phone.jpg")
        memory = peak_memory_mb()
        b.close()
    srv.shutdown()
    raw = {f.relative_to(ROOT / "docs").as_posix(): f.stat().st_size for f in app_files()}
    text = {".js", ".mjs", ".css", ".html", ".json", ".webmanifest", ".wasm"}
    sent = sum(len(gzip.compress(f.read_bytes(), 6)) if f.suffix in text else f.stat().st_size for f in app_files())
    cpu = next((x.split(":")[1].strip() for x in Path("/proc/cpuinfo").read_text().splitlines() if x.startswith("model name")), platform.processor()) \
        if Path("/proc/cpuinfo").exists() else platform.processor()
    return {**res, "cpu": cpu, "browser": f"Chromium {version}", "model_ms_without_map": without, "model_ms_with_map": with_map,
            "model_start_ms_first_visit": float(np.median(starts)),
            "ready_ms_later_visit": float(np.median(again)), "renderer_peak_memory_MB": memory,
            "model_file_MB": raw["model/convnext_layercam.onnx"] / 1e6, "runtime_file_MB": raw["vendor/ort-wasm-simd-threaded.wasm"] / 1e6,
            "all_files_MB": sum(raw.values()) / 1e6, "all_files_gzip_MB": sent / 1e6}


def peak_memory_mb() -> float | None:
    """Peak memory of the process that shows the page: the largest Chromium renderer (Linux only)."""
    best = 0
    for d in Path("/proc").glob("[0-9]*"):
        try:
            cmd, st = (d / "cmdline").read_text(), (d / "status").read_text()
        except OSError:
            continue
        if "--type=renderer" in cmd and "VmHWM:" in st:
            best = max(best, int(st.split("VmHWM:")[1].split()[0]))
    return best / 1024 if best else None


def offline(args):
    srv, url = serve()
    with sync_playwright() as p:
        b = launch(p)
        c = b.new_context()
        page = c.new_page()
        page.goto(url)
        page.wait_for_function(READY, timeout=60000)
        page.evaluate("() => navigator.serviceWorker.ready.then(() => 1)")
        srv.shutdown()
        srv.server_close()                                      # the server is gone
        c.set_offline(True)
        page.reload()
        page.wait_for_function(READY, timeout=60000)
        page.click("#strip button[data-i='4']")
        page.wait_for_selector("#result:not([hidden]) .verdict")
        name = page.inner_text(".verdict h1")
        b.close()
    return {"works_without_network": True, "example": name}


def screens(args):
    """Phone screens for the paper (English, 3 pixels per CSS pixel): upload, result, advice and warning."""
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    srv, url = serve()
    with sync_playwright() as p:
        b = launch(p)
        page = b.new_context(viewport={"width": 300, "height": 580}, device_scale_factor=3, reduced_motion="reduce").new_page()
        page.goto(url + "?lang=en")
        page.wait_for_function(READY, timeout=60000)
        page.wait_for_timeout(500)
        page.evaluate("() => scrollTo(0, Math.max(...[...document.querySelectorAll('#intro .btn, .btn')].map((b) => b.getBoundingClientRect().bottom)) + scrollY - innerHeight + 16)")
        page.wait_for_timeout(300)
        page.screenshot(path=out / "upload.png")

        def show(name, photo, wipe, top="#page-check", gap=0):
            page.set_input_files("#gallery", photo)
            page.wait_for_selector("#wipeRow:not([hidden])")
            page.wait_for_timeout(1500)
            page.evaluate("(v) => { const w = document.getElementById('wipe'); w.value = v; w.dispatchEvent(new Event('input')); }", wipe)
            page.evaluate("([q, gap]) => scrollTo(0, document.querySelector(q).getBoundingClientRect().top + scrollY - gap)", [top, gap])
            page.wait_for_timeout(300)
            page.screenshot(path=out / f"{name}.png")
            return page.inner_text(".verdict").split("\n")

        res = {"result": show("result", args.photo, 50), "advice": show("advice", args.photo, 50, ".facts", 10), "warning": show("warning", args.unsure, 0)}
        b.close()
    srv.shutdown()
    return res


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="what", required=True)
    a = sub.add_parser("accuracy")
    a.add_argument("photos")
    a.add_argument("predictions")
    a.add_argument("--limit", type=int)
    s = sub.add_parser("scope")
    s.add_argument("photos")
    s.add_argument("table")
    v = sub.add_parser("speed")
    v.add_argument("--runs", type=int, default=100)
    sub.add_parser("offline")
    c = sub.add_parser("screens")
    c.add_argument("out")
    c.add_argument("photo", help="photo for the result and advice screens")
    c.add_argument("unsure", help="photo for the warning screen")
    args = ap.parse_args()
    OUT.mkdir(exist_ok=True)
    res = {"accuracy": accuracy, "scope": scope, "speed": speed, "offline": offline, "screens": screens}[args.what](args)
    if args.what != "screens":
        (OUT / f"{args.what}.json").write_text(json.dumps(res, indent=1) + "\n")
    print(json.dumps(res, indent=1))


if __name__ == "__main__":
    main()
