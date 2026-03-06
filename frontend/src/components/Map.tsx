import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import type { LocationDto } from '../types';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER: [number, number] = [32.8814, -117.2340];
const DEFAULT_ZOOM = 16;

function pinColor(score: number) {
  if (score >= 65) return '#22c55e';
  if (score >= 35) return '#eab308';
  return '#ef4444';
}

function createIcon(score: number) {
  const color = pinColor(score);
  return L.divIcon({
    className: 'custom-marker',
    html: `<span style="background:${color};width:24px;height:24px;border-radius:50%;border:2px solid #0a1410;display:block;box-shadow:0 2px 6px rgba(0,0,0,0.3)"></span>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

export function Map({
  locations,
  onSelectLocation,
  layer = 'hybrid',
  showHeatmap = true,
}: {
  locations: LocationDto[];
  onSelectLocation?: (loc: LocationDto) => void;
  layer?: 'solar' | 'wind' | 'hybrid';
  showHeatmap?: boolean;
}) {
  const pinScore = (loc: LocationDto) =>
    layer === 'solar' ? loc.solarScore : layer === 'wind' ? loc.windScore : loc.cleanScore;

  return (
    <div style={{ height: '100%', minHeight: 280, borderRadius: 12, overflow: 'hidden' }}>
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        style={{ height: '100%', width: '100%' }}
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {locations.map((loc) => (
          <Marker
            key={loc.locationId}
            position={[loc.lat, loc.lng]}
            icon={createIcon(pinScore(loc))}
            eventHandlers={{
              click: () => onSelectLocation?.(loc),
            }}
          >
            <Popup>
              <strong>{loc.displayName}</strong>
              <br />
              Clean energy score: {loc.cleanScore.toFixed(0)}%
              <br />
              Primary source: {loc.primarySource}
              <br />
              Best window: {loc.bestWindow}
              <br />
              Confidence: {loc.confidence.toFixed(0)}%
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

export default Map;
