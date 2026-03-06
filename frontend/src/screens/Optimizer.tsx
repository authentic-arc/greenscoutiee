import { useState, useEffect, useMemo } from 'react';
import { api, isDemoMode } from '../api';
import { CURRENT_LOCATION_OPTIONS, haversineKm, minutesToFullFromBattery } from '../mockData';
import { useAuth } from '../context/AuthContext';
import { BackButton } from '../components/BackButton';
import { HomeButton } from '../components/HomeButton';
import type { OptimizerResponse, LocationDto, EnergyPreference } from '../types';

function mapsUrl(lat: number, lng: number) {
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

function sortByDistance(locs: LocationDto[], fromLat: number, fromLng: number): LocationDto[] {
  return [...locs].sort((a, b) => haversineKm(fromLat, fromLng, a.lat, a.lng) - haversineKm(fromLat, fromLng, b.lat, b.lng));
}

export default function Optimizer() {
  const { username } = useAuth();
  const userId = username ?? 'user-demo';
  const [battery, setBattery] = useState(35);
  const [needBy, setNeedBy] = useState('18:00');
  const [maxMinutes, setMaxMinutes] = useState<number | ''>(120);
  const [currentPlaceId, setCurrentPlaceId] = useState<string>('');
  const [energyPreference, setEnergyPreference] = useState<EnergyPreference>('hybrid');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<OptimizerResponse[]>([]);
  const [error, setError] = useState('');
  const [solar, setSolar] = useState<LocationDto[]>([]);
  const [wind, setWind] = useState<LocationDto[]>([]);
  const [hybrid, setHybrid] = useState<LocationDto[]>([]);

  useEffect(() => {
    api.topSolar(3).then(setSolar);
    api.topWind(3).then(setWind);
    api.topHybrid(3).then(setHybrid);
  }, []);

  const userCoords = useMemo(() => {
    const opt = currentPlaceId ? CURRENT_LOCATION_OPTIONS.find((o) => o.locationId === currentPlaceId) : null;
    return opt ? { lat: opt.lat, lng: opt.lng } : { lat: 32.881, lng: -117.238 };
  }, [currentPlaceId]);

  const sortedSolar = useMemo(() => sortByDistance(solar, userCoords.lat, userCoords.lng), [solar, userCoords.lat, userCoords.lng]);
  const sortedWind = useMemo(() => sortByDistance(wind, userCoords.lat, userCoords.lng), [wind, userCoords.lat, userCoords.lng]);
  const sortedHybrid = useMemo(() => sortByDistance(hybrid, userCoords.lat, userCoords.lng), [hybrid, userCoords.lat, userCoords.lng]);

  const minutesToFull = minutesToFullFromBattery(Number.isFinite(battery) && battery >= 0 && battery <= 100 ? battery : 35);

  const findGreen = async () => {
    setError('');
    setResults([]);
    if (!currentPlaceId) {
      setError('Select your current location to get EV and SPIN charging recommendations within a 10-minute walk.');
      return;
    }
    setLoading(true);
    const selectedOption = CURRENT_LOCATION_OPTIONS.find((o) => o.locationId === currentPlaceId);
    try {
      const batteryPct = Number.isFinite(battery) && battery >= 0 && battery <= 100 ? battery : 35;
      const list = await api.optimize({
        currentBatteryPct: batteryPct,
        targetBatteryPct: 100,
        maxChargeMinutes: maxMinutes === '' ? undefined : Number(maxMinutes),
        lat: selectedOption?.lat,
        lng: selectedOption?.lng,
        maxDistanceKm: (10 / 60) * 5,
        preferredLocationId: currentPlaceId,
        energyPreference,
      });
      setResults(list);
      const first = list[0];
      if (first?.locationId && first.locationId !== '_none') {
        await api.recordSession(userId, first.locationId, first.cleanEnergyAvailability, first.estimatedChargeGainedPct);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  const validResults = results.filter((r) => r.locationId && r.locationId !== '_none');

  return (
    <main className="page">
      <div className="screen-top-actions">
        <HomeButton />
        <BackButton />
      </div>
      <div className="page-header">
        <h1>Smart Charging Optimizer</h1>
        <p className="page-subtitle">EV and SPIN e-scooter charging stations (both use wind & solar). Within a 10-minute walk. Select where you are now.</p>
      </div>

      <div className="card card-form">
        <label className="label">Current battery %</label>
        <input
          type="number"
          min={0}
          max={100}
          value={battery}
          onChange={(e) => {
            const v = e.target.value;
            if (v === '') {
              setBattery(35);
              return;
            }
            const n = Number(v);
            if (!Number.isNaN(n)) setBattery(Math.min(100, Math.max(0, n)));
          }}
          className="input"
        />
      </div>
      <div className="card card-form">
        <label className="label">Need by time</label>
        <input type="time" value={needBy} onChange={(e) => setNeedBy(e.target.value)} className="input" />
      </div>
      <div className="card card-form">
        <label className="label">Current location (required)</label>
        <select value={currentPlaceId} onChange={(e) => setCurrentPlaceId(e.target.value)} className="input">
          <option value="">Select where you are now</option>
          {CURRENT_LOCATION_OPTIONS.map((o) => (
            <option key={o.locationId} value={o.locationId}>{o.displayName}</option>
          ))}
        </select>
      </div>
      <div className="card card-form">
        <label className="label">Energy preference</label>
        <select value={energyPreference} onChange={(e) => setEnergyPreference(e.target.value as EnergyPreference)} className="input">
          <option value="solar">☀️ Prefer solar</option>
          <option value="wind">🌬 Prefer wind</option>
          <option value="hybrid">🔀 Hybrid</option>
        </select>
      </div>
      <div className="card card-form">
        <label className="label">Max charge duration (minutes, optional)</label>
        <input type="number" min={0} placeholder="120" value={maxMinutes} onChange={(e) => setMaxMinutes(e.target.value === '' ? '' : Number(e.target.value))} className="input" />
      </div>

      <button type="button" className="btn-primary btn-find" onClick={findGreen} disabled={loading}>
        {loading ? 'Finding…' : 'Find Green Charging'}
      </button>

      {error && <p className="error-msg">{error}</p>}

      {validResults.length > 0 && (
        <>
          <p className="results-within">Nearest — EV & SPIN (wind/solar), best first</p>
          {validResults.map((result, idx) => (
            <div key={result.locationId} className="card card-result">
              <h2>Best green charging spot {idx === 0 ? 'right now' : `#${idx + 1}`}:</h2>
              <ul className="result-list">
                <li>📍 {result.locationName} {result.stationType === 'EV' ? '(EV charging station)' : result.stationType === 'SPIN' ? '(SPIN e-scooter charging station)' : ''}</li>
                <li>⏱ Time to reach full target: {Math.round(result.minutesToFull)} min</li>
                <li>☀️ Clean energy availability: {result.cleanEnergyAvailability.toFixed(0)}%</li>
                <li>⏳ Recommended charging window: {result.recommendedWindow}</li>
                <li>🔋 Estimated charge gained: +{result.estimatedChargeGainedPct.toFixed(1)}%</li>
                <li>🧠 Confidence: {result.confidence.toFixed(0)}%</li>
              </ul>
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${result.lat ?? 32.88},${result.lng ?? -117.23}`} target="_blank" rel="noopener noreferrer" className="nav-link-btn">
                <button type="button" className="btn-secondary">Start Navigation</button>
              </a>
            </div>
          ))}
          {isDemoMode() && <p className="demo-badge">Using demo data.</p>}
        </>
      )}

      <p className="scout-coverage" style={{ marginTop: 24 }}>
        Ranked closest → furthest from your current location. Select location above to update order.
      </p>
      <div className="optimizer-rank-grid">
        <div className="card">
          <h3 style={{ marginBottom: 10, fontSize: '1.05rem' }}>Top Solar Locations</h3>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {sortedSolar.slice(0, 3).map((l, i) => (
              <li key={l.locationId} style={{ padding: '10px 0', borderBottom: '1px solid var(--surface2)' }}>
                <div style={{ fontSize: '0.9rem', marginBottom: 4 }}>
                  <strong>{i + 1}.</strong>{' '}
                  <a href={mapsUrl(l.lat, l.lng)} target="_blank" rel="noopener noreferrer" className="location-link">{l.displayName}</a>
                </div>
                <ul className="result-list" style={{ margin: 0, paddingLeft: '1rem', fontSize: '0.85rem' }}>
                  <li>☀️ Greenness (solar): <strong>{l.solarScore.toFixed(0)}%</strong></li>
                  <li>⏱ Time to reach full target: <strong>{Math.round(minutesToFull)} min</strong></li>
                  <li>☀️ Clean energy availability: <strong>{l.cleanScore.toFixed(0)}%</strong></li>
                  <li>⏳ Recommended charging window: <strong>{l.bestWindow}</strong></li>
                  <li>🧠 Confidence: <strong>{l.confidence.toFixed(0)}%</strong></li>
                </ul>
              </li>
            ))}
          </ul>
        </div>
        <div className="card optimizer-hybrid-card">
          <h3 style={{ marginBottom: 10, fontSize: '1.05rem' }}>Best Hybrid Sites</h3>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {sortedHybrid.slice(0, 3).map((l, i) => (
              <li key={l.locationId} style={{ padding: '10px 0', borderBottom: '1px solid var(--surface2)' }}>
                <div style={{ fontSize: '0.9rem', marginBottom: 4 }}>
                  <strong>{i + 1}.</strong>{' '}
                  <a href={mapsUrl(l.lat, l.lng)} target="_blank" rel="noopener noreferrer" className="location-link">{l.displayName}</a>
                </div>
                <ul className="result-list" style={{ margin: 0, paddingLeft: '1rem', fontSize: '0.85rem' }}>
                  <li>🔀 Greenness (hybrid): <strong>{((l.solarScore + l.windScore) / 2).toFixed(0)}%</strong></li>
                  <li>⏱ Time to reach full target: <strong>{Math.round(minutesToFull)} min</strong></li>
                  <li>☀️ Clean energy availability: <strong>{l.cleanScore.toFixed(0)}%</strong></li>
                  <li>⏳ Recommended charging window: <strong>{l.bestWindow}</strong></li>
                  <li>🧠 Confidence: <strong>{l.confidence.toFixed(0)}%</strong></li>
                </ul>
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 10, fontSize: '1.05rem' }}>Top Wind Locations</h3>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {sortedWind.slice(0, 3).map((l, i) => (
              <li key={l.locationId} style={{ padding: '10px 0', borderBottom: '1px solid var(--surface2)' }}>
                <div style={{ fontSize: '0.9rem', marginBottom: 4 }}>
                  <strong>{i + 1}.</strong>{' '}
                  <a href={mapsUrl(l.lat, l.lng)} target="_blank" rel="noopener noreferrer" className="location-link">{l.displayName}</a>
                </div>
                <ul className="result-list" style={{ margin: 0, paddingLeft: '1rem', fontSize: '0.85rem' }}>
                  <li>🌬 Greenness (wind): <strong>{l.windScore.toFixed(0)}%</strong></li>
                  <li>⏱ Time to reach full target: <strong>{Math.round(minutesToFull)} min</strong></li>
                  <li>☀️ Clean energy availability: <strong>{l.cleanScore.toFixed(0)}%</strong></li>
                  <li>⏳ Recommended charging window: <strong>{l.bestWindow}</strong></li>
                  <li>🧠 Confidence: <strong>{l.confidence.toFixed(0)}%</strong></li>
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </div>

    </main>
  );
}
