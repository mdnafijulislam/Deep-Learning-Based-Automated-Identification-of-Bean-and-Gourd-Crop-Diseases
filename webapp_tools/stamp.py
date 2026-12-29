"""Give every file of the app the same version, so that a browser can never mix an old file with a new one.

    python webapp_tools/stamp.py            after every change in docs/
    python webapp_tools/stamp.py --check    says whether docs/ is stamped

The version is a hash of the app's files. It stands behind every address inside the app (js/app.js?v=...), in the page, in
app.js and in worker.js, which compare it with each other when they start. docs/sw.js also gets the SHA-256 of every file it
stores, and stores nothing when one of them differs.
"""
import hashlib
import re
import sys
from pathlib import Path

DOCS = Path(__file__).resolve().parent.parent / "docs"
STAMPED = ["index.html", *(f"js/{n}.js" for n in ("app", "classes", "text", "image", "decide", "leaf", "report", "worker"))]
VERSIONED = ["app.css", *STAMPED[1:], "model/model.json", "vendor/ort.wasm.min.mjs"]                     # asked for with ?v=
PLAIN = ["manifest.webmanifest", "vendor/ort-wasm-simd-threaded.mjs", "icons/icon-192.png", "icons/leaf.webp"]             # asked for as they are
MARK = re.compile(r'(\?v=|data-v="|const VERSION = ")[0-9a-f@]*(?=")')


def stamped() -> dict[str, str]:
    """The text of every stamped file, sw.js included, as it should be."""
    plain = PLAIN + sorted(str(p.relative_to(DOCS)) for d in ("fonts", "samples") for p in (DOCS / d).iterdir() if p.suffix in (".woff2", ".jpg"))
    bare = {f: MARK.sub(r"\1@", (DOCS / f).read_text(encoding="utf-8")) for f in [*STAMPED, "sw.js"]}
    bare["sw.js"] = re.sub(r"const FILES = \{.*?\};", "const FILES = {};", bare["sw.js"], flags=re.S)
    data = {f: bare[f].encode() if f in bare else (DOCS / f).read_bytes() for f in sorted({*bare, *VERSIONED, *plain})}
    version = hashlib.sha256(b"".join(f.encode() + hashlib.sha256(b).digest() for f, b in data.items())).hexdigest()[:12]
    out = {f: MARK.sub(rf"\g<1>{version}", s) for f, s in bare.items()}
    sums = {f: hashlib.sha256(out[f].encode() if f in out else data[f]).hexdigest() for f in data}
    files = {"./": sums["index.html"], **{f"{f}?v={version}": sums[f] for f in VERSIONED}, **{f: sums[f] for f in plain}}
    out["sw.js"] = out["sw.js"].replace("const FILES = {};", "const FILES = {\n" + "".join(f'  "{f}": "{s}",\n' for f, s in files.items()) + "};")
    return out


def is_stamped() -> bool:
    return all((DOCS / f).read_text(encoding="utf-8") == s for f, s in stamped().items())


if __name__ == "__main__":
    if "--check" in sys.argv:
        sys.exit(0 if is_stamped() else "docs/ has changed: run python webapp_tools/stamp.py")
    for name, text in stamped().items():
        (DOCS / name).write_text(text, encoding="utf-8")
    print(re.search(r'const VERSION = "(\w+)"', (DOCS / "sw.js").read_text())[1])
