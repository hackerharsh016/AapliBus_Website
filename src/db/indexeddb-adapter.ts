import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  buildDestinationGroups,
  buildStopDetail,
  buildStopSummaries,
  filterAndBuildBusSearchResults,
  normalizeTimetableJson,
  type NormalizedDataset,
} from './normalizer';
import type {
  BusDepartureRecord,
  BusSearchResult,
  BusStopRecord,
  CoordinateImportEntry,
  DatasetMetadataRecord,
  DepartureNoteRecord,
  DestinationGroup,
  RawTimetableJson,
  ReconstructedRouteRecord,
  StopDetail,
  StopSummary,
  StorageIntegrityReport,
  TimetableRouteRecord,
  TimetableStorageAdapter,
} from './types';

interface AapliBusIDBSchema extends DBSchema {
  dataset_metadata: {
    key: string;
    value: { key: string; data: DatasetMetadataRecord };
  };
  bus_stops: {
    key: string;
    value: BusStopRecord;
  };
  timetable_routes: {
    key: number;
    value: TimetableRouteRecord;
    indexes: { by_stop_id: string };
  };
  bus_departures: {
    key: number;
    value: BusDepartureRecord;
    indexes: { by_route_id: number };
  };
  departure_notes: {
    key: number;
    value: DepartureNoteRecord;
    indexes: { by_route_id: number };
  };
  reconstructed_routes: {
    key: string;
    value: ReconstructedRouteRecord;
  };
}

const DB_NAME = 'aaplibus_kmt_db';
const DB_VERSION = 1;
const METADATA_KEY = 'active_dataset';

export class IndexedDBAdapter implements TimetableStorageAdapter {
  readonly engineName = 'indexeddb' as const;
  private db: IDBPDatabase<AapliBusIDBSchema> | null = null;
  private readonly datasetUrl: string;
  private readonly initialJson?: RawTimetableJson;

  // In-memory read-through cache eliminates redundant 6,285-row IDB scans
  private cachedDataset: NormalizedDataset | null = null;
  private cachedStopSummaries: StopSummary[] | null = null;
  private cachedDestinations: DestinationGroup[] | null = null;

  constructor(options?: { datasetUrl?: string; initialJson?: RawTimetableJson }) {
    this.datasetUrl = options?.datasetUrl ?? '/data/aaplibus_kmt_timetable.json';
    this.initialJson = options?.initialJson;
  }

