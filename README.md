# GreenCharge Scout

**Mobile-first web app + backend** that uses environmental sensor data from distributed ESP32 “Scout” devices to guide e-scooter charging toward the **cleanest available renewable energy** in real time. The system is interactive, actionable, and gamified.

---

## What It Does

Answers in real time: **“Where and when should I charge my scooter for the cleanest energy given my constraints?”**

- **Input:** Current battery %, required ready-by time, location (auto or manual), optional max charging time.
- **Output:** Best charging location, time to full, Clean Energy Availability Score, recommended window, estimated charge gained, confidence.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React, TypeScript, Vite, Leaflet (OpenStreetMap) |
| Backend | Java 17, Spring Boot 3.2 |
| Database | H2 in-memory (dev); switch to PostgreSQL/TimescaleDB for production |
| Models | Python (clean score, charging estimate, optional next-hour predictor) |

---

## How to Run (FREE, No Hardware Required)

The app runs with **dummy Scout data** so you can use it immediately without any ESP32 devices.

### 1. Backend (Java)

**Requirements:** JDK 17+ (Maven is optional — the project includes a Maven Wrapper).

```bash
cd backend
chmod +x mvnw    # only needed once, to make the script executable
./mvnw spring-boot:run
```

The first run will download Maven and the wrapper (requires internet). If you have Maven installed, you can instead run `mvn spring-boot:run`.

- API: **http://localhost:8080**
- Dummy locations are seeded on startup (Price Center, Warren Mall, Geisel, RIMAC, etc.).

### 2. Frontend (React)

**Requirements:** Node.js 18+, npm.

```bash
cd frontend
npm install
npm run dev
```

- App: **http://localhost:5173**
- Vite proxies `/api` to the backend, so no CORS setup needed for local dev.

### 3. Open the App

1. Open **http://localhost:5173** in your browser (mobile or desktop).
2. Use the bottom nav: **Map**, **Charge**, **Outlet**, **Heatmap**, **Fleet**, **Impact**.
3. On **Charge** (Smart Charging Optimizer): enter battery %, need-by time, optional location and max minutes → tap **Find Green Charging**.
4. Results show best location, time to full, clean energy %, recommended window, estimated charge gained, and **Start Navigation**.

---

## Connecting Real Hardware (ESP32 Scouts)

### Scout payload (HTTP POST)

Send JSON to the backend ingestion endpoint. Use **HTTPS** in production.

**Endpoint:** `POST http://<BACKEND_HOST>:8080/api/scout/ingest`

**Required schema:**

```json
{
  "device_id": "SCOUT_01",
  "location_id": "price_center_outlet_3",
  "timestamp": "2025-02-27T12:00:00Z",
  "mean_wind_mps": 2.5,
  "wind_std": 0.4,
  "mean_lux": 45000,
  "temp_c": 22.5,
  "humidity": 55,
  "solar_score": 0.72,
  "wind_score": 0.45,
  "confidence": 0.9
}
```

- `solar_score`, `wind_score`, `confidence`: 0–1.
- `timestamp`: ISO 8601 (e.g. `2025-02-27T12:00:00Z`).

### ESP32 example (pseudo)

1. Read sensors (light, wind, temp, humidity).
2. Optionally run a small **TinyML** model on-device to output `solar_score` / `wind_score` (or send raw values and compute on server).
3. Every aggregation window (e.g. 5 min), build the JSON above and:
   - **HTTP:** `POST` to `http://<server>:8080/api/scout/ingest` with `Content-Type: application/json`.
4. Backend stores the reading and updates location stats; the map and optimizer use this data immediately.

### Registering a new location

- Use a **location_id** that matches your campus (e.g. `warren_mall_north`). The first time a Scout posts that `location_id`, the backend creates stats for it; display name is derived from the id. For custom names and coordinates, you can extend the backend to read a location registry (DB or config).

### Smart outlet behavior

- Outlets marked “smart” only show **Ready to charge** when `solar_score` or `wind_score` is above the configured thresholds. Set `smart-outlet.override-for-demo: true` in `application.yml` to always show “Ready” for testing without hardware.

---

## Main Screens

1. **Map Dashboard** — Campus map, heatmap of clean score, outlet pins (green / yellow / red), “Charge My Scooter” button, Solar / Wind / Hybrid toggle.
2. **Smart Charging Optimizer** — Inputs: battery %, need-by, location, max charge time. Output: best green spot, time to full, clean %, window, charge gained, confidence, **Start Navigation**.
3. **Smart Green Outlet Status** — Per smart outlet: status (Waiting / Ready / Charging), next window, **Notify me**, **View live energy**.
4. **Campus Heatmap Analytics** — Heatmap, top solar/wind/hybrid rankings.
5. **Overnight Fleet Planner** — Best overnight charging hub, sort by fleet size / uptime / ROI.
6. **User Impact & Gamification** — Clean energy %, Green Points, streak, CO₂ saved, leaderboard.

---

## Backend API Summary

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/scout/ingest` | Ingest Scout JSON (ESP32). |
| GET | `/api/locations` | All locations with clean scores. |
| POST | `/api/optimize` | Body: `currentBatteryPct`, `maxChargeMinutes`, `lat`, `lng`, etc. Returns best location and charging estimate. |
| GET | `/api/smart-outlet/{id}` | Smart outlet status. |
| POST | `/api/smart-outlet/{id}/notify` | Register “Notify me”. |
| GET | `/api/rankings/solar`, `/wind`, `/hybrid` | Top locations. |
| GET | `/api/fleet/best-hub` | Best overnight hubs. |
| GET | `/api/user/{id}/profile` | User profile (impact, points). |
| POST | `/api/user/{id}/session` | Record charging session. |
| GET | `/api/leaderboard` | Leaderboard. |

---

## Python Models

Models (clean score formula, charging estimate, optional next-hour predictor) live in **`models/`** and are documented in **`models/README.md`**. They are used for:

- Training and validating the clean score and charging logic.
- Optional next-hour clean score prediction (saved model in `models/artifacts/`).
- Exporting config (e.g. `charging_config.json`) so backend and firmware stay aligned.

Run:

```bash
cd models
pip install -r requirements.txt
python train.py
```

---

## Configuration (Backend)

- **`application.yml`**: DB (H2/PostgreSQL), `scooter.*` (capacity, charger power, efficiency), `smart-outlet.*` (thresholds, `override-for-demo`).
- **CORS:** Allowed origins include `http://localhost:5173` and `http://localhost:3000`.

---

## Success Criteria

The system demonstrates that **Scout environmental intelligence** directly influences real charging behavior and maximizes clean energy usage: users see where and when to charge for the greenest outcome, with clear scores, windows, and navigation.

---

## License

Use and modify as needed for your project.
