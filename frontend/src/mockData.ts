import type {
  LocationDto,
  OptimizerResponse,
  SmartOutletStatus,
  FleetHubDto,
  UserProfile,
  LeaderboardEntry,
  EnergyPreference,
} from './types';

/** Current location dropdown: colleges + Geisel, Wong Avery, Pepper Canyon. Used to resolve lat/lng for the optimizer. */
export interface CurrentLocationOption {
  locationId: string;
  displayName: string;
  lat: number;
  lng: number;
}

export const CURRENT_LOCATION_OPTIONS: CurrentLocationOption[] = [
  { locationId: 'revelle', displayName: 'Revelle College', lat: 32.883, lng: -117.232 },
  { locationId: 'muir', displayName: 'Muir College', lat: 32.8808, lng: -117.235 },
  { locationId: 'marshall', displayName: 'Marshall College', lat: 32.8775, lng: -117.237 },
  { locationId: 'sixth', displayName: 'Sixth College', lat: 32.884, lng: -117.231 },
  { locationId: 'seventh', displayName: 'Seventh College', lat: 32.8832, lng: -117.2315 },
  { locationId: 'roosevelt', displayName: 'Roosevelt College', lat: 32.8822, lng: -117.233 },
  { locationId: 'eighth', displayName: 'Eighth College', lat: 32.8835, lng: -117.2305 },
  { locationId: 'warren', displayName: 'Warren College', lat: 32.882, lng: -117.2335 },
  { locationId: 'geisel', displayName: 'Geisel', lat: 32.881, lng: -117.238 },
  { locationId: 'wong_avery', displayName: 'Wong Avery', lat: 32.8828, lng: -117.2342 },
  { locationId: 'pepper_canyon', displayName: 'Pepper Canyon', lat: 32.8798, lng: -117.2365 },
];

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/** Minutes to reach 100% from current battery (same formula as optimizer). */
export function minutesToFullFromBattery(currentBatteryPct: number): number {
  const target = 100;
  const capacityWh = 250;
  const powerW = 100;
  const efficiency = 0.9;
  const energyNeeded = ((target - currentBatteryPct) / 100) * capacityWh;
  return (energyNeeded / (powerW * efficiency)) * 60;
}

