export type StationType = 'EV' | 'SPIN';

export interface LocationDto {
  locationId: string;
  displayName: string;
  lat: number;
  lng: number;
  cleanScore: number;
  solarScore: number;
  windScore: number;
  confidence: number;
  primarySource: string;
  bestWindow: string;
  smartOutlet: boolean;
  deviceId?: string;
  lastUpdated?: string;
  /** EV charging station or SPIN e-scooter charging station (both use wind/solar in heatmap) */
  stationType?: StationType;
}

export type EnergyPreference = 'solar' | 'wind' | 'hybrid';

export interface OptimizerRequest {
  currentBatteryPct: number;
  targetBatteryPct?: number;
  needByMinutesFromNow?: number;
  maxChargeMinutes?: number;
  maxDistanceKm?: number;
  /** UCSD place (locationId) for "current location" — recommendations are custom to this */
  preferredLocationId?: string;
  /** User preference: recommendations favor solar / wind / hybrid */
  energyPreference?: EnergyPreference;
  lat?: number;
  lng?: number;
}

export interface OptimizerResponse {
  locationId: string;
  locationName: string;
  lat?: number;
  lng?: number;
  minutesToFull: number;
  cleanEnergyAvailability: number;
  recommendedWindow: string;
  estimatedChargeGainedPct: number;
  confidence: number;
  primarySource: string;
  /** EV charging station or SPIN e-scooter charging station */
  stationType?: 'EV' | 'SPIN';
}

export interface SmartOutletStatus {
  status: string;
  nextWindow: string;
  ready: boolean;
}

export interface FleetHubDto {
  locationId: string;
  locationName: string;
  windConsistency: string;
  fleetEfficiencyGainPct: number;
  confidence: number;
  uptime: number;
  fleetSize: number;
}

export interface UserProfile {
  userId: string;
  username: string;
  totalCleanEnergyPct: number;
  greenPoints: number;
  streakDays: number;
  co2SavedKg: number;
  recentSessions?: unknown[];
}

export interface LeaderboardEntry {
  username: string;
  greenPoints: number;
  cleanChargingPct: number;
  rank: number;
}
