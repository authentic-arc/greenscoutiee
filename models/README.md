# GreenCharge Scout — Models (Python)

This folder contains the **Python models** used for training, validation, and optional prediction. The production scoring logic is also implemented in the Java backend for low latency; these scripts are for offline training, tuning, and export.

## Contents

| File | Purpose |
|------|--------|
| `clean_score.py` | Clean energy availability score (0–100): formula with time-of-day, freshness decay, turbulence penalty. |
| `charging_estimate.py` | Charging time and estimated charge gained given battery %, target %, and optional max window. |
| `predict_next_hour.py` | Optional next-hour clean score predictor (RandomForest on synthetic/demo data). |
| `train.py` | Runs all models, validates, and exports artifacts (configs, sample outputs, saved predictor). |
| `requirements.txt` | Python dependencies. |

## Setup

```bash
cd models
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

## Running

- **Validate clean score and charging, export configs and optional saved model:**
  ```bash
  python train.py
  ```
  Outputs go to `models/artifacts/` (e.g. `charging_config.json`, `clean_score_sample.json`, `next_hour_clean.joblib` if joblib is installed).

- **Clean score only (single reading):**
  ```bash
  python clean_score.py
  ```

- **Charging estimate only:**
  ```bash
  python charging_estimate.py
  ```

- **Next-hour prediction (demo):**
  ```bash
  python predict_next_hour.py
  ```

## Clean Score Formula

- `base = max(solar_score, wind_score)` with time-of-day weighting (solar boosted 9–16).
- Turbulence penalty: `wind_std / mean_wind_mps` reduces wind contribution.
- Data freshness decay over ~2 hours.
- Multiplied by device confidence; result normalized to 0–100.

## Charging Model

- `energy_needed_Wh = (target% − current%) × battery_capacity_Wh / 100`
- `time_min = energy_needed / (charger_power_W × efficiency) × 60`
- Estimated charge gained in a fixed window = min(charge possible in window, target − current).

Default config (aligned with backend): 250 Wh capacity, 100 W charger, 0.9 efficiency.

## Hardware / ESP32

The **TinyML** (e.g. TensorFlow Lite) models that run *on* the ESP32 Scout devices are not in this repo; they would live in a separate firmware repo. This Python folder is for:

- Training or validating **server-side** models (e.g. next-hour predictor).
- Defining and exporting **parameters** (clean score formula constants, scooter config) so the backend and firmware stay in sync.
- Reproducible experiments and future multi-Scout spatial interpolation or anomaly detection.

To connect real hardware: send Scout JSON from ESP32 to the backend `POST /api/scout/ingest`; see the main project README for the payload schema and how to run the app.
