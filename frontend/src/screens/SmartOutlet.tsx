import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { BackButton } from '../components/BackButton';
import { HomeButton } from '../components/HomeButton';
import type { LocationDto, SmartOutletStatus } from '../types';

export default function SmartOutlet() {
  const [searchParams] = useSearchParams();
  const locationIdFromUrl = searchParams.get('locationId');
  const { username } = useAuth();
  const userId = username ?? 'user-demo';
  const [locations, setLocations] = useState<LocationDto[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(locationIdFromUrl);
  const [status, setStatus] = useState<SmartOutletStatus | null>(null);
  const [notified, setNotified] = useState(false);
  const [showLiveEnergy, setShowLiveEnergy] = useState(false);

  useEffect(() => {
    api.getLocations().then((list) => {
      const smart = list.filter((l) => l.smartOutlet);
      setLocations(smart);
      if (locationIdFromUrl && smart.some((l) => l.locationId === locationIdFromUrl)) {
        setSelectedId(locationIdFromUrl);
      } else if (smart.length) {
        setSelectedId((prev) => (prev && smart.some((l) => l.locationId === prev) ? prev : smart[0].locationId));
      }
    });
  }, [locationIdFromUrl]);

  useEffect(() => {
    if (!selectedId) {
      setStatus(null);
      return;
    }
    api.getSmartOutletStatus(selectedId).then(setStatus);
  }, [selectedId]);

  const handleNotify = async () => {
    if (!selectedId) return;
    await api.notifyMe(selectedId, userId);
    setNotified(true);
  };

  const selected = locations.find((l) => l.locationId === selectedId);

  return (
    <main className="page">
      <div className="screen-top-actions">
        <HomeButton />
        <BackButton />
      </div>
      <div className="page-header">
        <h1>Smart Green Outlet Planner</h1>
        <p className="page-subtitle">Smart-enabled outlets only.</p>
      </div>

      <div className="card card-form">
        <label className="label">Select outlet (UCSD campus)</label>
        <select value={selectedId ?? ''} onChange={(e) => setSelectedId(e.target.value || null)} className="input">
          <option value="">—</option>
          {locations.map((l) => (
            <option key={l.locationId} value={l.locationId}>{l.displayName}</option>
          ))}
        </select>
      </div>

      {selected && (
        <div className="card card-result">
          <h2 style={{ fontSize: '1.15rem', marginBottom: 12 }}>🔌 Smart Green Outlet</h2>
          <p><strong>Status:</strong> {status?.status ?? '—'}</p>
          <p><strong>Next window:</strong> {status?.nextWindow ?? selected.bestWindow}</p>
          <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
            <button type="button" className="btn-primary" onClick={handleNotify} disabled={notified}>
              {notified ? '✓ Notify me (registered)' : 'Notify me'}
            </button>
            {notified && (
              <p className="notify-email-msg" style={{ width: '100%', marginTop: 4 }}>You will be notified (logged in as {username || 'you'}).</p>
            )}
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setShowLiveEnergy((v) => !v)}
            >
              {showLiveEnergy ? 'Hide live energy' : 'View live energy'}
            </button>
          </div>

          {showLiveEnergy && (
            <div className="live-energy-panel">
              <h3 style={{ fontSize: '1rem', marginBottom: 8 }}>Live energy (Scout)</h3>
              <ul style={{ listStyle: 'none', fontSize: '0.95rem' }}>
                <li>☀️ Solar: <strong>{selected.solarScore.toFixed(0)}%</strong></li>
                <li>🌬 Wind: <strong>{selected.windScore.toFixed(0)}%</strong></li>
                <li>Clean score: <strong>{selected.cleanScore.toFixed(0)}%</strong></li>
                <li>Confidence: <strong>{selected.confidence.toFixed(0)}%</strong></li>
              </ul>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
