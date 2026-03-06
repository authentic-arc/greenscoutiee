"""
Clean Energy Availability Score (0-100).
Used for training/validation; production logic is also in Spring Boot.
Formula: clean_score = max(solar_score, wind_score) with:
  - time-of-day weighting (solar peaks midday)
  - data freshness decay
  - turbulence penalty (wind_std / mean_wind)
"""

import numpy as np
from datetime import datetime, timezone


def time_of_day_weight(t: datetime) -> float:
    hour = t.hour
    if 9 <= hour <= 16:
        return 1.2
    if 7 <= hour <= 18:
        return 1.0
    return 0.7


def compute_clean_score(
    solar_score: float,
    wind_score: float,
    wind_std: float,
    mean_wind_mps: float,
    confidence: float,
    reading_time: datetime,
    now: datetime,
    freshness_decay_hours: float = 2.0,
    turbulence_factor: float = 0.15,
) -> float:
    """
    Compute clean energy availability score 0-100.
    """
    base = max(solar_score, wind_score)
    tod = time_of_day_weight(reading_time)
    solar_adj = solar_score * tod
    base = max(solar_adj, wind_score)

    turbulence_penalty = 0.0
    if mean_wind_mps > 0.1:
        ratio = wind_std / mean_wind_mps
        turbulence_penalty = min(1.0, ratio * turbulence_factor)
    base = base * (1 - turbulence_penalty)

    age_hours = (now - reading_time).total_seconds() / 3600
    freshness = max(0.0, 1 - age_hours / freshness_decay_hours)
    base = base * freshness * (0.5 + 0.5 * confidence)

    return float(np.clip(base * 100, 0, 100))


def batch_clean_scores(
    solar: np.ndarray,
    wind: np.ndarray,
    wind_std: np.ndarray,
    mean_wind: np.ndarray,
    confidence: np.ndarray,
    reading_times: np.ndarray,
    now: datetime,
) -> np.ndarray:
    """Vectorized clean score for many readings."""
    base = np.maximum(solar, wind)
    # Simplified: no per-row datetime for toy batch; use mean tod
    tod = 1.0
    solar_adj = solar * tod
    base = np.maximum(solar_adj, wind)

    turb = np.where(mean_wind > 0.1, np.minimum(1.0, wind_std / mean_wind * 0.15), 0.0)
    base = base * (1 - turb)

    # Assume freshness 1 for batch (or pass ages)
    base = base * (0.5 + 0.5 * confidence)
    return np.clip(base * 100, 0, 100).astype(float)


if __name__ == "__main__":
    now = datetime.now(timezone.utc)
    reading = now  # same time
    s = compute_clean_score(0.7, 0.4, 0.5, 2.0, 0.9, reading, now)
    print(f"Clean score example: {s:.1f}")
