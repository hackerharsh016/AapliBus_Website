export type Language = 'en' | 'mr';

export type ThemeMode = 'light' | 'dark' | 'system';

export type ResolvedTheme = 'light' | 'dark';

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
