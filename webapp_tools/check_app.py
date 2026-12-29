"""Checks and measurements of the web app in a real browser (Chromium, driven by Playwright).

    python webapp_tools/check_app.py accuracy TEST_PHOTOS views.csv.gz             # all test photos through the app
    python webapp_tools/check_app.py scope    photos.csv                           # other plants, things, other teams' photos
    python webapp_tools/check_app.py labelled photos.csv                          # photos with a known class, e.g. of small_plants.py
    python webapp_tools/check_app.py originals manifest.csv PHOTOS ...             # every photo of the dataset through the upload button
    python webapp_tools/check_app.py update   OLD_DOCS                             # visitors who still have files of an older version
    python webapp_tools/check_app.py speed                                         # time, start, memory, download size
    python webapp_tools/check_app.py download URL                                  # bytes that the live site sends on a first visit
    python webapp_tools/check_app.py offline                                       # second visit without network
    python webapp_tools/check_app.py report                                       # percentage, preview and PDF
    python webapp_tools/check_app.py install                                      # install button, steps by hand, installability
    python webapp_tools/check_app.py screens  OUT PHOTO UNKNOWN_PHOTO              # phone screens for the paper

TEST_PHOTOS holds the original files named <image_id>.<ext>; views.csv.gz is the file written by notebook 15
of the training code for the app model (runs/new_22k/final__sirajganj2025__seed42). photos.csv has the columns path and kind, and label for "labelled". manifest.csv has the
columns image_id, label and split. OLD_DOCS is docs/ of an older commit (git archive COMMIT docs). Results go to
webapp_tools/results/. Set CHROMIUM to use an installed browser.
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
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import unquote

import numpy as np
import onnx
import onnx.utils
import pandas as pd
from PIL import Image
from playwright.sync_api import Error, sync_playwright

from stamp import is_stamped

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "webapp_tools" / "results"
CLASSES = ["Bacterial_Pathogen", "Bean_Halo_Blight", "Bean_Healthy", "Bean_No_Disease", "Bean_Yellow_Mosaic",
           "Gourd_Blossom_Rot", "Gourd_Downy_Mildew", "Gourd_Gray_Mold", "Gourd_Healthy", "Gourd_Healthy_Leaf"]
READY = "() => window.agrovision && window.agrovision.startup"
CHECK = """async (url) => {
  const a = window.agrovision, r = await a.classify(a.pixelsOf(await a.decode(await (await fetch(url)).blob())));
  return [r.state, r.best, r.scope, ...r.probs];
}"""


class Handler(http.server.SimpleHTTPRequestHandler):
    """Serves the app at / and the photos at /photos/<file name>."""

    photos: dict = {}

    def translate_path(self, path):
        if path.startswith("/photos/"):
            return self.photos.get(unquote(path[8:].split("?")[0]), "")
        return super().translate_path(path)

    def log_message(self, *a):
        pass


def serve(photos=()):
    """photos: files to serve, or a folder."""
    files = [f for f in Path(photos).iterdir()] if isinstance(photos, (str, Path)) else [Path(f) for f in photos]
    handler = type("H", (Handler,), {"photos": {f.name: str(f.resolve()) for f in files}})
    assert len(handler.photos) == len(files), "two photos have the same name"
    assert is_stamped(), "docs/ has changed: run python webapp_tools/stamp.py"
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(handler, directory=str(ROOT / "docs")))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_port}/"


def launch(p):
    exe = os.environ.get("CHROMIUM")
    return p.chromium.launch(**({"executable_path": exe} if exe else {}))


def run_photos(files, workers=3) -> tuple[pd.DataFrame, np.ndarray]:
    """What the app says about every photo (state, class, bean-or-gourd score) and its ten probabilities."""
    srv, url = serve(files)
    names = [Path(f).name for f in files]

    def part(chunk):
        with sync_playwright() as p:
            b = launch(p)
            page = b.new_page()
            page.goto(url)
            page.wait_for_function(READY, timeout=60000)
            res = [page.evaluate(CHECK, f"/photos/{f}") for f in chunk]
            b.close()
        return res

    out = [None] * len(names)
    with ThreadPoolExecutor(workers) as ex:
        for i, res in enumerate(ex.map(part, [names[i::workers] for i in range(workers)])):
            out[i::workers] = res
    srv.shutdown()
    said = pd.DataFrame({"state": [r[0] for r in out], "app_pred": [CLASSES[r[1]] for r in out], "scope": np.round([r[2] for r in out], 3)})
    return said, np.array([r[3:] for r in out])


def accuracy(args):
    ref = pd.read_csv(args.predictions)
    ref = ref[(ref["part"] == "ours") & (ref["view"] == "close")].set_index("image_id")
    names = {Path(f).stem: f for f in sorted(os.listdir(args.photos))}
    ids = [i for i in ref.index if i in names][:args.limit]
    print(f"{len(ids)} of {len(ref)} test photos found")
    said, probs = run_photos([Path(args.photos) / names[i] for i in ids])
    ref = ref.loc[ids]
    old = ref[[f"p_{c}" for c in CLASSES]].to_numpy()
    pred, y = probs.argmax(1), ref["label"].map(CLASSES.index).to_numpy()
    pd.DataFrame({"image_id": ids, "label": ref["label"].to_numpy(), **said, "app_confidence": probs.max(1).round(5),
                  "notebook_pred": ref["pred"].to_numpy(), "notebook_confidence": old.max(1).round(5)}).to_csv(OUT / "app_test_predictions.csv", index=False)
    shown = (said["state"] == "ok").to_numpy()
    return {"photos": len(ids), "app_correct": int((pred == y).sum()), "notebook_correct": int((old.argmax(1) == y).sum()),
            "same_class_as_notebook": int((pred == old.argmax(1)).sum()),
            "confidence_difference_median": float(np.median(np.abs(probs.max(1) - old.max(1)))),
            "confidence_difference_max": float(np.abs(probs.max(1) - old.max(1)).max()),
            "shown": int(shown.sum()), "shown_correct": int((pred == y)[shown].sum()), "states": said["state"].value_counts().to_dict()}


def scope(args):
    t = pd.read_csv(args.table)
    said, probs = run_photos(list(t["path"]))
    t = pd.DataFrame({"file": t["path"].map(lambda f: Path(f).name), "kind": t["kind"], **said, "app_confidence": probs.max(1).round(5)})
    t.to_csv(OUT / "scope_predictions.csv", index=False)
    return {k: {"photos": len(g), **g["state"].value_counts().to_dict()} for k, g in t.groupby("kind")}


def labelled(args):
    """Photos with a known class: right, wrong name, not recognised, no bean or gourd found."""
    t = pd.read_csv(args.table)
    said, _ = run_photos(list(t["path"]))
    t["result"] = np.where(said["state"] != "ok", said["state"], np.where(said["app_pred"] == t["label"], "right", "wrong name"))
    t.assign(file=t["path"].map(lambda f: Path(f).name), answer=said["app_pred"])[["file", "kind", "label", "answer", "result"]].to_csv(OUT / "labelled_answers.csv", index=False)
    return {k: {"photos": len(g), **g["result"].value_counts().to_dict()} for k, g in t.groupby("kind")}


def upload(page, photo) -> str:
    """Give the page a photo as a user does and read the headline of the answer."""
    page.evaluate("() => { document.getElementById('side').hidden = true; }")
    page.set_input_files("#gallery", str(photo))
    page.wait_for_selector("#side:not([hidden])", timeout=60000)
    return page.inner_text(".verdict h1")


def originals(args):
    """Every original photo of the dataset, all classes, through the upload button."""
    t = pd.read_csv(args.manifest).set_index("image_id")
    files = {f.stem: f for d in args.photos for f in Path(d).iterdir()}
    ids = [i for i in t.index if i in files][::args.every]
    srv, url = serve()

    def part(chunk):
        with sync_playwright() as p:
            b = launch(p)
            page = b.new_context(reduced_motion="reduce").new_page()
            page.goto(url + "?lang=en")
            page.wait_for_function(READY, timeout=60000)
            res = [upload(page, files[i]) for i in chunk]
            b.close()
        return res

    said = [None] * len(ids)
    with ThreadPoolExecutor(3) as ex:
        for k, res in enumerate(ex.map(part, [ids[k::3] for k in range(3)])):
            said[k::3] = res
    with sync_playwright() as p:
        b = launch(p)
        page = b.new_page()
        page.goto(url)
        names = page.evaluate("async () => Object.fromEntries((await import(document.querySelector('script[type=module]').src.replace('app.js', 'classes.js'))).CLASSES.map((c) => [c.name.en, c.id]))")
        b.close()
    srv.shutdown()
    d = pd.DataFrame({"image_id": ids, "label": t.loc[ids, "label"].to_numpy(), "split": t.loc[ids, "split"].to_numpy(), "answer": [names.get(s, s) for s in said]})
    d.to_csv(OUT / "originals_answers.csv", index=False)
    d["result"] = np.where(d["answer"] == d["label"], "right", np.where(d["answer"].isin(CLASSES), "wrong name", d["answer"]))
    count = lambda g: {"photos": len(g), **g["result"].value_counts().to_dict()}  # noqa: E731
    return {"all": count(d), "by_split": {k: count(g) for k, g in d.groupby("split")}, "by_class": {k: count(g) for k, g in d.groupby("label")}}


def update(args):
    """A visitor has an older version in the browser when a new one comes out: which version answers after each kind of visit?"""
    new, old = str(ROOT / "docs"), str(Path(args.old).resolve())
    photo = ROOT / "docs/samples/Bean_Halo_Blight.jpg"
    assert is_stamped(), "docs/ has changed: run python webapp_tools/stamp.py"

    class Site(Handler):
        root, late = old, 0                                     # late: how many more times the server hands out the old worker.js

        def __init__(self, *a, **k):
            super().__init__(*a, directory=self.root, **k)

        def send_head(self):
            del self.headers["If-Modified-Since"]               # file times say nothing about which version is newer here
            return super().send_head()

        def translate_path(self, path):
            if self.root == new and Site.late and "js/worker.js" in path:
                Site.late -= 1
                return str(Path(old) / "js/worker.js")
            return super().translate_path(path)

        def end_headers(self):
            self.send_header("Cache-Control", "max-age=600")    # as GitHub Pages
            super().end_headers()

    def settle(page):
        """Wait until the page has stopped loading itself again and is ready."""
        for _ in range(30):
            try:
                page.wait_for_timeout(1500)
                page.wait_for_function(READY, timeout=30000)
                v = page.evaluate("() => [document.documentElement.dataset.v ?? 'old', performance.timeOrigin]")
                page.wait_for_timeout(2500)
                if v == page.evaluate("() => [document.documentElement.dataset.v ?? 'old', performance.timeOrigin]"):
                    return v[0]
            except Error:                                       # the page went away while it was being asked
                continue
        raise RuntimeError("the page never settles")

    res, now = {}, re.search(r'data-v="(\w+)"', (ROOT / "docs/index.html").read_text())[1]
    for name in ("open again", "reload", "reload without cache", "reload without cache, server still sends an old file"):
        Site.root, Site.late = old, 0
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Site)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{srv.server_port}/"
        with sync_playwright() as p:
            b = launch(p)
            c = b.new_context()
            page = c.new_page()
            page.goto(url)
            settle(page)
            Site.root, Site.late = new, 2 if "old file" in name else 0
            if name == "open again":
                page.goto("about:blank")
                page.goto(url)
            elif name == "reload":
                page.reload()
            else:
                c.new_cdp_session(page).send("Page.reload", {"ignoreCache": True})
            version = settle(page)
            res[name] = {"new_version": version == now, "answer": upload(page, photo), "caches": page.evaluate("() => caches.keys()")}
            print(name, res[name], flush=True)
            b.close()
        srv.shutdown()
    return res


def app_files():
    skip = {".txt", ".nojekyll"}
    return [f for f in (ROOT / "docs").rglob("*") if f.is_file() and f.suffix not in skip and f.name not in skip and f.parent.name != "screens"]      # screens: only for the install window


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
    cpu = next((x.split(":")[1].strip() for x in Path("/proc/cpuinfo").read_text().splitlines() if x.startswith("model name")), platform.processor()) \
        if Path("/proc/cpuinfo").exists() else platform.processor()
    return {**res, "cpu": cpu, "browser": f"Chromium {version}", "model_ms_without_map": without, "model_ms_with_map": with_map,
            "model_start_ms_first_visit": float(np.median(starts)),
            "ready_ms_later_visit": float(np.median(again)), "renderer_peak_memory_MB": memory,
            "model_file_MB": raw["model/convnext_layercam.onnx"] / 1e6, "runtime_file_MB": raw["vendor/ort-wasm-simd-threaded.wasm"] / 1e6,
            "all_files_MB": sum(raw.values()) / 1e6}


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


def report(args):
    """Percentage, preview and download of the report, for all ten example photos in both languages."""
    srv, url = serve()
    res = {}
    digits = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")
    with sync_playwright() as p:
        b = launch(p)
        for lang in ("bn", "en"):
            page = b.new_context(viewport={"width": 390, "height": 780}, accept_downloads=True, reduced_motion="reduce").new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(url + f"?lang={lang}")
            page.wait_for_function(READY, timeout=60000)
            for photo in sorted((ROOT / "docs" / "samples").glob("*.jpg")):
                page.evaluate("() => { location.hash = '#check'; }")
                upload(page, photo)
                sure = int(re.search(r"\d+", page.inner_text(".sure").translate(digits)).group())
                right = page.evaluate(CHECK, "samples/" + photo.name)
                assert sure == min(99, round(100 * max(right[3:]))), (photo.name, sure)
                page.click("#preview")
                page.wait_for_selector("#report[open] canvas")
                pages = page.locator("#sheets canvas").count()
                with page.expect_download() as d:
                    page.click("#reportSave")
                pdf = Path(d.value.path()).read_bytes()
                assert pdf.startswith(b"%PDF") and pdf.count(b"/Type /Page ") == pages
                page.go_back()                                    # the phone's back button closes the preview only
                page.wait_for_selector("#report", state="hidden")
                assert page.evaluate("location.hash") == "#result" and page.is_visible("#side")
                res[f"{photo.stem} {lang}"] = {"sure": sure, "pages": pages, "file": d.value.suggested_filename, "KB": round(len(pdf) / 1000)}
            assert not errors, errors
        b.close()
    srv.shutdown()
    return res


def download(args):
    """Size of all files of the app as the live site sends them. GitHub Pages compresses the model and the runtime, too."""
    sent, plain = 0, 0
    for f in app_files():
        req = urllib.request.Request(args.url.rstrip("/") + "/" + f.relative_to(ROOT / "docs").as_posix(), headers={"Accept-Encoding": "gzip"})
        with urllib.request.urlopen(req) as res:
            data, packed = res.read(), res.headers.get("Content-Encoding") == "gzip"
        assert (gzip.decompress(data) if packed else data) == f.read_bytes(), f"{f.name}: the live site has another version"
        sent, plain = sent + len(data), plain + f.stat().st_size
    return {"url": args.url, "files": len(app_files()), "sent_MB": sent / 1e6, "unpacked_MB": plain / 1e6}


PHONES = {
    "iphone": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1",
    "android": "Mozilla/5.0 (Android 13; Mobile; rv:140.0) Gecko/140.0 Firefox/140.0",
    "computer": "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0",
    "inside": "Mozilla/5.0 (Linux; Android 13; K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/159.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/500.0;]",
}


def install(args):
    """Can the browser install the app; the button with a stand-in for the browser's offer; the steps by hand; hidden once installed.
    The browser's own install window cannot be driven from here."""
    srv, url = serve()
    manifest, res = json.loads((ROOT / "docs/manifest.webmanifest").read_text(encoding="utf-8")), {}
    for x in manifest["screenshots"] + manifest["icons"]:
        size = Image.open(ROOT / "docs" / x["src"]).size
        assert "x".join(map(str, size)) == x["sizes"] and max(size) <= 2.3 * min(size), x["src"]
    with sync_playwright() as p:
        with tempfile.TemporaryDirectory() as profile:           # a private window can never install, so this needs a normal profile
            exe = os.environ.get("CHROMIUM")
            c = p.chromium.launch_persistent_context(profile, **({"executable_path": exe} if exe else {}))
            c.add_init_script("addEventListener('beforeinstallprompt', () => { window.offered = true; });")
            page = c.new_page()
            page.goto(url)
            page.wait_for_function(READY, timeout=60000)
            page.mouse.click(5, 300)
            page.wait_for_timeout(3000)
            res["installability_errors"] = [e["errorId"] for e in c.new_cdp_session(page).send("Page.getInstallabilityErrors")["installabilityErrors"]]
            res["browser_offered_installing"] = page.evaluate("!!window.offered")
            c.close()
        assert not res["installability_errors"]
        b = launch(p)
        page = b.new_page()
        page.goto(url)
        page.wait_for_function(READY, timeout=60000)
        fake = """(answer) => { const e = new Event("beforeinstallprompt", { cancelable: true }); window.asked = (window.asked ?? 0);
          e.prompt = () => { window.asked++; }; e.userChoice = Promise.resolve({ outcome: answer }); dispatchEvent(e); return e.defaultPrevented; }"""
        for answer in ("dismissed", "accepted"):
            assert page.evaluate(fake, answer)
            page.click("#install")
            page.wait_for_timeout(200)
            res[f"after {answer}"] = {"asked": page.evaluate("window.asked"), "button": page.is_visible("#install"), "steps": page.is_visible("#howto")}
        assert res["after dismissed"] == {"asked": 1, "button": True, "steps": False} and res["after accepted"] == {"asked": 2, "button": False, "steps": False}
        for name, ua in PHONES.items():
            for lang in ("bn", "en"):
                page = b.new_context(user_agent=ua, viewport={"width": 390, "height": 780}).new_page()
                page.goto(url + f"?lang={lang}")
                page.click("#install")
                res[f"{name} {lang}"] = page.locator("#howtoSteps li").all_inner_texts()
                assert res[f"{name} {lang}"] == page.evaluate("([n, l]) => import(document.querySelector('script[type=module]').src.replace('app.js', 'text.js')).then((m) => m.TEXT[l].howto[n].map((x) => { const d = document.createElement('li'); d.innerHTML = x; return d.textContent; }))", [name, lang])
                page.click("#howtoClose")
                assert page.is_hidden("#howto")
        c = b.new_context()
        c.add_init_script("Object.defineProperty(navigator, 'standalone', { value: true });")                     # as on an iPhone home screen
        page = c.new_page()
        page.goto(url)
        page.wait_for_function(READY, timeout=60000)
        res["button_in_installed_app"] = page.is_visible("#install")
        assert not res["button_in_installed_app"]
        b.close()
    srv.shutdown()
    return res


