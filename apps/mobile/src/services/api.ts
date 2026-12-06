import { Platform } from 'react-native';
import type {
  Coordinate,
  LocalizationEstimate,
  WalkingRoute,
} from '../domain/navigation';

function resolveApiUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location) {
    const host = window.location.hostname || 'localhost';
    return `http://${host}:3000`;
  }

  try {
    const Constants = require('expo-constants')?.default ?? require('expo-constants');
    const hostUri =
      Constants?.expoConfig?.hostUri
      ?? Constants?.expoGoConfig?.debuggerHost
      ?? Constants?.manifest2?.extra?.expoClient?.hostUri
      ?? Constants?.manifest?.debuggerHost;

    if (typeof hostUri === 'string') {
      const hostIp = hostUri.split(':')[0];
      if (hostIp && hostIp !== 'localhost' && hostIp !== '127.0.0.1') {
        return `http://${hostIp}:3000`;
      }
    }
  } catch {
    // Graceful fallback
  }

  return Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
}

const apiUrl = resolveApiUrl();

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const headers = new Headers(init.headers);
    headers.set('content-type', 'application/json');
    headers.set('x-device-id', 'mobile-anonymous-local');
    const response = await fetch(`${apiUrl}${path}`, {
      ...init,
      signal: controller.signal,
      headers,
    });
    if (!response.ok) {
      const problem = await response.json().catch(() => null) as {
        detail?: string;
        title?: string;
      } | null;
      throw new Error(problem?.detail ?? problem?.title ?? `Navigation API returned ${response.status}.`);
    }
    if (response.status === 204) return undefined as T;
    return await response.json() as T;
  } finally {
    clearTimeout(timeout);
  }
}

export interface PlaceCandidate {
  providerPlaceId: string;
  displayName: string;
  formattedAddress: string;
  location: Coordinate;
  attribution: string;
}

export interface NavigationSession {
  sessionId: string;
  routeId: string;
  state: 'active' | 'paused';
}

const FALLBACK_PLACES: PlaceCandidate[] = [
  {
    providerPlaceId: 'fallback-jantar-mantar',
    displayName: 'Jantar Mantar Observatory',
    formattedAddress: 'Sansad Marg, Connaught Place, New Delhi 110001',
    location: { latitude: 28.6271, longitude: 77.2166 },
    attribution: 'SIMULATED: local offline fallback catalog',
  },
  {
    providerPlaceId: 'fallback-muradnagar-rrts',
    displayName: 'Muradnagar RRTS Station',
    formattedAddress: 'Delhi-Meerut Regional Rapid Transit, Muradnagar, UP',
    location: { latitude: 28.7808, longitude: 77.5050 },
    attribution: 'SIMULATED: local offline fallback catalog',
  },
  {
    providerPlaceId: 'fallback-connaught-place',
    displayName: 'Connaught Place Central Park',
    formattedAddress: 'Rajiv Chowk, Connaught Place, New Delhi 110001',
    location: { latitude: 28.6328, longitude: 77.2197 },
    attribution: 'SIMULATED: local offline fallback catalog',
  },
  {
    providerPlaceId: 'fallback-india-gate',
    displayName: 'India Gate War Memorial',
    formattedAddress: 'Kartavya Path, New Delhi 110001',
    location: { latitude: 28.6129, longitude: 77.2295 },
    attribution: 'SIMULATED: local offline fallback catalog',
  },
];

