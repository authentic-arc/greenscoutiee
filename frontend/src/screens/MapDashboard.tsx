import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Map } from '../components/Map';
import { api } from '../api';
import { HomeButton } from '../components/HomeButton';
import { BackButton } from '../components/BackButton';
import type { LocationDto } from '../types';

type HeatmapLayer = 'overall' | 'solar' | 'wind';

function mapsUrl(lat: number, lng: number) {
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

/** Merged Map Dashboard + Campus Heatmap Analytics: interactive map, heatmap layers, ranking panels with links to Google Maps. */
export default function MapDashboard() {
  const [locations, setLocations] = useState<LocationDto[]>([]);
  const [solar, setSolar] = useState<LocationDto[]>([]);
  const [wind, setWind] = useState<LocationDto[]>([]);
  const [hybrid, setHybrid] = useState<LocationDto[]>([]);
  const [layer, setLayer] = useState<HeatmapLayer>('overall');
  const [selected, setSelected] = useState<LocationDto | null>(null);

  useEffect(() => {
    api.getLocations().then(setLocations);
    api.topSolar(5).then(setSolar);
    api.topWind(5).then(setWind);
    api.topHybrid(5).then(setHybrid);
  }, []);

  const mapLayer = layer === 'overall' ? 'hybrid' : layer;

  return (
    <main className="page" style={{ maxWidth: 960 }}>
      <div className="screen-top-actions">
        <HomeButton />
        <BackButton />
      </div>
      <div className="page-header">
        <h1>Map & Heatmap</h1>
        <p className="page-subtitle">Campus map with EV and SPIN e-scooter charging stations (both use wind & solar). Clean energy heatmap layers. Pins: 🟢 High · 🟡 Medium · 🔴 Low.</p>
      </div>

      <div className="card" style={{ padding: '0.75rem 1rem' }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginRight: 8 }}>Layer:</span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
          {[
            { id: 'overall' as const, label: 'Overall' },
            { id: 'solar' as const, label: '☀️ Solar' },
            { id: 'wind' as const, label: '🌬 Wind' },
          ].map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className="btn-secondary"
              style={{ background: layer === id ? 'var(--green)' : undefined, color: layer === id ? 'var(--bg)' : undefined }}
              onClick={() => setLayer(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="map-container">
        <Map locations={locations} layer={mapLayer} onSelectLocation={setSelected} />
      </div>

      <p className="scout-coverage">Scout coverage zones</p>

      {selected && (
        <div className="card card-result" style={{ marginTop: 12 }}>
          <strong>{selected.displayName}</strong>
          <ul className="pin-detail-list">
            <li>Clean energy score: <strong>{selected.cleanScore.toFixed(0)}%</strong></li>
            <li>Primary source: <strong>{selected.primarySource}</strong></li>
            <li>Best window: <strong>{selected.bestWindow}</strong></li>
            <li>Confidence: <strong>{selected.confidence.toFixed(0)}%</strong></li>
          </ul>
        </div>
      )}

      <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', marginTop: 16 }}>
        <div className="card">
          <h3 style={{ marginBottom: 10, fontSize: '1.05rem' }}>Top Solar Locations</h3>
          <ul style={{ listStyle: 'none' }}>
            {solar.map((l, i) => (
              <li key={l.locationId} style={{ padding: '6px 0', borderBottom: '1px solid var(--surface2)', fontSize: '0.9rem' }}>
                {i + 1}. <a href={mapsUrl(l.lat, l.lng)} target="_blank" rel="noopener noreferrer" className="location-link">{l.displayName}</a> — <strong>{l.solarScore.toFixed(0)}%</strong>
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 10, fontSize: '1.05rem' }}>Top Wind Locations</h3>
          <ul style={{ listStyle: 'none' }}>
            {wind.map((l, i) => (
              <li key={l.locationId} style={{ padding: '6px 0', borderBottom: '1px solid var(--surface2)', fontSize: '0.9rem' }}>
                {i + 1}. <a href={mapsUrl(l.lat, l.lng)} target="_blank" rel="noopener noreferrer" className="location-link">{l.displayName}</a> — <strong>{l.windScore.toFixed(0)}%</strong>
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 10, fontSize: '1.05rem' }}>Best Hybrid Sites</h3>
          <ul style={{ listStyle: 'none' }}>
            {hybrid.map((l, i) => (
              <li key={l.locationId} style={{ padding: '6px 0', borderBottom: '1px solid var(--surface2)', fontSize: '0.9rem' }}>
                {i + 1}. <a href={mapsUrl(l.lat, l.lng)} target="_blank" rel="noopener noreferrer" className="location-link">{l.displayName}</a> — <strong>{((l.solarScore + l.windScore) / 2).toFixed(0)}%</strong>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <Link to="/optimizer" className="floating-charge-btn" style={{ display: 'block', marginTop: '1.25rem' }}>
        <button type="button" className="btn-primary" style={{ borderRadius: 14, padding: '1rem 1.5rem' }}>
          🔋 Charge My Scooter
        </button>
      </Link>
    </main>
  );
}
