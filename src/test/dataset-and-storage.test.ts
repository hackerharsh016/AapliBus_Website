import fs from 'node:fs';
import path from 'node:path';
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { IndexedDBAdapter } from '@/db/indexeddb-adapter';
import { normalizeTimetableJson } from '@/db/normalizer';
import type { RawTimetableJson } from '@/db/types';
import { buildSsgDataset, renderRoute } from '@/entry-server';
import { calculateDistanceKm, formatTime12h } from '@/lib/utils';
import { getRouteSeoMetadata } from '@/lib/seo';
import { findNearbyStopsWithCoordinates } from '@/services/location-service';

const datasetPath = path.resolve(
  process.cwd(),
  'Data',
  'aaplibus_kmt_timetable.json',
);
const rawJson = JSON.parse(
  fs.readFileSync(datasetPath, 'utf-8'),
) as RawTimetableJson;

describe('KMT Dataset Normalization & Integrity', () => {
  it('preserves exact counts, duplicate stop labels, and original timing sequences', () => {
    const normalized = normalizeTimetableJson(rawJson);

    expect(normalized.stops).toHaveLength(58);
    expect(normalized.routes).toHaveLength(282);
    expect(normalized.departures).toHaveLength(6285);
    expect(normalized.notes).toHaveLength(415);
    expect(normalized.reconstructedRoutes).toHaveLength(0);

    // Duplicate English labels preserved as separate records
    const kadamwadiStops = normalized.stops.filter(
      (s) => s.stop_name_english === 'Kadamwadi',
    );
    const kagalStops = normalized.stops.filter(
      (s) => s.stop_name_english === 'Kagal',
    );
    const sugarmillStops = normalized.stops.filter(
      (s) => s.stop_name_english === 'Sugarmill',
    );
    expect(kadamwadiStops).toHaveLength(2);
    expect(kagalStops).toHaveLength(2);
    expect(sugarmillStops).toHaveLength(2);

    // Coordinates are strictly null until verified coordinates are imported
    expect(
      normalized.stops.every(
        (s) => s.latitude === null && s.longitude === null,
      ),
    ).toBe(true);
  });

  it('formats 24-hour times into 12-hour strings accurately', () => {
    expect(formatTime12h('00:05')).toBe('12:05 AM');
    expect(formatTime12h('06:40')).toBe('06:40 AM');
    expect(formatTime12h('12:00')).toBe('12:00 PM');
    expect(formatTime12h('15:35')).toBe('03:35 PM');
    expect(formatTime12h('23:55')).toBe('11:55 PM');
  });
});

describe('IndexedDB Offline Storage Adapter', () => {
  it('initializes, verifies integrity, searches EN/MR stops and buses, and handles missing coordinates safely', async () => {
    const adapter = new IndexedDBAdapter({ initialJson: rawJson });
    await adapter.initialize();

    const integrity = await adapter.getIntegrityReport();
    expect(integrity.isValid).toBe(true);
    expect(integrity.stopCount).toBe(58);
    expect(integrity.routeCount).toBe(282);
    expect(integrity.departureCount).toBe(6285);
    expect(integrity.noteCount).toBe(415);

    // Search stops in English and Marathi
    const enStops = await adapter.searchStops('Bindu Chowk');
    expect(enStops.length).toBeGreaterThan(0);
    expect(enStops[0]?.stop_id).toBe('KMT-S0001');

    // Case-insensitive stop detail lookup (prevents Soft 404 on lowercased URLs)
    const lowerStop = await adapter.getStopDetail('kmt-s0009');
    expect(lowerStop).not.toBeNull();
    expect(lowerStop?.stop.stop_id).toBe('KMT-S0009');
    expect(lowerStop?.stop.stop_name_english).toBe('Kalamba Jail Bus Stop');
    expect(lowerStop?.routes).toHaveLength(4);
    expect(await adapter.getStopDetail('kmt-s9999')).toBeNull();

    // Case-insensitive stopId in bus search
    const lowerCaseSearch = await adapter.searchBuses({
      stopId: 'kmt-s0001',
      destinationQuery: 'Kadamwadi',
      sortMode: 'chronological',
    });
    expect(lowerCaseSearch).toHaveLength(36);

    const mrStops = await adapter.searchStops('बिंदू चौक');
    expect(mrStops.length).toBeGreaterThan(0);
    expect(mrStops[0]?.stop_id).toBe('KMT-S0001');

    // Search buses from Bindu Chowk to Kadamwadi
    const chronoResults = await adapter.searchBuses({
      stopId: 'KMT-S0001',
      destinationQuery: 'Kadamwadi',
      sortMode: 'chronological',
    });
    expect(chronoResults).toHaveLength(36);
    for (let i = 1; i < chronoResults.length; i++) {
      expect(chronoResults[i].departure.time_minutes).toBeGreaterThanOrEqual(
        chronoResults[i - 1].departure.time_minutes,
      );
    }

    // Source order preserves original unsorted first entry (06:40 then 08:50)
    const sourceOrderResults = await adapter.searchBuses({
      stopId: 'KMT-S0001',
      destinationQuery: 'Kadamwadi',
      sortMode: 'source',
    });
    expect(sourceOrderResults[0]?.departure.time_hhmm).toBe('06:40');
    expect(sourceOrderResults[1]?.departure.time_hhmm).toBe('08:50');

    // Nearby stops returns empty (no fabricated distances) when coordinates are null
    const allStops = await adapter.getAllStops();
    const initialNearby = findNearbyStopsWithCoordinates(allStops, {
      latitude: 16.705,
      longitude: 74.2433,
      timestamp: Date.now(),
    });
    expect(initialNearby.stopsWithCoordinatesCount).toBe(0);
    expect(initialNearby.nearby).toHaveLength(0);

    // Coordinate import enables distance sorting accurately
    const updated = await adapter.importStopCoordinates([
      { stop_id: 'KMT-S0001', latitude: 16.695, longitude: 74.225 },
      { stop_id: 'KMT-S0002', latitude: 16.715, longitude: 74.245 },
    ]);
    expect(updated).toBe(2);

    const updatedStops = await adapter.getAllStops();
    const afterImportNearby = findNearbyStopsWithCoordinates(updatedStops, {
      latitude: 16.696,
      longitude: 74.226,
      timestamp: Date.now(),
    });
    expect(afterImportNearby.stopsWithCoordinatesCount).toBe(2);
    expect(afterImportNearby.nearby[0]?.stop.stop_id).toBe('KMT-S0001');
    expect(afterImportNearby.nearby[0]?.distance_km).toBeCloseTo(
      calculateDistanceKm(16.696, 74.226, 16.695, 74.225),
      5,
    );

    adapter.close();
  });
});