/** SPIN e-scooter charging stations (use wind/solar like EV). */
const SPIN_STATIONS: LocationDto[] = [
  { locationId: 'price_center_outlet_3', displayName: 'Price Center – Outlet 3 – SPIN e-scooter charging station', lat: 32.8814, lng: -117.234, cleanScore: 72, solarScore: 72, windScore: 45, confidence: 88, primarySource: 'solar', bestWindow: '12:00–16:00', smartOutlet: true, stationType: 'SPIN' },
  { locationId: 'warren_mall_north', displayName: 'Warren College – SPIN e-scooter charging station', lat: 32.882, lng: -117.2335, cleanScore: 82, solarScore: 55, windScore: 78, confidence: 90, primarySource: 'wind', bestWindow: '06:00–22:00', smartOutlet: true, stationType: 'SPIN' },
  { locationId: 'geisel_west_1', displayName: 'Geisel Library West 1 – SPIN e-scooter charging station', lat: 32.881, lng: -117.238, cleanScore: 88, solarScore: 88, windScore: 30, confidence: 92, primarySource: 'solar', bestWindow: '12:00–16:00', smartOutlet: false, stationType: 'SPIN' },
  { locationId: 'rimac_plaza', displayName: 'RIMAC – SPIN e-scooter charging station', lat: 32.8795, lng: -117.236, cleanScore: 72, solarScore: 65, windScore: 52, confidence: 86, primarySource: 'solar', bestWindow: '12:00–16:00', smartOutlet: true, stationType: 'SPIN' },
  { locationId: 'library_walk_2', displayName: 'Library Walk Outlet 2 – SPIN e-scooter charging station', lat: 32.8805, lng: -117.2355, cleanScore: 70, solarScore: 70, windScore: 40, confidence: 85, primarySource: 'solar', bestWindow: '12:00–16:00', smartOutlet: false, stationType: 'SPIN' },
  { locationId: 'student_center_main', displayName: 'Student Center – SPIN e-scooter charging station', lat: 32.8825, lng: -117.2345, cleanScore: 68, solarScore: 48, windScore: 82, confidence: 87, primarySource: 'wind', bestWindow: '06:00–22:00', smartOutlet: true, stationType: 'SPIN' },
  { locationId: 'hopkins_loading', displayName: 'Hopkins Loading Zone – SPIN e-scooter charging station', lat: 32.8788, lng: -117.239, cleanScore: 82, solarScore: 82, windScore: 35, confidence: 89, primarySource: 'solar', bestWindow: '12:00–16:00', smartOutlet: false, stationType: 'SPIN' },
  { locationId: 'revelle_plaza', displayName: 'Revelle College – SPIN e-scooter charging station', lat: 32.883, lng: -117.232, cleanScore: 70, solarScore: 60, windScore: 65, confidence: 84, primarySource: 'wind', bestWindow: '06:00–22:00', smartOutlet: true, stationType: 'SPIN' },
  { locationId: 'marshall_lower', displayName: 'Marshall Lower Campus – SPIN e-scooter charging station', lat: 32.8775, lng: -117.237, cleanScore: 75, solarScore: 75, windScore: 42, confidence: 86, primarySource: 'solar', bestWindow: '12:00–16:00', smartOutlet: false, stationType: 'SPIN' },
  { locationId: 'sixth_college_hub', displayName: 'Sixth College – SPIN e-scooter charging station', lat: 32.884, lng: -117.231, cleanScore: 65, solarScore: 52, windScore: 70, confidence: 83, primarySource: 'wind', bestWindow: '06:00–22:00', smartOutlet: true, stationType: 'SPIN' },
  { locationId: 'muir_college_station', displayName: 'Muir College – SPIN e-scooter charging station', lat: 32.8808, lng: -117.235, cleanScore: 71, solarScore: 66, windScore: 48, confidence: 85, primarySource: 'solar', bestWindow: '12:00–16:00', smartOutlet: true, stationType: 'SPIN' },
  { locationId: 'roosevelt_station', displayName: 'Roosevelt College – SPIN e-scooter charging station', lat: 32.8822, lng: -117.233, cleanScore: 69, solarScore: 50, windScore: 72, confidence: 84, primarySource: 'wind', bestWindow: '06:00–22:00', smartOutlet: true, stationType: 'SPIN' },
  { locationId: 'eighth_college_station', displayName: 'Eighth College – SPIN e-scooter charging station', lat: 32.8835, lng: -117.2305, cleanScore: 67, solarScore: 55, windScore: 68, confidence: 83, primarySource: 'wind', bestWindow: '06:00–22:00', smartOutlet: false, stationType: 'SPIN' },
  { locationId: 'north_break_charging', displayName: 'North Break – SPIN e-scooter charging station', lat: 32.8695, lng: -117.255, cleanScore: 75, solarScore: 70, windScore: 62, confidence: 86, primarySource: 'solar', bestWindow: '12:00–16:00', smartOutlet: false, stationType: 'SPIN' },
];

