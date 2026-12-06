import { create } from 'zustand';
import { getTimetableRepository } from '@/db/repository';
import type {
  DatasetMetadataRecord,
  StopSummary,
  StorageIntegrityReport,
} from '@/db/types';
import {
  checkLocationPermission,
  getCurrentUserPosition,
} from '@/services/location-service';
import type {
  Language,
  LocationPermissionState,
  StorageEngineType,
  UserCoordinates,
} from '@/types/app';

const LANGUAGE_STORAGE_KEY = 'aaplibus_language';
const REDUCED_BLUR_KEY = 'aaplibus_reduced_blur';

function loadSavedLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return saved === 'mr' ? 'mr' : 'en';
  } catch {
    return 'en';
  }
}

function loadSavedReducedBlur(): boolean {
  try {
    return localStorage.getItem(REDUCED_BLUR_KEY) === 'true';
  } catch {
    return false;
  }
}

interface AppState {
  language: Language;
  reducedBlur: boolean;
  isOnline: boolean;
  dbReady: boolean;
  dbLoading: boolean;
  dbError: string | null;
  storageEngine: StorageEngineType | null;
  metadata: DatasetMetadataRecord | null;
  integrity: StorageIntegrityReport | null;
  stops: StopSummary[];
  locationPermission: LocationPermissionState;
  userCoords: UserCoordinates | null;

  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  setReducedBlur: (enabled: boolean) => void;
  setOnlineStatus: (online: boolean) => void;
  initializeApp: () => Promise<void>;
  reverifyDatabase: () => Promise<boolean>;
  checkLocationStatus: () => Promise<void>;
  requestUserLocation: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  language: loadSavedLanguage(),
  reducedBlur: loadSavedReducedBlur(),
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  dbReady: false,
  dbLoading: false,
  dbError: null,
  storageEngine: null,
  metadata: null,
  integrity: null,
  stops: [],
  locationPermission: 'prompt',
  userCoords: null,

  setLanguage: (language) => {
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore storage failures in restricted contexts
    }
    set({ language });
  },

  toggleLanguage: () => {
    const next: Language = get().language === 'en' ? 'mr' : 'en';
    get().setLanguage(next);
  },

  setReducedBlur: (reducedBlur) => {
    try {
      localStorage.setItem(REDUCED_BLUR_KEY, String(reducedBlur));
    } catch {
      // Ignore
    }
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.reducedBlur = String(reducedBlur);
    }
    set({ reducedBlur });
  },

  setOnlineStatus: (isOnline) => set({ isOnline }),

  initializeApp: async () => {
    if (get().dbLoading || get().dbReady) return;

    if (typeof document !== 'undefined') {
      document.documentElement.dataset.reducedBlur = String(get().reducedBlur);
    }

    set({ dbLoading: true, dbError: null });
    try {
      const repo = await getTimetableRepository();
      const [metadata, integrity, stops] = await Promise.all([
        repo.getMetadata(),
        repo.getIntegrityReport(),
        repo.getAllStops(),
      ]);

      set({
        dbReady: true,
        dbLoading: false,
        storageEngine: repo.engineName,
        metadata,
        integrity,
        stops,
      });
    } catch (err) {
      set({
        dbLoading: false,
        dbError:
          err instanceof Error ? err.message : 'Unable to initialize offline database',
      });
    }
  },

  reverifyDatabase: async () => {
    const repo = await getTimetableRepository();
    const [metadata, integrity, stops] = await Promise.all([
      repo.getMetadata(),
      repo.getIntegrityReport(),
      repo.getAllStops(),
    ]);
    set({ metadata, integrity, stops });
    return integrity.isValid;
  },

  checkLocationStatus: async () => {
    const permission = await checkLocationPermission();
    set({ locationPermission: permission });
  },

  requestUserLocation: async () => {
    set({ locationPermission: 'checking' });
    const result = await getCurrentUserPosition();
    set({
      locationPermission: result.permission,
      userCoords: result.coords ?? null,
    });
  },
}));
