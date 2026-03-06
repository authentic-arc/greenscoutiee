"""
Predictive next-hour clean score (optional).
Simple model: recent history + time-of-day feature -> next hour clean score.
Train on historical Scout readings; serve as REST or export for backend.
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from datetime import datetime, timedelta


def make_features(df: pd.DataFrame, now: datetime) -> np.ndarray:
    """
    df columns: solar_score, wind_score, mean_wind_mps, wind_std, confidence, timestamp
    """
    hour = now.hour
    minute = now.minute
    # Time features
    t = hour + minute / 60
    sin_t = np.sin(2 * np.pi * t / 24)
    cos_t = np.cos(2 * np.pi * t / 24)
    # Latest reading stats (if we have history)
    if len(df) > 0:
        last = df.iloc[-1]
        solar = last.get("solar_score", 0.5)
        wind = last.get("wind_score", 0.5)
        conf = last.get("confidence", 0.8)
    else:
        solar, wind, conf = 0.5, 0.5, 0.8
    return np.array([[sin_t, cos_t, solar, wind, conf]])


def train_dummy_model() -> RandomForestRegressor:
    """Train on synthetic data for demo."""
    np.random.seed(42)
    n = 500
    hour = np.random.randint(0, 24, n)
    solar = 0.3 + 0.5 * np.sin(2 * np.pi * (hour - 6) / 24) + 0.2 * np.random.randn(n)
    wind = 0.4 + 0.2 * np.random.randn(n)
    solar = np.clip(solar, 0, 1)
    wind = np.clip(wind, 0, 1)
    # Next hour clean = max(solar_next, wind) with simple shift
    solar_next = np.roll(solar, -1) + 0.05 * np.random.randn(n)
    solar_next = np.clip(solar_next, 0, 1)
    y = np.maximum(solar_next, wind) * 100

    sin_t = np.sin(2 * np.pi * hour / 24)
    cos_t = np.cos(2 * np.pi * hour / 24)
    X = np.column_stack([sin_t, cos_t, solar, wind, np.full(n, 0.9)])

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    model = RandomForestRegressor(n_estimators=50, max_depth=6, random_state=42)
    model.fit(X_train, y_train)
    return model


def predict_next_hour_clean_score(
    model: RandomForestRegressor,
    recent_df: pd.DataFrame,
    now: datetime,
) -> float:
    X = make_features(recent_df, now)
    return float(np.clip(model.predict(X)[0], 0, 100))


if __name__ == "__main__":
    model = train_dummy_model()
    now = datetime.utcnow()
    dummy_df = pd.DataFrame([{"solar_score": 0.7, "wind_score": 0.4, "confidence": 0.9}])
    pred = predict_next_hour_clean_score(model, dummy_df, now)
    print(f"Next hour clean score (demo): {pred:.1f}")
