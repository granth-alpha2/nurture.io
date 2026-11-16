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
        return `http://${hostIp}:3002`;
      }
    }
  } catch {
    // Graceful fallback
  }

  return Platform.OS === 'android' ? 'http://10.0.2.2:3002' : 'http://localhost:3002';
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

export const api = {
  async searchPlaces(query: string, near: Coordinate): Promise<PlaceCandidate[]> {
    const response = await request<{ mode: 'SIMULATED'; results: PlaceCandidate[] }>(
      '/v1/places/search',
      { method: 'POST', body: JSON.stringify({ query, near }) },
    );
    if (response.mode !== 'SIMULATED') {
      throw new Error('The local demo provider returned an unexpected mode.');
    }
    return response.results;
  },

  async createRoute(origin: Coordinate, destination: Coordinate): Promise<WalkingRoute> {
    return request<WalkingRoute>('/v1/routes', {
      method: 'POST',
      body: JSON.stringify({ origin, destination }),
    });
  },

  async createSession(routeId: string): Promise<NavigationSession> {
    return request<NavigationSession>('/v1/navigation/sessions', {
      method: 'POST',
      body: JSON.stringify({ routeId }),
    });
  },

  async updateSession(
    sessionId: string,
    state: 'active' | 'paused',
    routeId?: string,
  ): Promise<NavigationSession> {
    return request<NavigationSession>(`/v1/navigation/sessions/${sessionId}`, {
      method: 'PATCH',
      body: JSON.stringify({ state, routeId }),
    });
  },

  async endSession(sessionId: string): Promise<void> {
    return request<void>(`/v1/navigation/sessions/${sessionId}`, {
      method: 'DELETE',
    });
  },

  async localize(
    sessionId: string,
    currentLocation: Coordinate,
    accuracyMeters: number,
    headingDegrees?: number,
  ): Promise<LocalizationEstimate> {
    return request<LocalizationEstimate>(`/v1/navigation/sessions/${sessionId}/localize`, {
      method: 'POST',
      body: JSON.stringify({
        currentLocation,
        accuracyMeters,
        headingDegrees,
      }),
    });
  },
};