/** EV (car) charging stations — solar/wind for heatmap. */
const EV_STATIONS: LocationDto[] = [
  { locationId: 'ev_geisel_lot', displayName: 'Geisel – EV charging station', lat: 32.8808, lng: -117.2375, cleanScore: 85, solarScore: 86, windScore: 38, confidence: 90, primarySource: 'solar', bestWindow: '12:00–16:00', smartOutlet: true, stationType: 'EV' },
  { locationId: 'ev_hopkins', displayName: 'Hopkins – EV charging station', lat: 32.8792, lng: -117.2385, cleanScore: 80, solarScore: 80, windScore: 42, confidence: 88, primarySource: 'solar', bestWindow: '12:00–16:00', smartOutlet: false, stationType: 'EV' },
  { locationId: 'ev_price_center', displayName: 'Price Center – EV charging station', lat: 32.8818, lng: -117.2338, cleanScore: 74, solarScore: 70, windScore: 52, confidence: 86, primarySource: 'solar', bestWindow: '12:00–16:00', smartOutlet: true, stationType: 'EV' },
  { locationId: 'ev_rimac', displayName: 'RIMAC – EV charging station', lat: 32.8798, lng: -117.2358, cleanScore: 70, solarScore: 62, windScore: 58, confidence: 85, primarySource: 'wind', bestWindow: '06:00–22:00', smartOutlet: true, stationType: 'EV' },
  { locationId: 'ev_pepper_canyon', displayName: 'Pepper Canyon – EV charging station', lat: 32.8802, lng: -117.2362, cleanScore: 78, solarScore: 75, windScore: 48, confidence: 87, primarySource: 'solar', bestWindow: '12:00–16:00', smartOutlet: false, stationType: 'EV' },
  { locationId: 'ev_wong_avery', displayName: 'Wong Avery – EV charging station', lat: 32.883, lng: -117.2338, cleanScore: 72, solarScore: 68, windScore: 50, confidence: 84, primarySource: 'solar', bestWindow: '12:00–16:00', smartOutlet: false, stationType: 'EV' },
  { locationId: 'ev_warren', displayName: 'Warren Mall – EV charging station', lat: 32.8818, lng: -117.2332, cleanScore: 76, solarScore: 52, windScore: 78, confidence: 89, primarySource: 'wind', bestWindow: '06:00–22:00', smartOutlet: true, stationType: 'EV' },
  { locationId: 'ev_revelle', displayName: 'Revelle Plaza – EV charging station', lat: 32.8828, lng: -117.2318, cleanScore: 68, solarScore: 58, windScore: 68, confidence: 83, primarySource: 'wind', bestWindow: '06:00–22:00', smartOutlet: false, stationType: 'EV' },
];

/** All charging locations (EV + SPIN) for map/heatmap — both use wind & solar. */
export const ALL_MAP_LOCATIONS: LocationDto[] = [...EV_STATIONS, ...SPIN_STATIONS];

/** Legacy: same as SPIN_STATIONS for backward compatibility (optimizer still needs full station list). */
export const UCSD_PLACES: LocationDto[] = SPIN_STATIONS;

export const MOCK_SMART_OUTLET_STATUS: SmartOutletStatus = {
  status: 'Ready to charge',
  nextWindow: '12:00–16:00 (solar peak)',
  ready: true,
};

/** Status options for Smart Green Outlet — each outlet can show one of these */
export const SMART_OUTLET_STATUS_OPTIONS: readonly string[] = [
  'Waiting for clean energy…',
  'Ready to charge',
  'Charging (clean)',
  'Charging (grid assist)',
];

export function getMockSmartOutletStatus(locationId: string): SmartOutletStatus {
  const idx = locationId.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 4;
  const status = SMART_OUTLET_STATUS_OPTIONS[idx];
  const isWind = locationId.includes('warren') || locationId.includes('student') || locationId.includes('revelle') || locationId.includes('sixth');
  const nextWindow = isWind ? '06:00–22:00 (wind peak)' : '12:00–16:00 (solar peak)';
  return {
    status,
    nextWindow,
    ready: status !== 'Waiting for clean energy…',
  };
}

