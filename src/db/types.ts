export interface BusStopRecord {
  stop_id: string;
  stop_name_english: string;
  stop_name_marathi: string;
  latitude: number | null;
  longitude: number | null;
  source_file_id: number;
  source_file: string;
  source_record_index: number;
}

export interface TimetableRouteRecord {
  route_id: number;
  stop_id: string;
  destination_english: string;
  destination_marathi: string;
  source_order: number;
}

export interface BusDepartureRecord {
  departure_id: number;
  route_id: number;
  time_hhmm: string;
  time_minutes: number;
  source_order: number;
}

export interface DepartureNoteRecord {
  note_id: number;
  route_id: number;
  time_hhmm: string | null;
  note_english: string | null;
  note_marathi: string | null;
  source_order: number;
}

export type RouteVerificationStatus = 'Verified' | 'Inferred' | 'Needs Review';

export interface ReconstructedStopSequenceItem {
  stop_order: number;
  stop_id?: string | null;
  stop_name_english: string;
  stop_name_marathi?: string | null;
  arrival_time?: string | null;
  departure_time?: string | null;
}

export interface ReconstructedRouteRecord {
  id: string;
  destination: string;
  destination_marathi?: string | null;
  bus_or_trip_id?: string | null;
  stop_sequence: ReconstructedStopSequenceItem[];
  confidence: number;
  verification_status: RouteVerificationStatus;
  source_references: string[];
}

export interface DatasetMetadataRecord {
  dataset_name: string;
  version: string;
  import_timestamp: string;
  created_utc: string;
  source_archive: string;
  source_file_count: number;
  stop_record_count: number;
  unique_english_stop_labels: number;
  route_destination_record_count: number;
  departure_entry_count: number;
  note_entry_count: number;
  coordinates_included: boolean;
  route_sequences_inferred: boolean;
  important_note: string;
}

export interface RawTimetableJson {
  dataset_metadata: {
    dataset_name: string;
    created_utc: string;
    source_archive: string;
    source_file_count: number;
    stop_record_count: number;
    unique_english_stop_labels: number;
    route_destination_record_count: number;
    departure_entry_count: number;
    note_entry_count: number;
    coordinates_included: boolean;
    route_sequences_inferred: boolean;
    important_note: string;
  };
  source_files: Array<{
    source_file: string;
    sha256: string;
    bus_timetable_records: number;
  }>;
  bus_stops: Array<{
    stop_id: string;
    stop_name_marathi: string;
    stop_name_english: string;
    coordinates: { latitude: number; longitude: number } | null;
    source_file: string;
    source_record_index: number;
    routes: Array<{
      route_id: number;
      destination_marathi: string;
      destination_english: string;
      timings: string[];
      notes: Array<{
        time?: string | null;
        note_marathi?: string | null;
        note_english?: string | null;
      }>;
    }>;
  }>;
  reconstructed_routes?: ReconstructedRouteRecord[];
}

export interface StopSummary extends BusStopRecord {
  route_count: number;
  departure_count: number;
}

export interface RouteWithDepartures extends TimetableRouteRecord {
  departures: BusDepartureRecord[];
  notes: DepartureNoteRecord[];
}

export interface StopDetail {
  stop: BusStopRecord;
  routes: RouteWithDepartures[];
}

export interface BusSearchResult {
  departure: BusDepartureRecord;
  route: TimetableRouteRecord;
  stop: BusStopRecord;
  matching_notes: DepartureNoteRecord[];
  route_notes: DepartureNoteRecord[];
}

export interface DestinationStopEntry {
  stop: BusStopRecord;
  route: TimetableRouteRecord;
  departure_count: number;
  first_departure_hhmm: string | null;
  last_departure_hhmm: string | null;
  note_count: number;
}

export interface DestinationGroup {
  key: string;
  destination_english: string;
  destination_marathi: string;
  stops: DestinationStopEntry[];
  total_departures: number;
}

export interface NearbyStopResult {
  stop: StopSummary;
  distance_km: number;
}

export interface CoordinateImportEntry {
  stop_id: string;
  latitude: number;
  longitude: number;
}

export interface StorageIntegrityReport {
  stopCount: number;
  routeCount: number;
  departureCount: number;
  noteCount: number;
  reconstructedRouteCount: number;
  isValid: boolean;
}

/**
 * Shared database interface implemented identically by IndexedDBAdapter (Web/PWA)
 * and CapacitorSqliteAdapter (Android native SQLite).
 */
export interface TimetableStorageAdapter {
  readonly engineName: 'indexeddb' | 'capacitor-sqlite';
  initialize(): Promise<void>;
  getMetadata(): Promise<DatasetMetadataRecord | null>;
  getIntegrityReport(): Promise<StorageIntegrityReport>;
  reimportFromJson(json: RawTimetableJson): Promise<void>;
  getAllStops(): Promise<StopSummary[]>;
  getStopDetail(stopId: string): Promise<StopDetail | null>;
  searchStops(query: string): Promise<StopSummary[]>;
  searchBuses(params: {
    stopId?: string;
    destinationQuery?: string;
    fromMinutes?: number;
    sortMode?: 'chronological' | 'source';
  }): Promise<BusSearchResult[]>;
  getAllDestinations(): Promise<DestinationGroup[]>;
  getReconstructedRoutes(destinationQuery?: string): Promise<ReconstructedRouteRecord[]>;
  importStopCoordinates(entries: CoordinateImportEntry[]): Promise<number>;
}
