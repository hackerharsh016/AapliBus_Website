import {
  CapacitorSQLite,
  SQLiteConnection,
  type SQLiteDBConnection,
} from '@capacitor-community/sqlite';
import {
  buildDestinationGroups,
  buildStopDetail,
  buildStopSummaries,
  filterAndBuildBusSearchResults,
  normalizeTimetableJson,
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

const SQLITE_DB_NAME = 'aaplibus_kmt_native';

const CREATE_SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS dataset_metadata (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bus_stops (
  stop_id TEXT PRIMARY KEY,
  stop_name_english TEXT NOT NULL,
  stop_name_marathi TEXT NOT NULL,
  latitude REAL,
  longitude REAL,
  source_file_id INTEGER NOT NULL,
  source_file TEXT NOT NULL,
  source_record_index INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS timetable_routes (
  route_id INTEGER PRIMARY KEY,
  stop_id TEXT NOT NULL REFERENCES bus_stops(stop_id) ON DELETE CASCADE,
  destination_english TEXT NOT NULL,
  destination_marathi TEXT NOT NULL,
  source_order INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_routes_stop_id ON timetable_routes(stop_id);

CREATE TABLE IF NOT EXISTS bus_departures (
  departure_id INTEGER PRIMARY KEY,
  route_id INTEGER NOT NULL REFERENCES timetable_routes(route_id) ON DELETE CASCADE,
  time_hhmm TEXT NOT NULL,
  time_minutes INTEGER NOT NULL,
  source_order INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_departures_route_id ON bus_departures(route_id);
CREATE INDEX IF NOT EXISTS idx_departures_minutes ON bus_departures(time_minutes);

CREATE TABLE IF NOT EXISTS departure_notes (
  note_id INTEGER PRIMARY KEY,
  route_id INTEGER NOT NULL REFERENCES timetable_routes(route_id) ON DELETE CASCADE,
  time_hhmm TEXT,
  note_english TEXT,
  note_marathi TEXT,
  source_order INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_notes_route_id ON departure_notes(route_id);

CREATE TABLE IF NOT EXISTS reconstructed_routes (
  id TEXT PRIMARY KEY,
  destination TEXT NOT NULL,
  destination_marathi TEXT,
  bus_or_trip_id TEXT,
  stop_sequence TEXT NOT NULL,
  confidence REAL NOT NULL,
  verification_status TEXT NOT NULL,
  source_references TEXT NOT NULL
);
`;

export class CapacitorSqliteAdapter implements TimetableStorageAdapter {
  readonly engineName = 'capacitor-sqlite' as const;
  private sqlite = new SQLiteConnection(CapacitorSQLite);
  private db: SQLiteDBConnection | null = null;
  private readonly datasetUrl: string;

  constructor(options?: { datasetUrl?: string }) {
    this.datasetUrl = options?.datasetUrl ?? '/data/aaplibus_kmt_timetable.json';
  }

  private async getDb(): Promise<SQLiteDBConnection> {
    if (this.db) return this.db;
    const isConsistent = await this.sqlite.checkConnectionsConsistency();
    const isConnected = (await this.sqlite.isConnection(SQLITE_DB_NAME, false)).result;
    if (isConsistent.result && isConnected) {
      this.db = await this.sqlite.retrieveConnection(SQLITE_DB_NAME, false);
    } else {
      this.db = await this.sqlite.createConnection(
        SQLITE_DB_NAME,
        false,
        'no-encryption',
        1,
        false,
      );
    }
    await this.db.open();
    await this.db.execute(CREATE_SCHEMA_SQL);
    return this.db;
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

    const response = await fetch(this.datasetUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch bundled KMT JSON (${response.status})`);
    }
    const rawJson = (await response.json()) as RawTimetableJson;
    await this.reimportFromJson(rawJson);
  }

  async reimportFromJson(json: RawTimetableJson): Promise<void> {
    const db = await this.getDb();
    const normalized = normalizeTimetableJson(json);

    await db.execute(`
      DELETE FROM reconstructed_routes;
      DELETE FROM departure_notes;
      DELETE FROM bus_departures;
      DELETE FROM timetable_routes;
      DELETE FROM bus_stops;
      DELETE FROM dataset_metadata;
    `);

    const set: Array<{ statement: string; values: unknown[] }> = [];
    set.push({
      statement: 'INSERT INTO dataset_metadata (key, value) VALUES (?, ?)',
      values: ['active_dataset', JSON.stringify(normalized.metadata)],
    });

    for (const s of normalized.stops) {
      set.push({
        statement:
          'INSERT INTO bus_stops (stop_id, stop_name_english, stop_name_marathi, latitude, longitude, source_file_id, source_file, source_record_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        values: [
          s.stop_id,
          s.stop_name_english,
          s.stop_name_marathi,
          s.latitude,
          s.longitude,
          s.source_file_id,
          s.source_file,
          s.source_record_index,
        ],
      });
    }

    for (const r of normalized.routes) {
      set.push({
        statement:
          'INSERT INTO timetable_routes (route_id, stop_id, destination_english, destination_marathi, source_order) VALUES (?, ?, ?, ?, ?)',
        values: [
          r.route_id,
          r.stop_id,
          r.destination_english,
          r.destination_marathi,
          r.source_order,
        ],
      });
    }

    for (const d of normalized.departures) {
      set.push({
        statement:
          'INSERT INTO bus_departures (departure_id, route_id, time_hhmm, time_minutes, source_order) VALUES (?, ?, ?, ?, ?)',
        values: [
          d.departure_id,
          d.route_id,
          d.time_hhmm,
          d.time_minutes,
          d.source_order,
        ],
      });
    }

    for (const n of normalized.notes) {
      set.push({
        statement:
          'INSERT INTO departure_notes (note_id, route_id, time_hhmm, note_english, note_marathi, source_order) VALUES (?, ?, ?, ?, ?, ?)',
        values: [
          n.note_id,
          n.route_id,
          n.time_hhmm,
          n.note_english,
          n.note_marathi,
          n.source_order,
        ],
      });
    }

    for (const rec of normalized.reconstructedRoutes) {
      set.push({
        statement:
          'INSERT INTO reconstructed_routes (id, destination, destination_marathi, bus_or_trip_id, stop_sequence, confidence, verification_status, source_references) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        values: [
          rec.id,
          rec.destination,
          rec.destination_marathi ?? null,
          rec.bus_or_trip_id ?? null,
          JSON.stringify(rec.stop_sequence),
          rec.confidence,
          rec.verification_status,
          JSON.stringify(rec.source_references),
        ],
      });
    }

    await db.executeSet(set, true);
  }

  async getMetadata(): Promise<DatasetMetadataRecord | null> {
    const db = await this.getDb();
    const res = await db.query(
      'SELECT value FROM dataset_metadata WHERE key = ? LIMIT 1',
      ['active_dataset'],
    );
    const row = res.values?.[0] as { value?: string } | undefined;
    if (!row?.value) return null;
    return JSON.parse(row.value) as DatasetMetadataRecord;
  }

  async getIntegrityReport(): Promise<StorageIntegrityReport> {
    const db = await this.getDb();
    const countOf = async (table: string): Promise<number> => {
      const res = await db.query(`SELECT COUNT(*) AS cnt FROM ${table}`);
      return Number((res.values?.[0] as { cnt?: number } | undefined)?.cnt ?? 0);
    };

    const [stopCount, routeCount, departureCount, noteCount, reconstructedRouteCount] =
      await Promise.all([
        countOf('bus_stops'),
        countOf('timetable_routes'),
        countOf('bus_departures'),
        countOf('departure_notes'),
        countOf('reconstructed_routes'),
      ]);

    return {
      stopCount,
      routeCount,
      departureCount,
      noteCount,
      reconstructedRouteCount,
      isValid: stopCount > 0 && routeCount > 0 && departureCount > 0,
    };
  }

  private async fetchAllTables(): Promise<{
    stops: BusStopRecord[];
    routes: TimetableRouteRecord[];
    departures: BusDepartureRecord[];
    notes: DepartureNoteRecord[];
  }> {
    const db = await this.getDb();
    const [stopsRes, routesRes, depsRes, notesRes] = await Promise.all([
      db.query('SELECT * FROM bus_stops ORDER BY stop_id'),
      db.query('SELECT * FROM timetable_routes ORDER BY route_id'),
      db.query('SELECT * FROM bus_departures ORDER BY departure_id'),
      db.query('SELECT * FROM departure_notes ORDER BY note_id'),
    ]);

    return {
      stops: (stopsRes.values ?? []) as BusStopRecord[],
      routes: (routesRes.values ?? []) as TimetableRouteRecord[],
      departures: (depsRes.values ?? []) as BusDepartureRecord[],
      notes: (notesRes.values ?? []) as DepartureNoteRecord[],
    };
  }

  async getAllStops(): Promise<StopSummary[]> {
    const { stops, routes, departures } = await this.fetchAllTables();
    return buildStopSummaries(stops, routes, departures);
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
    const db = await this.getDb();
    const stopRes = await db.query(
      'SELECT * FROM bus_stops WHERE LOWER(stop_id) = LOWER(?) LIMIT 1',
      [stopId.trim()],
    );
    const stop = stopRes.values?.[0] as BusStopRecord | undefined;
    if (!stop) return null;

    const [routesRes, depsRes, notesRes] = await Promise.all([
      db.query(
        'SELECT * FROM timetable_routes WHERE stop_id = ? ORDER BY source_order',
        [stop.stop_id],
      ),
      db.query(
        'SELECT d.* FROM bus_departures d JOIN timetable_routes r ON r.route_id = d.route_id WHERE r.stop_id = ? ORDER BY d.departure_id',
        [stop.stop_id],
      ),
      db.query(
        'SELECT n.* FROM departure_notes n JOIN timetable_routes r ON r.route_id = n.route_id WHERE r.stop_id = ? ORDER BY n.note_id',
        [stop.stop_id],
      ),
    ]);

    return buildStopDetail(
      stop,
      (routesRes.values ?? []) as TimetableRouteRecord[],
      (depsRes.values ?? []) as BusDepartureRecord[],
      (notesRes.values ?? []) as DepartureNoteRecord[],
    );
  }

  async searchBuses(params: {
    stopId?: string;
    destinationQuery?: string;
    fromMinutes?: number;
    sortMode?: 'chronological' | 'source';
  }): Promise<BusSearchResult[]> {
    const { stops, routes, departures, notes } = await this.fetchAllTables();
    return filterAndBuildBusSearchResults(stops, routes, departures, notes, params);
  }

  async getAllDestinations(): Promise<DestinationGroup[]> {
    const { stops, routes, departures, notes } = await this.fetchAllTables();
    return buildDestinationGroups(stops, routes, departures, notes);
  }

  async getReconstructedRoutes(
    destinationQuery?: string,
  ): Promise<ReconstructedRouteRecord[]> {
    const db = await this.getDb();
    const res = await db.query('SELECT * FROM reconstructed_routes');
    const rows = (res.values ?? []) as Array<{
      id: string;
      destination: string;
      destination_marathi: string | null;
      bus_or_trip_id: string | null;
      stop_sequence: string;
      confidence: number;
      verification_status: ReconstructedRouteRecord['verification_status'];
      source_references: string;
    }>;

    const mapped: ReconstructedRouteRecord[] = rows.map((row) => ({
      id: row.id,
      destination: row.destination,
      destination_marathi: row.destination_marathi,
      bus_or_trip_id: row.bus_or_trip_id,
      stop_sequence: JSON.parse(row.stop_sequence),
      confidence: row.confidence,
      verification_status: row.verification_status,
      source_references: JSON.parse(row.source_references),
    }));

    const q = destinationQuery?.trim().toLowerCase() ?? '';
    if (!q) return mapped;
    return mapped.filter(
      (r) =>
        r.destination.toLowerCase().includes(q) ||
        (r.destination_marathi?.toLowerCase().includes(q) ?? false),
    );
  }

  async importStopCoordinates(entries: CoordinateImportEntry[]): Promise<number> {
    const db = await this.getDb();
    let updated = 0;
    for (const entry of entries) {
      if (!Number.isFinite(entry.latitude) || !Number.isFinite(entry.longitude)) {
        continue;
      }
      const res = await db.run(
        'UPDATE bus_stops SET latitude = ?, longitude = ? WHERE stop_id = ?',
        [entry.latitude, entry.longitude, entry.stop_id],
      );
      if ((res.changes?.changes ?? 0) > 0) updated++;
    }

    if (updated > 0) {
      const meta = await this.getMetadata();
      if (meta) {
        await db.run('UPDATE dataset_metadata SET value = ? WHERE key = ?', [
          JSON.stringify({ ...meta, coordinates_included: true }),
          'active_dataset',
        ]);
      }
    }
    return updated;
  }
}