describe('SEO Metadata & Routing Rules', () => {
  it('generates canonical metadata, stop-specific titles, and noindex rules cleanly', () => {
    const home = getRouteSeoMetadata('/');
    expect(home.robots).toBe('index, follow');
    expect(home.canonicalPath).toBe('/');
    expect(home.structuredData?.['@type']).toBe('WebApplication');

    const privacy = getRouteSeoMetadata('/privacy');
    expect(privacy.robots).toBe('index, follow');
    expect(privacy.canonicalPath).toBe('/privacy/');
    expect(privacy.title).toContain('Privacy Policy');

    const terms = getRouteSeoMetadata('/terms');
    expect(terms.robots).toBe('index, follow');
    expect(terms.canonicalPath).toBe('/terms/');
    expect(terms.title).toContain('Terms');

    const find = getRouteSeoMetadata('/find');
    expect(find.robots).toBe('index, follow');
    expect(find.canonicalPath).toBe('/find/');

    const settings = getRouteSeoMetadata('/settings');
    expect(settings.robots).toBe('noindex, follow');
    expect(settings.canonicalPath).toBe('/settings/');

    const notFound = getRouteSeoMetadata('/some-unknown-route');
    expect(notFound.robots).toBe('noindex, nofollow');
    expect(notFound.title).toContain('404');

    const stopSeo = getRouteSeoMetadata('/stops/KMT-S0001', {
      stop: {
        stop_id: 'KMT-S0001',
        stop_name_english: 'Bindu Chowk Bus Stop',
        stop_name_marathi: 'बिंदू चौक बस थांबा',
        latitude: null,
        longitude: null,
        source_file_id: 1,
        source_file: 'timetable_data (1).json',
        source_record_index: 1,
      },
      routeCount: 20,
      departureCount: 412,
    });
    expect(stopSeo.canonicalPath).toBe('/stops/kmt-s0001/');
    expect(stopSeo.title).toContain('Bindu Chowk Bus Stop');
    expect(stopSeo.title).toContain('बिंदू चौक बस थांबा');
    expect(stopSeo.structuredData?.['@type']).toBe('BusStop');
    expect(stopSeo.structuredData?.url).toBe('https://aaplibus.in/stops/kmt-s0001/');
  });

  it('pre-renders lowercased stop URLs with full content and flags unknown stops as noindex', () => {
    const ssgData = buildSsgDataset(rawJson);

    const rendered = renderRoute('/stops/kmt-s0009/', ssgData);
    expect(rendered.seo.robots).toBe('index, follow');
    expect(rendered.seo.canonicalPath).toBe('/stops/kmt-s0009/');
    expect(rendered.html).toContain('Kalamba Jail Bus Stop');

    const missing = renderRoute('/stops/kmt-s9999/', ssgData);
    expect(missing.seo.robots).toBe('noindex, nofollow');
    expect(missing.seo.title).toContain('404');
  });
});
