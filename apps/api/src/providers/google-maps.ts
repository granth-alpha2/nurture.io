import { randomUUID } from 'node:crypto';
import { bearingDegrees, distanceMeters, formatBearingInstruction, interpolate } from '../domain/geo.js';
import type { Coordinate, WalkingRoute } from '../domain/schemas.js';
import { SimulatedMapsProvider, simulatedRouteWarning } from './simulated-maps.js';

export interface PlaceResult {
  providerPlaceId: string;
  displayName: string;
  formattedAddress: string;
  location: Coordinate;
  attribution: string;
}

export class GoogleMapsProvider {
  readonly mode = 'SIMULATED' as const;
  private readonly fallback = new SimulatedMapsProvider();
  private readonly apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey ?? process.env.GOOGLE_MAPS_API_KEY ?? '';
  }

  async searchPlaces(query: string, near: Coordinate): Promise<PlaceResult[]> {
    if (!this.apiKey) {
      return this.fallback.searchPlaces(query, near);
    }

    try {
      const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(
        query,
      )}&location=${near.latitude},${near.longitude}&radius=5000&key=${this.apiKey}`;

      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (!res.ok) {
        return this.fallback.searchPlaces(query, near);
      }

      const data = await res.json() as {
        status?: string;
        results?: Array<{
          place_id: string;
          name: string;
          formatted_address: string;
          geometry?: { location?: { lat: number; lng: number } };
        }>;
      };

      if (data.status === 'OK' && Array.isArray(data.results) && data.results.length > 0) {
        return data.results.slice(0, 5).map((place) => ({
          providerPlaceId: place.place_id,
          displayName: place.name,
          formattedAddress: place.formatted_address,
          location: {
            latitude: place.geometry?.location?.lat ?? near.latitude,
            longitude: place.geometry?.location?.lng ?? near.longitude,
          },
          attribution: 'Google Maps Platform API',
        }));
      }
    } catch {
      // Fallback on network error or quota block
    }

    return this.fallback.searchPlaces(query, near);
  }

  async walkingRoute(origin: Coordinate, destination: Coordinate): Promise<WalkingRoute> {
    if (!this.apiKey) {
      return this.fallback.walkingRoute(origin, destination);
    }

    try {
      const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.latitude},${origin.longitude}&destination=${destination.latitude},${destination.longitude}&mode=walking&key=${this.apiKey}`;

      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (res.ok) {
        const data = await res.json() as {
          status?: string;
          routes?: Array<{
            legs?: Array<{
              distance?: { value: number };
              duration?: { value: number };
              steps?: Array<{
                html_instructions?: string;
                distance?: { value: number };
                start_location?: { lat: number; lng: number };
                end_location?: { lat: number; lng: number };
              }>;
            }>;
            overview_polyline?: { points?: string };
          }>;
        };

        if (data.status === 'OK' && data.routes?.[0]?.legs?.[0]) {
          const leg = data.routes[0].legs[0];
          const steps = (leg.steps ?? []).map((step, idx) => ({
            sequence: idx,
            instruction: (step.html_instructions ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() || 'Continue on route',
            maneuver: 'continue',
            distanceMeters: step.distance?.value ?? 50,
            crossing: false,
          }));

          return {
            routeId: randomUUID(),
            mode: this.mode,
            distanceMeters: leg.distance?.value ?? Math.round(distanceMeters(origin, destination)),
            durationSeconds: leg.duration?.value ?? Math.ceil(distanceMeters(origin, destination) / 1.2),
            path: [origin, destination],
            steps: steps.length > 0 ? steps : [{
              sequence: 0,
              instruction: formatBearingInstruction(bearingDegrees(origin, destination)),
              maneuver: 'continue',
              distanceMeters: Math.round(distanceMeters(origin, destination)),
              crossing: false,
            }],
            warning: simulatedRouteWarning,
          };
        }
      }
    } catch {
      // Fallback on error
    }

    return this.fallback.walkingRoute(origin, destination);
  }
}