export const MOCK_FLEET_HUBS: FleetHubDto[] = [
  { locationId: 'warren_mall_north', locationName: 'Warren Mall', windConsistency: 'HIGH', fleetEfficiencyGainPct: 23, confidence: 90, uptime: 98.5, fleetSize: 12 },
  { locationId: 'student_center_main', locationName: 'Student Center Main', windConsistency: 'HIGH', fleetEfficiencyGainPct: 20, confidence: 87, uptime: 97.2, fleetSize: 10 },
  { locationId: 'price_center_outlet_3', locationName: 'Price Center', windConsistency: 'MEDIUM', fleetEfficiencyGainPct: 18, confidence: 88, uptime: 99.1, fleetSize: 8 },
  { locationId: 'rimac_plaza', locationName: 'RIMAC Plaza', windConsistency: 'MEDIUM', fleetEfficiencyGainPct: 16, confidence: 86, uptime: 96.8, fleetSize: 6 },
  { locationId: 'revelle_plaza', locationName: 'Revelle Plaza', windConsistency: 'HIGH', fleetEfficiencyGainPct: 15, confidence: 84, uptime: 95.5, fleetSize: 5 },
  { locationId: 'north_break_charging', locationName: 'North Break', windConsistency: 'MEDIUM', fleetEfficiencyGainPct: 14, confidence: 86, uptime: 96.0, fleetSize: 4 },
];

export const MOCK_LEADERBOARD: LeaderboardEntry[] = [
  { username: 'EcoRider', greenPoints: 420, cleanChargingPct: 92, rank: 1 },
  { username: 'GreenScoot', greenPoints: 380, cleanChargingPct: 88, rank: 2 },
  { username: 'Demo User', greenPoints: 125, cleanChargingPct: 78, rank: 3 },
  { username: 'SunCharger', greenPoints: 310, cleanChargingPct: 85, rank: 4 },
  { username: 'WindRider', greenPoints: 290, cleanChargingPct: 82, rank: 5 },
];

export const MOCK_PROFILE: UserProfile = {
  userId: 'user-demo',
  username: 'Demo User',
  totalCleanEnergyPct: 78,
  greenPoints: 125,
  streakDays: 3,
  co2SavedKg: 2.4,
  recentSessions: [],
};


function getUserCoords(currentLocationId: string | undefined): { lat: number; lng: number } {
  const fromOptions = currentLocationId ? CURRENT_LOCATION_OPTIONS.find((o) => o.locationId === currentLocationId) : null;
  if (fromOptions) return { lat: fromOptions.lat, lng: fromOptions.lng };
  const fromPlaces = currentLocationId ? UCSD_PLACES.find((p) => p.locationId === currentLocationId) : null;
  if (fromPlaces) return { lat: fromPlaces.lat, lng: fromPlaces.lng };
  return { lat: 32.8814, lng: -117.234 };
}

/**
 * Location-aware, preference-aware recommendation from both EV and SPIN stations.
 */
export function mockOptimize(
  currentBatteryPct: number,
  maxChargeMinutes: number | undefined,
  currentLocationId?: string,
  energyPreference: EnergyPreference = 'hybrid'
): OptimizerResponse {
  const target = 100;
  const capacityWh = 250;
  const powerW = 100;
  const efficiency = 0.9;
  const energyNeeded = ((target - currentBatteryPct) / 100) * capacityWh;
  const minutesToFull = (energyNeeded / (powerW * efficiency)) * 60;
  const actualMinutes = maxChargeMinutes && maxChargeMinutes > 0 ? Math.min(minutesToFull, maxChargeMinutes) : minutesToFull;
  const chargeGained = ((powerW * efficiency * (actualMinutes / 60)) / capacityWh) * 100;

  const { lat: userLat, lng: userLng } = getUserCoords(currentLocationId);

  const score = (loc: LocationDto) => {
    if (energyPreference === 'solar') return loc.solarScore;
    if (energyPreference === 'wind') return loc.windScore;
    return loc.cleanScore;
  };

  const withDistance = ALL_MAP_LOCATIONS.map((loc) => ({
    loc,
    distanceKm: haversineKm(userLat, userLng, loc.lat, loc.lng),
    preferenceScore: score(loc),
  }));

  const walkMinutes = 10;
  const maxDistanceKm = (walkMinutes / 60) * 5;
  withDistance.sort((a, b) => {
    const dist = a.distanceKm - b.distanceKm;
    if (Math.abs(dist) < 0.05) return b.preferenceScore - a.preferenceScore;
    return dist;
  });
  const nearby = withDistance.filter((x) => x.distanceKm <= maxDistanceKm);
  const pool = nearby.length >= 1 ? nearby : withDistance;

  const best = pool[0]?.loc;
  if (!best) {
    return { locationId: "_none", locationName: "Nearest", lat: userLat, lng: userLng, minutesToFull: 0, cleanEnergyAvailability: 0, recommendedWindow: "—", estimatedChargeGainedPct: 0, confidence: 0, primarySource: "" };
  }

  return {
    locationId: best.locationId,
    locationName: best.displayName,
    lat: best.lat,
    lng: best.lng,
    minutesToFull: Math.round(minutesToFull * 10) / 10,
    cleanEnergyAvailability: Math.round(best.cleanScore * 10) / 10,
    recommendedWindow: best.bestWindow,
    estimatedChargeGainedPct: Math.min(chargeGained, target - currentBatteryPct),
    confidence: best.confidence,
    primarySource: best.primarySource,
    stationType: best.stationType,
  };
}

