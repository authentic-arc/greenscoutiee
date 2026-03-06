import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { BackButton } from '../components/BackButton';
import { HomeButton } from '../components/HomeButton';
import { CURRENT_LOCATION_OPTIONS, haversineKm } from '../mockData';
import type { FleetHubDto, LocationDto } from '../types';

/** SCREEN 5 — OVERNIGHT FLEET PLANNER. Best overnight charging hub by fleet size and location. Top 3; links to Notify me page. */
export default function FleetPlanner() {
  const [hubs, setHubs] = useState<FleetHubDto[]>([]);
  const [locations, setLocations] = useState<LocationDto[]>([]);
  const [currentPlaceId, setCurrentPlaceId] = useState<string>(() => CURRENT_LOCATION_OPTIONS[0]?.locationId ?? '');

  useEffect(() => {
    api.bestFleetHub(15).then(setHubs);
    api.getLocations().then(setLocations);
  }, []);

  const userCoords = useMemo(() => {
    const opt = currentPlaceId ? CURRENT_LOCATION_OPTIONS.find((o) => o.locationId === currentPlaceId) : null;
    return opt ? { lat: opt.lat, lng: opt.lng } : { lat: 32.881, lng: -117.238 };
  }, [currentPlaceId]);

  const top3 = useMemo(() => {
    const withDistance = hubs.map((hub) => {
      const loc = locations.find((l) => l.locationId === hub.locationId);
      const km = loc ? haversineKm(userCoords.lat, userCoords.lng, loc.lat, loc.lng) : 999;
      return { hub, km };
    });
    return withDistance
      .sort((a, b) => {
        const byDist = a.km - b.km;
        if (byDist !== 0) return byDist;
        return b.hub.fleetSize - a.hub.fleetSize;
      })
      .slice(0, 3)
      .map(({ hub }) => hub);
  }, [hubs, locations, userCoords.lat, userCoords.lng]);

  return (
    <main className="page">
      <div className="screen-top-actions">
        <HomeButton />
        <BackButton />
      </div>
      <div className="page-header">
        <h1>Overnight Fleet Planner</h1>
        <p className="page-subtitle">Best overnight charging hub by fleet size and location.</p>
      </div>

      <div className="card card-form">
        <label className="label">Your current location</label>
        <select value={currentPlaceId} onChange={(e) => setCurrentPlaceId(e.target.value)} className="input">
          <option value="">Select where you are now</option>
          {CURRENT_LOCATION_OPTIONS.map((o) => (
            <option key={o.locationId} value={o.locationId}>{o.displayName}</option>
          ))}
        </select>
        <p className="scout-coverage" style={{ marginTop: 8 }}>Select location above to update order.</p>
      </div>

      <h2 style={{ fontSize: '1.1rem', marginBottom: 10, fontWeight: 600 }}>Top 3 hubs (closest first, then by fleet size)</h2>
      {top3.map((hub) => (
        <div key={hub.locationId} className="card">
          <p>📍 {hub.locationName}</p>
          <p>🌬 Wind consistency: {hub.windConsistency}</p>
          <p>🔋 Fleet efficiency gain: +{hub.fleetEfficiencyGainPct}%</p>
          <p>🧠 Confidence: {Math.round(hub.confidence)}%</p>
          <p style={{ marginTop: 8 }}>
            <Link to={`/outlet?locationId=${encodeURIComponent(hub.locationId)}`} className="fleet-notify-link">
              Notify me →
            </Link>
          </p>
        </div>
      ))}
    </main>
  );
}
