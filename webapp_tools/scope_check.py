"""First check of the app: does the photo show hyacinth bean or bottle gourd at all?

    python webapp_tools/scope_check.py best.pt photos.csv features.npy table.csv.gz

The ten-class model must choose one of its ten classes, so a leaf of another plant can get a confident wrong name. This script
trains one more output on the 768 numbers that the model has for each photo (before its last layer): a logistic regression,
bean or gourd against anything else. The model itself does not change.

photos.csv has the columns path, set, part. Sets "own" and "outside" are bean or gourd, all others are not. part "train" is
used for the fit, everything else only for the score. features.npy and table.csv.gz (columns set, split) come from notebook 15: the
same 768 numbers for all photos of the four outside sets, of which only those that the model was trained on are used for the fit. The photos (webapp_tools/results/scope_photos.csv, with file names):

    own       110 training photos per class of doi:10.17632/w63d7xnrj5 for the fit; its validation and test photos for the score
    outside   48 photos of the four outside sets of the study (score only)
    hasan2024, bg8, ewu2024    all their photos, from features.npy: training part for the fit, validation part for the score
    sirajganj2025              all its photos, from features.npy: score only
    leaves    Flavia, single leaves of 32 other plants on white (flavia.sourceforge.net); fit and score use different species
    cassava   sick and healthy cassava leaves in the field (TensorFlow Datasets "cassava", test part)
    nature    wild plants, one photo per species (iNaturalist 2021, validation part); fit and score use different species
    everyday  COCO val2017
    art, landscape, vegetables, greenery, text, people, animals
              Open Images V7 by its human-checked labels; validation part for the fit, test part for the score. Photos of the
              validation part labelled gourd, bean or pea were left out of the fit: they can show the two crops of the app

Writes scope_weights.json (used by export_onnx.py) and results/scope_check.json.
"""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import pandas as pd
import timm
import torch
from PIL import Image, ImageOps
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_predict

from leaf import close_up, find_plant

HERE = Path(__file__).resolve().parent
LIMIT, WRONG = 0.81, 0.01            # LIMIT as in docs/js/decide.js


def prepare(path) -> np.ndarray:
    """The steps of docs/js/leaf.js and image.js in Pillow."""
    im = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    turned, box = im.width > im.height, close_up(im, find_plant(im))
    im = im.crop(box) if box else im
    k = 768 / min(im.size)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    w, h = (min(im.width, 960), im.height) if turned else (im.width, min(im.height, 960))
    x, y = (im.width - w) // 2, (im.height - h) // 2
    im = im.crop((x, y, x + w, y + h)).resize((int(256 * w / min(w, h)), int(256 * h / min(w, h))), Image.BICUBIC)
    x, y = round((im.width - 224) / 2), round((im.height - 224) / 2)
    im = im.crop((x, y, x + 224, y + 224))
    return np.asarray(im.transpose(Image.ROTATE_90) if turned else im)


def features(checkpoint, paths):
    """Features before the last layer, scaled to length 1, and the ten probabilities."""
    ck = torch.load(checkpoint, map_location="cpu", weights_only=True)
    net = timm.create_model(ck["timm_name"], num_classes=10)
    net.load_state_dict(ck["state_dict"])
    net.eval()
    mean, std = (torch.tensor(ck["data_config"][k]).view(1, 3, 1, 1) for k in ("mean", "std"))
    f, p = [], []
    with torch.inference_mode(), ThreadPoolExecutor() as ex:
        for i in range(0, len(paths), 32):
            x = torch.from_numpy(np.stack(list(ex.map(prepare, paths[i:i + 32])))).permute(0, 3, 1, 2).float() / 255
            h = net.forward_head(net.forward_features((x - mean) / std), pre_logits=True)
            f.append(torch.nn.functional.normalize(h).numpy())
            p.append(net.head.fc(h).softmax(1).numpy())
    return np.concatenate(f), np.concatenate(p)


def main():
    t = pd.read_csv(sys.argv[2])
    x, p = features(sys.argv[1], list(t["path"]))
    e = pd.read_csv(sys.argv[4])                                # outside photos: features from notebook 15
    out = (e["set"] != "ours").to_numpy()
    f = torch.nn.functional.normalize(torch.from_numpy(np.load(sys.argv[3]).astype(np.float32))).numpy()
    ck = torch.load(sys.argv[1], map_location="cpu", weights_only=True)["state_dict"]
    z = np.load(sys.argv[3]).astype(np.float32) @ ck["head.fc.weight"].numpy().T + ck["head.fc.bias"].numpy()
    e = e[out].assign(path=lambda d: d["image_id"], part=lambda d: d["split"])[["path", "set", "part"]]
    x, p = np.concatenate([x, f[out]]), np.concatenate([p, torch.from_numpy(z[out]).softmax(1).numpy()])
    t = pd.concat([t, e], ignore_index=True)
    y, fit = t["set"].isin(["own", "outside", "hasan2024", "bg8", "ewu2024", "sirajganj2025"]).to_numpy(), (t["part"] == "train").to_numpy()
    make = lambda: LogisticRegression(C=30, class_weight="balanced", max_iter=5000)
    m = make().fit(x[fit], y[fit])
    # The limit: the lowest score at which 1 of 100 training photos without bean or gourd would get a name (scores from 10-fold
    # cross-validation). It is moved into the bias, so that the app can always ask for a score above 0.
    fold = cross_val_predict(make(), x[fit], y[fit], cv=StratifiedKFold(10, shuffle=True, random_state=0), method="decision_function")
    named = np.sort(fold[~y[fit] & (p[fit].max(1) >= LIMIT)])[::-1]
    allowed = int(WRONG * (~y[fit]).sum())
    m.intercept_ = m.intercept_ - (min(0.0, float(named[allowed])) if allowed < len(named) else 0.0)
    (HERE / "scope_weights.json").write_text(json.dumps({"weight": [round(float(v), 5) for v in m.coef_[0]], "bias": round(float(m.intercept_[0]), 5)}) + "\n")
    t["scope"], t["top"] = m.decision_function(x).round(3), p.max(1).round(4)
    t["bean_or_gourd"] = t["scope"] > 0
    t.assign(path=t["path"].map(lambda f: Path(f).name)).rename(columns={"path": "file"}).to_csv(HERE / "results/scope_photos.csv", index=False)
    res = {f"{s}, {part}": {"photos": len(g), "taken_for_bean_or_gourd": int(g["bean_or_gourd"].sum()),
                              "and_sure_enough_for_a_name": int((g["bean_or_gourd"] & (g["top"] >= LIMIT)).sum())} for (s, part), g in t.groupby(["set", "part"])}
    (HERE / "results/scope_check.json").write_text(json.dumps(res, indent=1) + "\n")
    print(json.dumps(res, indent=1))


if __name__ == "__main__":
    main()