/** Returns mix of EV + SPIN: within 10 min walk, or nearest if none in range; both use wind/solar. */
export function mockOptimizeMultiple(
  currentBatteryPct: number,
  maxChargeMinutes: number | undefined,
  currentLocationId: string,
  energyPreference: EnergyPreference = 'hybrid'
): OptimizerResponse[] {
  const target = 100;
  const capacityWh = 250;
  const powerW = 100;
  const efficiency = 0.9;
  const energyNeeded = ((target - currentBatteryPct) / 100) * capacityWh;
  const minutesToFull = (energyNeeded / (powerW * efficiency)) * 60;
  const actualMinutes = maxChargeMinutes && maxChargeMinutes > 0 ? Math.min(minutesToFull, maxChargeMinutes) : minutesToFull;
  const chargeGained = ((powerW * efficiency * (actualMinutes / 60)) / capacityWh) * 100;

  const { lat: userLat, lng: userLng } = getUserCoords(currentLocationId);

  const score = (loc: LocationDto) => {
    if (energyPreference === 'solar') return loc.solarScore;
    if (energyPreference === 'wind') return loc.windScore;
    return loc.cleanScore;
  };

  const walkMinutes = 10;
  const maxDistanceKm = (walkMinutes / 60) * 5;
  const withDistance = ALL_MAP_LOCATIONS.map((loc) => ({
    loc,
    distanceKm: haversineKm(userLat, userLng, loc.lat, loc.lng),
    preferenceScore: score(loc),
  }));

  withDistance.sort((a, b) => {
    const dist = a.distanceKm - b.distanceKm;
    if (Math.abs(dist) < 0.05) return b.preferenceScore - a.preferenceScore;
    return dist;
  });
  const nearby = withDistance.filter((x) => x.distanceKm <= maxDistanceKm);
  const pool = nearby.length >= 1 ? nearby : withDistance;

  const take = Math.min(5, pool.length);
  const out: OptimizerResponse[] = [];
  for (let i = 0; i < take; i++) {
    const { loc } = pool[i];
    out.push({
      locationId: loc.locationId,
      locationName: loc.displayName,
      lat: loc.lat,
      lng: loc.lng,
      minutesToFull: Math.round(minutesToFull * 10) / 10,
      cleanEnergyAvailability: Math.round(loc.cleanScore * 10) / 10,
      recommendedWindow: loc.bestWindow,
      estimatedChargeGainedPct: Math.min(chargeGained, target - currentBatteryPct),
      confidence: loc.confidence,
      primarySource: loc.primarySource,
      stationType: loc.stationType,
    });
  }
  return out;
}
