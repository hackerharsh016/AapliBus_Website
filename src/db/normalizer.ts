import { parseTimeMinutes } from '@/lib/utils';
import type {
  BusDepartureRecord,
  BusSearchResult,
  BusStopRecord,
  DatasetMetadataRecord,
  DepartureNoteRecord,
  DestinationGroup,
  RawTimetableJson,
  ReconstructedRouteRecord,
  RouteWithDepartures,
  StopDetail,
  StopSummary,
  TimetableRouteRecord,
} from './types';

export interface NormalizedDataset {
  metadata: DatasetMetadataRecord;
  stops: BusStopRecord[];
  routes: TimetableRouteRecord[];
  departures: BusDepartureRecord[];
  notes: DepartureNoteRecord[];
  reconstructedRoutes: ReconstructedRouteRecord[];
}

/**
 * Normalizes `aaplibus_kmt_timetable.json` into relational tables matching the SQLite schema,
 * preserving all 58 stop records (including duplicate English names), all 282 routes,
 * all 6,285 timing entries in original source order (including repeated times), and all 415 notes.
 */
export function normalizeTimetableJson(raw: RawTimetableJson): NormalizedDataset {
  const sourceFileIdMap = new Map<string, number>();
  raw.source_files.forEach((sf, index) => {
    sourceFileIdMap.set(sf.source_file, index + 1);
  });

  const stops: BusStopRecord[] = [];
  const routes: TimetableRouteRecord[] = [];
  const departures: BusDepartureRecord[] = [];
  const notes: DepartureNoteRecord[] = [];

  let nextRouteId = 1;
  let nextDepartureId = 1;
  let nextNoteId = 1;

  for (const rawStop of raw.bus_stops) {
    const sourceFileId = sourceFileIdMap.get(rawStop.source_file) ?? 0;

    stops.push({
      stop_id: rawStop.stop_id,
      stop_name_english: rawStop.stop_name_english,
      stop_name_marathi: rawStop.stop_name_marathi,
      latitude: rawStop.coordinates ? rawStop.coordinates.latitude : null,
      longitude: rawStop.coordinates ? rawStop.coordinates.longitude : null,
      source_file_id: sourceFileId,
      source_file: rawStop.source_file,
      source_record_index: rawStop.source_record_index,
    });

    rawStop.routes.forEach((rawRoute, routeIndex) => {
      const routeId = nextRouteId++;
      routes.push({
        route_id: routeId,
        stop_id: rawStop.stop_id,
        destination_english: rawRoute.destination_english,
        destination_marathi: rawRoute.destination_marathi,
        source_order: rawRoute.route_id ?? routeIndex + 1,
      });

      rawRoute.timings.forEach((timeHhmm, timingIndex) => {
        departures.push({
          departure_id: nextDepartureId++,
          route_id: routeId,
          time_hhmm: timeHhmm,
          time_minutes: parseTimeMinutes(timeHhmm),
          source_order: timingIndex + 1,
        });
      });

      rawRoute.notes.forEach((rawNote, noteIndex) => {
        notes.push({
          note_id: nextNoteId++,
          route_id: routeId,
          time_hhmm: rawNote.time ? rawNote.time : null,
          note_english: rawNote.note_english ?? null,
          note_marathi: rawNote.note_marathi ?? null,
          source_order: noteIndex + 1,
        });
      });
    });
  }

  const metadata: DatasetMetadataRecord = {
    dataset_name: raw.dataset_metadata.dataset_name,
    version: raw.dataset_metadata.created_utc,
    import_timestamp: new Date().toISOString(),
    created_utc: raw.dataset_metadata.created_utc,
    source_archive: raw.dataset_metadata.source_archive,
    source_file_count: raw.dataset_metadata.source_file_count,
    stop_record_count: stops.length,
    unique_english_stop_labels: raw.dataset_metadata.unique_english_stop_labels,
    route_destination_record_count: routes.length,
    departure_entry_count: departures.length,
    note_entry_count: notes.length,
    coordinates_included: raw.dataset_metadata.coordinates_included,
    route_sequences_inferred: raw.dataset_metadata.route_sequences_inferred,
    important_note: raw.dataset_metadata.important_note,
  };

  return {
    metadata,
    stops,
    routes,
    departures,
    notes,
    reconstructedRoutes: raw.reconstructed_routes ?? [],
  };
}

export function buildStopSummaries(
  stops: BusStopRecord[],
  routes: TimetableRouteRecord[],
  departures: BusDepartureRecord[],
): StopSummary[] {
  const routesByStop = new Map<string, number[]>();
  for (const r of routes) {
    const list = routesByStop.get(r.stop_id);
    if (list) list.push(r.route_id);
    else routesByStop.set(r.stop_id, [r.route_id]);
  }

  const depCountByRoute = new Map<number, number>();
  for (const d of departures) {
    depCountByRoute.set(d.route_id, (depCountByRoute.get(d.route_id) ?? 0) + 1);
  }

  return stops.map((stop) => {
    const stopRouteIds = routesByStop.get(stop.stop_id) ?? [];
    let departureCount = 0;
    for (const rid of stopRouteIds) {
      departureCount += depCountByRoute.get(rid) ?? 0;
    }
    return {
      ...stop,
      route_count: stopRouteIds.length,
      departure_count: departureCount,
    };
  });
}

