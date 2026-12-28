"""Confidence limits of the app: for each class, the 5th percentile of the top probability of the validation photos that the
model puts into the class (rounded down to three decimals).

    python webapp_tools/threshold.py predictions.csv.gz      # run "final__convnext_tiny__...__seed42" of notebook 14

The validation photos are the paper's own and those of the three outside sets used in training. Checks that
docs/js/classes.js holds the same numbers.
"""
import re
import sys
from pathlib import Path

import numpy as np
import pandas as pd

v = pd.read_csv(sys.argv[1])
v = v[v["part"] == "val"]
limit = v.groupby("pred")["conf"].quantile(0.05).map(lambda x: np.floor(x * 1000) / 1000)
text = (Path(__file__).resolve().parents[1] / "docs/js/classes.js").read_text(encoding="utf-8")
app = {k: float(x) for k, x in re.findall(r'id: "(\w+)".*?limit: ([\d.]+)', text)}
print(pd.DataFrame({"validation photos": v.groupby("pred").size(), "limit": limit, "in the app": pd.Series(app)}))
if limit.to_dict() != app:
    sys.exit("docs/js/classes.js holds other limits")
