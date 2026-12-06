export type Language = 'en' | 'mr';

export type LocationPermissionState =
  | 'prompt'
  | 'granted'
  | 'denied'
  | 'unavailable'
  | 'checking';

export type StorageEngineType = 'indexeddb' | 'capacitor-sqlite';

export interface UserCoordinates {
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp: number;
}