  private async getDb(): Promise<IDBPDatabase<AapliBusIDBSchema>> {
    if (this.db) return this.db;
    this.db = await openDB<AapliBusIDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('dataset_metadata')) {
          db.createObjectStore('dataset_metadata', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('bus_stops')) {
          db.createObjectStore('bus_stops', { keyPath: 'stop_id' });
        }
        if (!db.objectStoreNames.contains('timetable_routes')) {
          const routesStore = db.createObjectStore('timetable_routes', {
            keyPath: 'route_id',
          });
          routesStore.createIndex('by_stop_id', 'stop_id');
        }
        if (!db.objectStoreNames.contains('bus_departures')) {
          const depsStore = db.createObjectStore('bus_departures', {
            keyPath: 'departure_id',
          });
          depsStore.createIndex('by_route_id', 'route_id');
        }
        if (!db.objectStoreNames.contains('departure_notes')) {
          const notesStore = db.createObjectStore('departure_notes', {
            keyPath: 'note_id',
          });
          notesStore.createIndex('by_route_id', 'route_id');
        }
        if (!db.objectStoreNames.contains('reconstructed_routes')) {
          db.createObjectStore('reconstructed_routes', { keyPath: 'id' });
        }
      },
    });
    return this.db;
  }

  private clearMemoryCache(): void {
    this.cachedDataset = null;
    this.cachedStopSummaries = null;
    this.cachedDestinations = null;
  }

  private async getCachedTables(): Promise<NormalizedDataset> {
    if (this.cachedDataset) return this.cachedDataset;
    const db = await this.getDb();
    const [metaEntry, stops, routes, departures, notes, reconstructedRoutes] =
      await Promise.all([
        db.get('dataset_metadata', METADATA_KEY),
        db.getAll('bus_stops'),
        db.getAll('timetable_routes'),
        db.getAll('bus_departures'),
        db.getAll('departure_notes'),
        db.getAll('reconstructed_routes'),
      ]);

    const fallbackMetadata: DatasetMetadataRecord = {
      dataset_name: 'AapliBus KMT Timetable Dataset',
      version: '1.0',
      import_timestamp: new Date().toISOString(),
      created_utc: '',
      source_archive: '',
      source_file_count: 0,
      stop_record_count: stops.length,
      unique_english_stop_labels: stops.length,
      route_destination_record_count: routes.length,
      departure_entry_count: departures.length,
      note_entry_count: notes.length,
      coordinates_included: false,
      route_sequences_inferred: false,
      important_note: '',
    };

    this.cachedDataset = {
      metadata: metaEntry?.data ?? fallbackMetadata,
      stops,
      routes,
      departures,
      notes,
      reconstructedRoutes,
    };
    return this.cachedDataset;
  }

  async initialize(): Promise<void> {
    await this.getDb();
    const integrity = await this.getIntegrityReport();
    const meta = await this.getMetadata();

    if (
      meta &&
      integrity.isValid &&
      integrity.stopCount === meta.stop_record_count &&
      integrity.routeCount === meta.route_destination_record_count &&
      integrity.departureCount === meta.departure_entry_count
    ) {
      return;
    }

    const rawJson = this.initialJson ?? (await this.fetchBundledJson());
    await this.reimportFromJson(rawJson);
  }

  private async fetchBundledJson(): Promise<RawTimetableJson> {
    const response = await fetch(this.datasetUrl);
    if (!response.ok) {
      throw new Error(
        `Failed to load KMT timetable dataset (${response.status} ${response.statusText})`,
      );
    }
    return (await response.json()) as RawTimetableJson;
  }

  async reimportFromJson(json: RawTimetableJson): Promise<void> {
    const db = await this.getDb();
    const normalized = normalizeTimetableJson(json);

    const tx = db.transaction(
      [
        'dataset_metadata',
        'bus_stops',
        'timetable_routes',
        'bus_departures',
        'departure_notes',
        'reconstructed_routes',
      ],
      'readwrite',
    );

    await Promise.all([
      tx.objectStore('dataset_metadata').clear(),
      tx.objectStore('bus_stops').clear(),
      tx.objectStore('timetable_routes').clear(),
      tx.objectStore('bus_departures').clear(),
      tx.objectStore('departure_notes').clear(),
      tx.objectStore('reconstructed_routes').clear(),
    ]);

    void tx
      .objectStore('dataset_metadata')
      .put({ key: METADATA_KEY, data: normalized.metadata });

    const stopsStore = tx.objectStore('bus_stops');
    for (const stop of normalized.stops) {
      void stopsStore.put(stop);
    }

    const routesStore = tx.objectStore('timetable_routes');
    for (const route of normalized.routes) {
      void routesStore.put(route);
    }

    const depsStore = tx.objectStore('bus_departures');
    for (const dep of normalized.departures) {
      void depsStore.put(dep);
    }

    const notesStore = tx.objectStore('departure_notes');
    for (const note of normalized.notes) {
      void notesStore.put(note);
    }

    const reconstructedStore = tx.objectStore('reconstructed_routes');
    for (const rec of normalized.reconstructedRoutes) {
      void reconstructedStore.put(rec);
    }

    await tx.done;

    this.cachedDataset = normalized;
    this.cachedStopSummaries = null;
    this.cachedDestinations = null;
  }

  async getMetadata(): Promise<DatasetMetadataRecord | null> {
    if (this.cachedDataset) return this.cachedDataset.metadata;
    const db = await this.getDb();
    const entry = await db.get('dataset_metadata', METADATA_KEY);
    return entry?.data ?? null;
  }

  async getIntegrityReport(): Promise<StorageIntegrityReport> {
    if (this.cachedDataset) {
      const d = this.cachedDataset;
      return {
        stopCount: d.stops.length,
        routeCount: d.routes.length,
        departureCount: d.departures.length,
        noteCount: d.notes.length,
        reconstructedRouteCount: d.reconstructedRoutes.length,
        isValid: d.stops.length > 0 && d.routes.length > 0 && d.departures.length > 0,
      };
    }

    const db = await this.getDb();
    const [stopCount, routeCount, departureCount, noteCount, reconstructedRouteCount] =
      await Promise.all([
        db.count('bus_stops'),
        db.count('timetable_routes'),
        db.count('bus_departures'),
        db.count('departure_notes'),
        db.count('reconstructed_routes'),
      ]);

    const isValid = stopCount > 0 && routeCount > 0 && departureCount > 0;
    return {
      stopCount,
      routeCount,
      departureCount,
      noteCount,
      reconstructedRouteCount,
      isValid,
    };
  }

  async getAllStops(): Promise<StopSummary[]> {
    if (this.cachedStopSummaries) return this.cachedStopSummaries;
    const { stops, routes, departures } = await this.getCachedTables();
    this.cachedStopSummaries = buildStopSummaries(stops, routes, departures);
    return this.cachedStopSummaries;
  }

  async searchStops(query: string): Promise<StopSummary[]> {
    const allStops = await this.getAllStops();
    const q = query.trim().toLowerCase();
    if (!q) return allStops;
    return allStops.filter(
      (s) =>
        s.stop_name_english.toLowerCase().includes(q) ||
        s.stop_name_marathi.toLowerCase().includes(q) ||
        s.stop_id.toLowerCase().includes(q),
    );
  }

  async getStopDetail(stopId: string): Promise<StopDetail | null> {
    const { stops, routes, departures, notes } = await this.getCachedTables();
    const targetId = stopId.trim().toLowerCase();
    const stop = stops.find((s) => s.stop_id.toLowerCase() === targetId);
    if (!stop) return null;
    return buildStopDetail(stop, routes, departures, notes);
  }

  async searchBuses(params: {
    stopId?: string;
    destinationQuery?: string;
    fromMinutes?: number;
    sortMode?: 'chronological' | 'source';
  }): Promise<BusSearchResult[]> {
    const { stops, routes, departures, notes } = await this.getCachedTables();
    return filterAndBuildBusSearchResults(stops, routes, departures, notes, params);
  }

  async getAllDestinations(): Promise<DestinationGroup[]> {
    if (this.cachedDestinations) return this.cachedDestinations;
    const { stops, routes, departures, notes } = await this.getCachedTables();
    this.cachedDestinations = buildDestinationGroups(
      stops,
      routes,
      departures,
      notes,
    );
    return this.cachedDestinations;
  }

  async getReconstructedRoutes(
    destinationQuery?: string,
  ): Promise<ReconstructedRouteRecord[]> {
    const { reconstructedRoutes } = await this.getCachedTables();
    const q = destinationQuery?.trim().toLowerCase() ?? '';
    if (!q) return reconstructedRoutes;
    return reconstructedRoutes.filter(
      (r) =>
        r.destination.toLowerCase().includes(q) ||
        (r.destination_marathi?.toLowerCase().includes(q) ?? false),
    );
  }

  async importStopCoordinates(entries: CoordinateImportEntry[]): Promise<number> {
    const db = await this.getDb();
    const tx = db.transaction(['bus_stops', 'dataset_metadata'], 'readwrite');
    const store = tx.objectStore('bus_stops');
    let updated = 0;

    for (const entry of entries) {
      if (
        !Number.isFinite(entry.latitude) ||
        !Number.isFinite(entry.longitude)
      ) {
        continue;
      }
      const existing = await store.get(entry.stop_id);
      if (existing) {
        await store.put({
          ...existing,
          latitude: entry.latitude,
          longitude: entry.longitude,
        });
        updated++;
      }
    }

    if (updated > 0) {
      const metaEntry = await tx.objectStore('dataset_metadata').get(METADATA_KEY);
      if (metaEntry) {
        await tx.objectStore('dataset_metadata').put({
          key: METADATA_KEY,
          data: {
            ...metaEntry.data,
            coordinates_included: true,
          },
        });
      }
    }

    await tx.done;
    this.clearMemoryCache();
    return updated;
  }

  close(): void {
    this.db?.close();
    this.db = null;
    this.clearMemoryCache();
  }
}
