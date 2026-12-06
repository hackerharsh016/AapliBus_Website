import { Capacitor } from '@capacitor/core';
import { calculateDistanceKm } from '@/lib/utils';
import type { NearbyStopResult, StopSummary } from '@/db/types';
import type { LocationPermissionState, UserCoordinates } from '@/types/app';

export async function checkLocationPermission(): Promise<LocationPermissionState> {
  try {
    if (Capacitor.isNativePlatform()) {
      const { Geolocation } = await import('@capacitor/geolocation');
      const status = await Geolocation.checkPermissions();
      if (status.location === 'granted' || status.coarseLocation === 'granted') {
        return 'granted';
      }
      if (status.location === 'denied') return 'denied';
      return 'prompt';
    }

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      return 'unavailable';
    }
    if ('permissions' in navigator && typeof navigator.permissions.query === 'function') {
      const result = await navigator.permissions.query({ name: 'geolocation' });
      if (result.state === 'granted') return 'granted';
      if (result.state === 'denied') return 'denied';
      return 'prompt';
    }
    return 'prompt';
  } catch {
    return 'prompt';
  }
}

export async function getCurrentUserPosition(): Promise<{
  coords?: UserCoordinates;
  permission: LocationPermissionState;
}> {
  try {
    if (Capacitor.isNativePlatform()) {
      const { Geolocation } = await import('@capacitor/geolocation');
      const perm = await Geolocation.requestPermissions();
      if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
        return { permission: 'denied' };
      }
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: false,
        timeout: 10000,
      });
      return {
        permission: 'granted',
        coords: {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          timestamp: pos.timestamp,
        },
      };
    }

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      return { permission: 'unavailable' };
    }

    const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 60000,
      });
    });

    return {
      permission: 'granted',
      coords: {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
        timestamp: pos.timestamp,
      },
    };
  } catch (err) {
    if (
      typeof GeolocationPositionError !== 'undefined' &&
      err instanceof GeolocationPositionError &&
      err.code === err.PERMISSION_DENIED
    ) {
      return { permission: 'denied' };
    }
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (msg.includes('denied') || msg.includes('permission')) {
      return { permission: 'denied' };
    }
    return { permission: 'unavailable' };
  }
}

/**
 * Computes nearby stops ONLY from stops that have verified non-null coordinates.
 * Never fabricates coordinates or distances when latitude/longitude are null.
 */
export function findNearbyStopsWithCoordinates(
  stops: StopSummary[],
  userCoords: UserCoordinates,
  limit = 8,
): {
  nearby: NearbyStopResult[];
  stopsWithCoordinatesCount: number;
} {
  const withCoords = stops.filter(
    (s): s is StopSummary & { latitude: number; longitude: number } =>
      typeof s.latitude === 'number' &&
      Number.isFinite(s.latitude) &&
      typeof s.longitude === 'number' &&
      Number.isFinite(s.longitude),
  );

  if (withCoords.length === 0) {
    return { nearby: [], stopsWithCoordinatesCount: 0 };
  }

  const nearby = withCoords
    .map((stop) => ({
      stop,
      distance_km: calculateDistanceKm(
        userCoords.latitude,
        userCoords.longitude,
        stop.latitude,
        stop.longitude,
      ),
    }))
    .sort((a, b) => a.distance_km - b.distance_km)
    .slice(0, limit);

  return {
    nearby,
    stopsWithCoordinatesCount: withCoords.length,
  };
}
