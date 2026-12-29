# AgroVision: deep learning-based identification of bean and gourd crop diseases

Checks a photo of a hyacinth bean (*Lablab purpureus*) or bottle gourd (*Lagenaria siceraria*) leaf, pod or fruit for
disease. The model runs inside the browser, so there is no server, photos stay on the device, and after the first visit
the app works without internet. Bangla and English (`?lang=en`).

The folder `docs/` is a complete static website: no build step. (GitHub Pages can only publish the main folder or `docs/`.)

* **Try it on a computer:** `python -m http.server 8000 --directory docs`, then open <http://localhost:8000>.
* **Publish it:** GitHub → Settings → Pages → Deploy from a branch → `main`, folder `/docs`.

| Path in `docs/` | What |
| --- | --- |
| `index.html`, `app.css`, `js/app.js`, `js/text.js` | Pages, style, behaviour, Bangla and English texts |
| `js/classes.js` | The ten classes with symptoms, remedies, prevention and their sources |
| `js/decide.js` | The rule for what the app says: a recognised class, “not recognised”, or “no bean or gourd found” |
| `js/report.js` | The report as a PDF file and as pages for the preview, made in the browser |
| `js/leaf.js` | Finds a leaf or fruit that is small on a plain surface and brings it closer |
| `js/image.js` | Photo preparation, the same steps as in training |
| `js/worker.js` | Loads and runs the model in the background |
| `model/` | ConvNeXt-T (notebook 15 of the training code, recipe `new_22k`, seed 42) with LayerCAM and the bean-or-gourd check as one ONNX file, and its details |
| `vendor/` | onnxruntime-web 1.31.1 (MIT) |
| `fonts/` | Anek Bangla (SIL Open Font License) |
| `sw.js` | Keeps the app for use without internet and stores only files that belong to one version |
| `screens/` | Pictures for the browser's install window (named in `manifest.webmanifest`); not part of the first download |

`webapp_tools/` holds the export of the model (`export_onnx.py`), the training of the bean-or-gourd check (`scope_check.py`) and the checks and
measurements in a real browser (`check_app.py`), with their results in `results/`. `small_plants.py` makes the photos for testing `js/leaf.js`.

**After every change in `docs/`** run `python webapp_tools/stamp.py`. It gives all files the same version, so that a browser can never
mix old files with new ones. `check_app.py update OLD_DOCS` tests this with a browser that still has an older version.

The training code is at <https://github.com/mdnafijulislam/bean-paper>. An earlier Flask version of this app, with another
model, is in the history of this repository (commit `50352a6`).
