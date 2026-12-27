"""Confidence threshold of the app: 5th percentile of the top probability on the validation images.

    python webapp_tools/threshold.py predictions_val.csv      # MobileNetV3-L, seed 42, from the training notebook
"""
import sys

import pandas as pd

v = pd.read_csv(sys.argv[1])
q = v["confidence"].quantile(0.05)
print(f"{len(v)} validation images, 5th percentile {q:.4f}, used in the app (docs/js/classes.js): {round(q, 2)}")
