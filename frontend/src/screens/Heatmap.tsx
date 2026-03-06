import { useEffect, useState } from 'react';
import { Map } from '../components/Map';
import { api } from '../api';
import { BackButton } from '../components/BackButton';
import { HomeButton } from '../components/HomeButton';
import type { LocationDto } from '../types';

type HeatmapLayer = 'clean' | 'solar' | 'wind' | 'scout';

/** SCREEN 4 — CAMPUS HEATMAP ANALYTICS: Clean energy heatmap, wind consistency layer, solar exposure layer, Scout coverage zones. Top Solar / Top Wind / Best Hybrid panels. */
export default function Heatmap() {
  const [locations, setLocations] = useState<LocationDto[]>([]);
  const [solar, setSolar] = useState<LocationDto[]>([]);
  const [wind, setWind] = useState<LocationDto[]>([]);
  const [hybrid, setHybrid] = useState<LocationDto[]>([]);
  const [layer, setLayer] = useState<HeatmapLayer>('clean');

  useEffect(() => {
    api.getLocations().then(setLocations);
    api.topSolar(5).then(setSolar);
    api.topWind(5).then(setWind);
    api.topHybrid(5).then(setHybrid);
  }, []);

  const mapLayer = layer === 'clean' || layer === 'scout' ? 'hybrid' : layer;

  return (
    <main className="page" style={{ maxWidth: 960 }}>
      <div className="screen-top-actions">
        <HomeButton />
        <BackButton />
      </div>
      <div className="page-header">
        <h1>Campus Heatmap Analytics</h1>
        <p className="page-subtitle">Clean energy heatmap, wind consistency layer, solar exposure layer, Scout coverage zones.</p>
      </div>

      <div className="card" style={{ padding: '0.75rem 1rem' }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginRight: 8 }}>View layer:</span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
          {[
            { id: 'clean' as const, label: 'Clean energy heatmap' },
            { id: 'solar' as const, label: 'Solar exposure' },
            { id: 'wind' as const, label: 'Wind consistency' },
            { id: 'scout' as const, label: 'Scout coverage' },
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

      <div className="map-container" style={{ height: 300 }}>
        <Map locations={locations} layer={mapLayer} showHeatmap />
      </div>

      <p className="scout-coverage">Scout coverage zones</p>

      <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', marginTop: 16 }}>
        <div className="card">
          <h3 style={{ marginBottom: 10, fontSize: '1.05rem' }}>Top Solar Locations</h3>
          <ul style={{ listStyle: 'none' }}>
            {solar.map((l, i) => (
              <li key={l.locationId} style={{ padding: '6px 0', borderBottom: '1px solid var(--surface2)', fontSize: '0.95rem' }}>
                {i + 1}. {l.displayName} — <strong>{l.solarScore.toFixed(0)}%</strong>
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 10, fontSize: '1.05rem' }}>Top Wind Locations</h3>
          <ul style={{ listStyle: 'none' }}>
            {wind.map((l, i) => (
              <li key={l.locationId} style={{ padding: '6px 0', borderBottom: '1px solid var(--surface2)', fontSize: '0.95rem' }}>
                {i + 1}. {l.displayName} — <strong>{l.windScore.toFixed(0)}%</strong>
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 10, fontSize: '1.05rem' }}>Best Hybrid Sites</h3>
          <ul style={{ listStyle: 'none' }}>
            {hybrid.map((l, i) => (
              <li key={l.locationId} style={{ padding: '6px 0', borderBottom: '1px solid var(--surface2)', fontSize: '0.95rem' }}>
                {i + 1}. {l.displayName} — <strong>{((l.solarScore + l.windScore) / 2).toFixed(0)}%</strong>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}
