"""Confidence limits of the app: for each class, the 5th percentile of the top probability of the validation images that the
model puts into the class.

    python webapp_tools/threshold.py predictions_val.csv      # MobileNetV3-L, seed 42, from the training notebook

Checks that docs/js/classes.js holds the same numbers.
"""
import re
import sys
from pathlib import Path

import pandas as pd

v = pd.read_csv(sys.argv[1])
limit = v.groupby("pred_label")["confidence"].quantile(0.05).round(3)
text = (Path(__file__).resolve().parents[1] / "docs/js/classes.js").read_text(encoding="utf-8")
app = {k: float(x) for k, x in re.findall(r'id: "(\w+)".*?limit: ([\d.]+)', text)}
print(pd.DataFrame({"validation images": v.groupby("pred_label").size(), "limit": limit, "in the app": pd.Series(app)}))
if limit.to_dict() != app:
    sys.exit("docs/js/classes.js holds other limits")
