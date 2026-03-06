import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import type { LocationDto } from '../types';

const SCREENS = [
  { path: '/map', label: 'Map & Heatmap', icon: '🗺️', desc: 'Campus map + heatmap analytics' },
  { path: '/optimizer', label: 'Smart Charging Optimizer', icon: '🔋', desc: 'EV & SPIN charging (10 min walk)' },
  { path: '/outlet', label: 'Smart Green Outlet Planner', icon: '🔌', desc: 'Outlet status & live energy' },
  { path: '/fleet', label: 'Overnight Fleet Planner', icon: '🏢', desc: 'Best overnight hub' },
  { path: '/impact', label: 'LEADERBOARD AND POINTS', icon: '🌱', desc: 'Points, streak, leaderboard' },
];

function formatParkTime(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', second: '2-digit' });
}

export default function Home() {
  const { username } = useAuth();
  const userId = username ?? 'user-demo';
  const [locations, setLocations] = useState<LocationDto[]>([]);
  const [parkLocationId, setParkLocationId] = useState<string>('');
  const [parkedAt, setParkedAt] = useState<number | null>(null);
  const [unparking, setUnparking] = useState(false);
  const [lastParkPoints, setLastParkPoints] = useState<number | null>(null);

  useEffect(() => {
    api.getLocations().then(setLocations);
  }, []);

  const handlePark = () => {
    if (!parkLocationId) return;
    setParkedAt(Date.now());
    setLastParkPoints(null);
  };

  const handleUnpark = async () => {
    if (parkedAt == null || !parkLocationId) return;
    const loc = locations.find((l) => l.locationId === parkLocationId);
    if (!loc) return;
    setUnparking(true);
    try {
      const durationMinutes = (Date.now() - parkedAt) / 60_000;
      const durationFactor = durationMinutes / 60;
      await api.recordSession(userId, loc.locationId, loc.cleanScore, durationFactor);
      const points = Math.max(1, Math.round(loc.cleanScore * durationFactor));
      setLastParkPoints(points);
      setParkedAt(null);
    } finally {
      setUnparking(false);
    }
  };

  const selectedLocation = locations.find((l) => l.locationId === parkLocationId);
  const isParked = parkedAt != null && parkLocationId;

  return (
    <main className="home-page">
      <div className="home-header">
        <h1>GreenCharge Scout</h1>
        <p>Choose where to go</p>
      </div>

      <div className="home-park-card">
        <label className="label">Park here — points when you unpark (based on location + time)</label>
        <div className="home-park-row">
          <select
            value={parkLocationId}
            onChange={(e) => { setParkLocationId(e.target.value); setLastParkPoints(null); }}
            className="input home-park-select"
            aria-label="Select parking location"
            disabled={isParked}
          >
            <option value="">Select location…</option>
            {locations.map((l) => (
              <option key={l.locationId} value={l.locationId}>
                {l.displayName} ({Math.round(l.cleanScore)}% green)
              </option>
            ))}
          </select>
          {!isParked ? (
            <button
              type="button"
              className="btn-primary home-park-btn"
              onClick={handlePark}
              disabled={!parkLocationId}
            >
              Park
            </button>
          ) : (
            <button
              type="button"
              className="btn-secondary home-park-btn"
              onClick={handleUnpark}
              disabled={unparking}
            >
              {unparking ? 'Unparking…' : 'Unpark'}
            </button>
          )}
        </div>
        {isParked && (
          <p className="home-park-time">Parked at <strong>{formatParkTime(parkedAt)}</strong></p>
        )}
        {lastParkPoints !== null && (
          <p className="home-park-result">Unparked! +<strong>{lastParkPoints}</strong> points (location × time)</p>
        )}
      </div>

      <div className="home-grid">
        {SCREENS.map((s) => (
          <Link
            key={s.path}
            to={s.path}
            className={`home-card ${s.path === '/impact' ? 'home-card-wide' : ''}`}
          >
            <span className="home-card-icon">{s.icon}</span>
            <h2>{s.label}</h2>
            <p>{s.desc}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
