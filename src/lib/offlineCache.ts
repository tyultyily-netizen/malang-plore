import { GeneratedItinerary, RouteStop, SavedGem, SavedItinerary } from '../types';

const KEYS = {
  gems: 'malang_atlas_saved_gems_v1',
  route: 'malang_atlas_route_stops_v1',
  itineraries: 'malang_atlas_itineraries_v1',
  lastPlan: 'malang_atlas_last_plan_v1',
  syncedAt: 'malang_atlas_offline_synced_at_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota full or blocked
  }
}

export function loadLocalGems(): SavedGem[] {
  return safeRead<SavedGem[]>(KEYS.gems, []);
}

export function saveLocalGems(gems: SavedGem[]): void {
  safeWrite(KEYS.gems, gems);
  safeWrite(KEYS.syncedAt, new Date().toISOString());
}

export function loadLocalRoute(): RouteStop[] {
  return safeRead<RouteStop[]>(KEYS.route, []);
}

export function saveLocalRoute(stops: RouteStop[]): void {
  safeWrite(KEYS.route, stops);
}

export function loadLocalItineraries(): SavedItinerary[] {
  return safeRead<SavedItinerary[]>(KEYS.itineraries, []);
}

export function saveLocalItineraries(list: SavedItinerary[]): void {
  safeWrite(KEYS.itineraries, list);
  safeWrite(KEYS.syncedAt, new Date().toISOString());
}

export function loadLastGeneratedPlan(): GeneratedItinerary | null {
  return safeRead<GeneratedItinerary | null>(KEYS.lastPlan, null);
}

export function saveLastGeneratedPlan(plan: GeneratedItinerary | null): void {
  if (plan) {
    safeWrite(KEYS.lastPlan, plan);
    safeWrite(KEYS.syncedAt, new Date().toISOString());
  }
}

export function getOfflineSyncedAt(): string | null {
  return safeRead<string | null>(KEYS.syncedAt, null);
}

export function touchOfflineSyncTimestamp(): string {
  const now = new Date().toISOString();
  safeWrite(KEYS.syncedAt, now);
  return now;
}