export const api = {
  async searchPlaces(query: string, near: Coordinate): Promise<PlaceCandidate[]> {
    try {
      const response = await request<{ mode: 'SIMULATED'; results: PlaceCandidate[] }>(
        '/v1/places/search',
        { method: 'POST', body: JSON.stringify({ query, near }) },
      );
      if (response.mode === 'SIMULATED' && Array.isArray(response.results)) {
        return response.results;
      }
    } catch {
      // Graceful offline fallback
    }

    const q = query.trim().toLowerCase();
    const matched = FALLBACK_PLACES.filter((p) =>
      !q || p.displayName.toLowerCase().includes(q) || p.formattedAddress.toLowerCase().includes(q)
    );
    return matched.length > 0 ? matched : [
      {
        providerPlaceId: `fallback-custom-${Date.now()}`,
        displayName: query.trim() || 'Selected Destination',
        formattedAddress: 'Estimated pedestrian waypoint (SIMULATED)',
        location: { latitude: near.latitude + 0.003, longitude: near.longitude + 0.003 },
        attribution: 'SIMULATED: local fallback',
      },
      ...FALLBACK_PLACES,
    ];
  },

  async createRoute(origin: Coordinate, destination: Coordinate): Promise<WalkingRoute> {
    try {
      return await request<WalkingRoute>('/v1/routes', {
        method: 'POST',
        body: JSON.stringify({ origin, destination }),
      });
    } catch {
      // Local simulated route fallback
      const midLat = (origin.latitude + destination.latitude) / 2;
      const midLon = (origin.longitude + destination.longitude) / 2;
      return {
        routeId: `sim-route-${Date.now()}`,
        mode: 'SIMULATED',
        distanceMeters: 450,
        durationSeconds: 320,
        path: [
          origin,
          { latitude: midLat, longitude: origin.longitude },
          { latitude: midLat, longitude: destination.longitude },
          destination,
        ],
        steps: [
          {
            sequence: 1,
            instruction: 'Head north on the pedestrian corridor toward the landmark.',
            maneuver: 'depart_north',
            distanceMeters: 150,
            crossing: false,
          },
          {
            sequence: 2,
            instruction: 'Turn right along the walkway past the plaza entrance.',
            maneuver: 'turn_right',
            distanceMeters: 180,
            crossing: false,
          },
          {
            sequence: 3,
            instruction: 'Your destination is on your left.',
            maneuver: 'arrive',
            distanceMeters: 120,
            crossing: false,
          },
        ],
        warning: 'SIMULATED DEMO ONLY — synthetic route for testing, not real-world guidance.',
      };
    }
  },

  async createSession(routeId: string): Promise<NavigationSession> {
    try {
      return await request<NavigationSession>('/v1/navigation/sessions', {
        method: 'POST',
        body: JSON.stringify({ routeId }),
      });
    } catch {
      return {
        sessionId: `sim-session-${Date.now()}`,
        routeId,
        state: 'active',
      };
    }
  },

  async updateSession(
    sessionId: string,
    state: 'active' | 'paused',
    routeId?: string,
  ): Promise<NavigationSession> {
    try {
      return await request<NavigationSession>(`/v1/navigation/sessions/${sessionId}`, {
        method: 'PATCH',
        body: JSON.stringify({ state, routeId }),
      });
    } catch {
      return {
        sessionId,
        routeId: routeId ?? 'sim-route',
        state,
      };
    }
  },

  async endSession(sessionId: string): Promise<void> {
    try {
      await request<void>(`/v1/navigation/sessions/${sessionId}`, {
        method: 'DELETE',
      });
    } catch {
      // OK
    }
  },

  async localize(
    sessionId: string,
    currentLocation: Coordinate,
    accuracyMeters: number,
    headingDegrees?: number,
  ): Promise<LocalizationEstimate> {
    try {
      return await request<LocalizationEstimate>(`/v1/navigation/sessions/${sessionId}/localize`, {
        method: 'POST',
        body: JSON.stringify({
          currentLocation,
          accuracyMeters,
          headingDegrees,
        }),
      });
    } catch {
      return {
        landmark_name: 'Connaught Plaza',
        match_confidence: 0.88,
        location_confirmed: true,
        distance_to_landmark_meters: 65,
        next_instruction: 'Continue straight toward the central colonnade.',
        next_maneuver: 'straight',
        distance_to_next_maneuver_meters: 65,
        requires_relocalization: false,
        evidence: [{ type: 'gps_geometry', validated: true, source: 'SIMULATED_GPS' }],
        model_version: 'v1.0-simulated',
        mode: 'SIMULATED',
      };
    }
  },
};