def screens(args):
    """Phone screens for the paper (English, 3 pixels per CSS pixel): upload, result, advice and not recognised."""
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    srv, url = serve()
    with sync_playwright() as p:
        b = launch(p)
        page = b.new_context(viewport={"width": 300, "height": 700}, device_scale_factor=3, reduced_motion="reduce").new_page()
        page.goto(url + "?lang=en")
        page.wait_for_function(READY, timeout=60000)
        page.wait_for_timeout(500)
        page.screenshot(path=out / "upload.png")

        def show(name, photo, top, gap=0):
            page.evaluate("() => { location.hash = '#check'; }")
            page.set_input_files("#gallery", photo)
            page.wait_for_selector("#side:not([hidden])")
            page.wait_for_timeout(1500)
            page.evaluate("([q, gap]) => scrollTo(0, document.querySelector(q).getBoundingClientRect().top + scrollY - gap)", [top, gap])
            page.wait_for_timeout(300)
            page.screenshot(path=out / f"{name}.png")
            return page.inner_text(".verdict").split("\n")

        res = {"result": show("result", args.photo, "#page-result"), "advice": show("advice", args.photo, "#facts", 10),
               "unknown": show("unknown", args.unknown, "#page-result")}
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
    s.add_argument("table")
    k = sub.add_parser("labelled")
    k.add_argument("table")
    g = sub.add_parser("originals")
    g.add_argument("manifest")
    g.add_argument("photos", nargs="+", help="folders with the original files")
    g.add_argument("--every", type=int, default=1)
    u = sub.add_parser("update")
    u.add_argument("old")
    v = sub.add_parser("speed")
    v.add_argument("--runs", type=int, default=100)
    w = sub.add_parser("download")
    w.add_argument("url")
    sub.add_parser("offline")
    sub.add_parser("report")
    sub.add_parser("install")
    c = sub.add_parser("screens")
    c.add_argument("out")
    c.add_argument("photo", help="photo for the result and advice screens")
    c.add_argument("unknown", help="photo for the screen \"not recognised\"")
    args = ap.parse_args()
    OUT.mkdir(exist_ok=True)
    res = {"accuracy": accuracy, "scope": scope, "labelled": labelled, "originals": originals, "update": update, "speed": speed, "offline": offline, "download": download, "report": report, "install": install, "screens": screens}[args.what](args)
    if args.what != "screens":
        (OUT / f"{args.what}.json").write_text(json.dumps(res, indent=1) + "\n")
    print(json.dumps(res, indent=1))


if __name__ == "__main__":
    main()
