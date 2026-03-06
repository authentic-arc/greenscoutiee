import type { LocationDto, OptimizerRequest, OptimizerResponse, SmartOutletStatus, FleetHubDto, UserProfile, LeaderboardEntry } from './types';
import {
  UCSD_PLACES,
  ALL_MAP_LOCATIONS,
  getMockSmartOutletStatus,
  MOCK_FLEET_HUBS,
  MOCK_LEADERBOARD,
  MOCK_PROFILE,
  mockOptimize,
  mockOptimizeMultiple,
} from './mockData';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export interface AuthResponse {
  success: boolean;
  username?: string;
  error?: string;
}

let demoMode = false;
export function isDemoMode(): boolean {
  return demoMode;
}

async function get<T>(path: string, fallback: () => T): Promise<T> {
  try {
    const r = await fetch(`${API_BASE}${path}`);
    if (!r.ok) throw new Error(String(r.status));
    demoMode = false;
    return await r.json();
  } catch {
    demoMode = true;
    return fallback();
  }
}

async function post<T>(path: string, body: unknown, fallback: () => T): Promise<T> {
  try {
    const r = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error(String(r.status));
    demoMode = false;
    return await r.json();
  } catch {
    demoMode = true;
    return fallback();
  }
}

export const api = {
  signup: async (username: string, password: string): Promise<AuthResponse> => {
    try {
      const r = await fetch(`${API_BASE}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const text = await r.text();
      const data = (text ? (() => { try { return JSON.parse(text); } catch { return {}; } })() : {}) as AuthResponse & { message?: string };
      if (!r.ok) {
        const msg = data.error ?? data.message ?? (r.status === 404 ? 'Backend not reachable. Is the server running? Start it with: cd backend && ./mvnw spring-boot:run' : 'Sign up failed');
        return { success: false, error: msg };
      }
      return { success: true, username: data.username ?? username.trim() };
    } catch (e) {
      const msg = e instanceof TypeError && (e as Error).message?.includes('fetch') ? 'Cannot reach server. Is the backend running?' : (e instanceof Error ? e.message : 'Sign up failed');
      return { success: false, error: msg };
    }
  },
  login: async (username: string, password: string): Promise<AuthResponse> => {
    try {
      const r = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const text = await r.text();
      const data = (text ? (() => { try { return JSON.parse(text); } catch { return {}; } })() : {}) as AuthResponse & { message?: string };
      if (!r.ok) {
        const msg = data.error ?? data.message ?? (r.status === 404 ? 'Backend not reachable. Is the server running?' : 'Log in failed');
        return { success: false, error: msg };
      }
      return { success: true, username: data.username ?? username.trim() };
    } catch (e) {
      const msg = e instanceof TypeError && (e as Error).message?.includes('fetch') ? 'Cannot reach server. Is the backend running?' : (e instanceof Error ? e.message : 'Log in failed');
      return { success: false, error: msg };
    }
  },
  getLocations: () => get<LocationDto[]>('/locations', () => ALL_MAP_LOCATIONS),
  getLocation: (id: string) =>
    get<LocationDto>(`/locations/${id}`, () => ALL_MAP_LOCATIONS.find((p) => p.locationId === id) as LocationDto),
  optimize: (req: OptimizerRequest): Promise<OptimizerResponse[]> =>
    post<OptimizerResponse | OptimizerResponse[]>('/optimize', req, () => {
      if (req.preferredLocationId) {
        return mockOptimizeMultiple(
          req.currentBatteryPct ?? 35,
          req.maxChargeMinutes,
          req.preferredLocationId,
          req.energyPreference ?? 'hybrid'
        );
      }
      return [mockOptimize(req.currentBatteryPct ?? 35, req.maxChargeMinutes, undefined, req.energyPreference ?? 'hybrid')];
    }).then((r) => (Array.isArray(r) ? r : [r])),
  getSmartOutletStatus: (locationId: string) =>
    get<SmartOutletStatus>(`/smart-outlet/${locationId}`, () => getMockSmartOutletStatus(locationId)),
  notifyMe: (locationId: string, userId?: string, endpoint?: string) =>
    post<string>(`/smart-outlet/${locationId}/notify`, { userId, endpoint }, () => 'Subscribed'),
  topSolar: (limit = 10) =>
    get<LocationDto[]>(`/rankings/solar?limit=${limit}`, () => [...ALL_MAP_LOCATIONS].sort((a, b) => b.solarScore - a.solarScore).slice(0, limit)),
  topWind: (limit = 10) =>
    get<LocationDto[]>(`/rankings/wind?limit=${limit}`, () => [...ALL_MAP_LOCATIONS].sort((a, b) => b.windScore - a.windScore).slice(0, limit)),
  topHybrid: (limit = 10) =>
    get<LocationDto[]>(`/rankings/hybrid?limit=${limit}`, () =>
      [...ALL_MAP_LOCATIONS].sort((a, b) => (b.solarScore + b.windScore) / 2 - (a.solarScore + a.windScore) / 2).slice(0, limit)
    ),
  bestFleetHub: (limit = 3) =>
    get<FleetHubDto[]>(`/fleet/best-hub?limit=${limit}`, () => MOCK_FLEET_HUBS.slice(0, limit)),
  getUserProfile: (userId: string) =>
    get<UserProfile>(`/user/${userId}/profile`, () => ({ ...MOCK_PROFILE, userId })),
  recordSession: (userId: string, locationId: string, cleanScore: number, chargeGainedPct: number) =>
    post<UserProfile>(`/user/${userId}/session`, { locationId, cleanScore, chargeGainedPct }, () => {
      const points = chargeGainedPct > 0 && chargeGainedPct <= 3
        ? Math.max(1, Math.round(cleanScore * chargeGainedPct))
        : chargeGainedPct === 0 ? 0 : 30;
      return {
        ...MOCK_PROFILE,
        userId,
        totalCleanEnergyPct: cleanScore,
        greenPoints: MOCK_PROFILE.greenPoints + points,
      };
    }),
  getLeaderboard: (limit = 20) =>
    get<LeaderboardEntry[]>(`/leaderboard?limit=${limit}`, () => MOCK_LEADERBOARD.slice(0, limit)),
  clearLeaderboard: (): Promise<void> =>
    fetch(`${API_BASE}/leaderboard`, { method: 'DELETE' }).then((r) => { if (!r.ok) throw new Error(String(r.status)); }).catch(() => {}),
};