export function buildStopDetail(
  stop: BusStopRecord,
  routes: TimetableRouteRecord[],
  departures: BusDepartureRecord[],
  notes: DepartureNoteRecord[],
): StopDetail {
  const stopRoutes = routes
    .filter((r) => r.stop_id === stop.stop_id)
    .sort((a, b) => a.source_order - b.source_order);

  const depsByRoute = new Map<number, BusDepartureRecord[]>();
  for (const d of departures) {
    const arr = depsByRoute.get(d.route_id);
    if (arr) arr.push(d);
    else depsByRoute.set(d.route_id, [d]);
  }

  const notesByRoute = new Map<number, DepartureNoteRecord[]>();
  for (const n of notes) {
    const arr = notesByRoute.get(n.route_id);
    if (arr) arr.push(n);
    else notesByRoute.set(n.route_id, [n]);
  }

  const enrichedRoutes: RouteWithDepartures[] = stopRoutes.map((route) => ({
    ...route,
    departures: (depsByRoute.get(route.route_id) ?? []).sort(
      (a, b) => a.source_order - b.source_order,
    ),
    notes: (notesByRoute.get(route.route_id) ?? []).sort(
      (a, b) => a.source_order - b.source_order,
    ),
  }));

  return { stop, routes: enrichedRoutes };
}

export function filterAndBuildBusSearchResults(
  stops: BusStopRecord[],
  routes: TimetableRouteRecord[],
  departures: BusDepartureRecord[],
  notes: DepartureNoteRecord[],
  params: {
    stopId?: string;
    destinationQuery?: string;
    fromMinutes?: number;
    sortMode?: 'chronological' | 'source';
  },
): BusSearchResult[] {
  const stopMap = new Map(stops.map((s) => [s.stop_id, s]));
  const destQ = params.destinationQuery?.trim().toLowerCase() ?? '';
  const targetStopId = params.stopId?.trim().toLowerCase() ?? '';

  const matchingRoutes = routes.filter((route) => {
    if (targetStopId && route.stop_id.toLowerCase() !== targetStopId) return false;
    if (destQ) {
      const enMatch = route.destination_english.toLowerCase().includes(destQ);
      const mrMatch = route.destination_marathi.toLowerCase().includes(destQ);
      if (!enMatch && !mrMatch) return false;
    }
    return true;
  });

  const routeMap = new Map(matchingRoutes.map((r) => [r.route_id, r]));

  const notesByRoute = new Map<number, DepartureNoteRecord[]>();
  for (const note of notes) {
    if (!routeMap.has(note.route_id)) continue;
    const list = notesByRoute.get(note.route_id);
    if (list) list.push(note);
    else notesByRoute.set(note.route_id, [note]);
  }

  const results: BusSearchResult[] = [];
  for (const dep of departures) {
    const route = routeMap.get(dep.route_id);
    if (!route) continue;
    if (params.fromMinutes !== undefined && dep.time_minutes < params.fromMinutes) {
      continue;
    }
    const stop = stopMap.get(route.stop_id);
    if (!stop) continue;

    const allRouteNotes = notesByRoute.get(route.route_id) ?? [];
    const matchingNotes = allRouteNotes.filter((n) => n.time_hhmm === dep.time_hhmm);
    const routeNotes = allRouteNotes.filter((n) => !n.time_hhmm);

    results.push({
      departure: dep,
      route,
      stop,
      matching_notes: matchingNotes,
      route_notes: routeNotes,
    });
  }

  const sortMode = params.sortMode ?? 'chronological';
  if (sortMode === 'chronological') {
    results.sort((a, b) => {
      if (a.departure.time_minutes !== b.departure.time_minutes) {
        return a.departure.time_minutes - b.departure.time_minutes;
      }
      return a.departure.departure_id - b.departure.departure_id;
    });
  } else {
    results.sort((a, b) => a.departure.departure_id - b.departure.departure_id);
  }

  return results;
}

export function buildDestinationGroups(
  stops: BusStopRecord[],
  routes: TimetableRouteRecord[],
  departures: BusDepartureRecord[],
  notes: DepartureNoteRecord[],
): DestinationGroup[] {
  const stopMap = new Map(stops.map((s) => [s.stop_id, s]));
  const depsByRoute = new Map<number, BusDepartureRecord[]>();
  for (const dep of departures) {
    const arr = depsByRoute.get(dep.route_id);
    if (arr) arr.push(dep);
    else depsByRoute.set(dep.route_id, [dep]);
  }

  const noteCountByRoute = new Map<number, number>();
  for (const note of notes) {
    noteCountByRoute.set(note.route_id, (noteCountByRoute.get(note.route_id) ?? 0) + 1);
  }

  const groupMap = new Map<string, DestinationGroup>();

  for (const route of routes) {
    const stop = stopMap.get(route.stop_id);
    if (!stop) continue;

    const routeDeps = depsByRoute.get(route.route_id) ?? [];
    const sortedByTime = [...routeDeps].sort((a, b) => a.time_minutes - b.time_minutes);
    const firstDep = sortedByTime[0]?.time_hhmm ?? null;
    const lastDep = sortedByTime[sortedByTime.length - 1]?.time_hhmm ?? null;

    const key = `${route.destination_english.trim().toLowerCase()}||${route.destination_marathi.trim()}`;
    let group = groupMap.get(key);
    if (!group) {
      group = {
        key,
        destination_english: route.destination_english,
        destination_marathi: route.destination_marathi,
        stops: [],
        total_departures: 0,
      };
      groupMap.set(key, group);
    }

    group.stops.push({
      stop,
      route,
      departure_count: routeDeps.length,
      first_departure_hhmm: firstDep,
      last_departure_hhmm: lastDep,
      note_count: noteCountByRoute.get(route.route_id) ?? 0,
    });
    group.total_departures += routeDeps.length;
  }

  return Array.from(groupMap.values()).sort((a, b) =>
    a.destination_english.localeCompare(b.destination_english),
  );
}
