"""
Train and export models for GreenCharge Scout.
Run: python train.py
"""

import json
from pathlib import Path

from clean_score import compute_clean_score, batch_clean_scores
from charging_estimate import estimate_charging, ScooterConfig
from predict_next_hour import train_dummy_model, predict_next_hour_clean_score

import numpy as np
import pandas as pd
from datetime import datetime, timezone


def main():
    out_dir = Path(__file__).resolve().parent / "artifacts"
    out_dir.mkdir(exist_ok=True)

    # 1) Clean score: validate on sample
    now = datetime.now(timezone.utc)
    reading = now
    sample = compute_clean_score(0.72, 0.45, 0.3, 2.0, 0.9, reading, now)
    with open(out_dir / "clean_score_sample.json", "w") as f:
        json.dump({"sample_clean_score": round(sample, 2), "formula": "max(solar,wind)*tod*freshness*confidence"}, f)
    print(f"Clean score sample: {sample:.2f} -> saved to artifacts/clean_score_sample.json")

    # 2) Charging: export default config for backend alignment
    cfg = ScooterConfig()
    mins, gained, _ = estimate_charging(35, 100, 120, cfg)
    config_export = {
        "battery_capacity_wh": cfg.battery_capacity_wh,
        "charger_power_w": cfg.charger_power_w,
        "charging_efficiency": cfg.charging_efficiency,
        "example_35_to_100_120min": {"minutes_to_full": round(mins, 1), "charge_gained_pct": round(gained, 1)},
    }
    with open(out_dir / "charging_config.json", "w") as f:
        json.dump(config_export, f, indent=2)
    print("Charging config and example -> artifacts/charging_config.json")

    # 3) Next-hour predictor: train and save
    model = train_dummy_model()
    try:
        import joblib
        joblib.dump(model, out_dir / "next_hour_clean.joblib")
        print("Next-hour model -> artifacts/next_hour_clean.joblib")
    except ImportError:
        print("Install joblib to save model: pip install joblib")

    print("Done. See README.md in models/ for usage.")


if __name__ == "__main__":
    main()
