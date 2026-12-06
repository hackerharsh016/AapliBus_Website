import type { BusStopRecord } from '@/db/types';

export interface MapProviderStatus {
  provider: 'leaflet-ready';
  tilesAvailableOffline: boolean;
  verifiedStopCoordinateCount: number;
}

export interface MapStopMarker {
  stop_id: string;
  label: string;
  label_marathi: string;
  latitude: number;
  longitude: number;
}

/**
 * Map abstraction prepared for future Leaflet integration.
 * Does not assume online map tiles are available offline and only emits markers
 * for stops that have verified non-null coordinates.
 */
export function getMapProviderStatus(
  stops: BusStopRecord[],
  isOnline: boolean,
): MapProviderStatus {
  const verifiedStopCoordinateCount = stops.filter(
    (s) =>
      typeof s.latitude === 'number' &&
      Number.isFinite(s.latitude) &&
      typeof s.longitude === 'number' &&
      Number.isFinite(s.longitude),
  ).length;

  return {
    provider: 'leaflet-ready',
    tilesAvailableOffline: false && isOnline,
    verifiedStopCoordinateCount,
  };
}

export function extractVerifiedMapMarkers(stops: BusStopRecord[]): MapStopMarker[] {
  return stops
    .filter(
      (s): s is BusStopRecord & { latitude: number; longitude: number } =>
        typeof s.latitude === 'number' &&
        Number.isFinite(s.latitude) &&
        typeof s.longitude === 'number' &&
        Number.isFinite(s.longitude),
    )
    .map((s) => ({
      stop_id: s.stop_id,
      label: s.stop_name_english,
      label_marathi: s.stop_name_marathi,
      latitude: s.latitude,
      longitude: s.longitude,
    }));
}
