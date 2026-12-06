# AapliBus KMT Timetable Dataset

## Files
- `aaplibus_kmt.sqlite` — normalized SQLite database for application development.
- `aaplibus_kmt_timetable.json` — complete nested JSON export with all source records.
- `routes.csv` — one row per stop-to-destination timetable record.
- `departures.csv` — one row per timing entry, preserving original sequence.
- `departure_notes.csv` — one row per route note.
- `DATA_AUDIT.json` — counts, known data-quality observations and handling decisions.

## Dataset contents
- Source JSON files: 47
- Stop records: 58
- Unique English stop labels: 55
- Route/destination records: 282
- Departure entries: 6285
- Notes: 415

## SQLite schema
- `dataset_metadata`
- `source_files`
- `bus_stops`
- `timetable_routes`
- `bus_departures`
- `departure_notes`

## Important limitations
1. The uploaded ZIP contains stop-wise destination/timing records, not verified full route sequences.
2. No coordinates are present in this ZIP; `latitude` and `longitude` are NULL placeholders.
3. Repeated English stop names were not merged. Use your coordinate list and Marathi names to reconcile stop identity.
4. Timings are preserved exactly in source order. The app may sort a query result for display, but should retain the original sequence for audit.
5. Repeated times are preserved because they may be meaningful or may be extraction duplicates; verify before removing.
6. Do not treat matching destination labels and nearby times as proof that two records belong to the same physical bus. Inferred route sequences should be stored separately with confidence and validation status.

## Useful SQLite query
```sql
SELECT
  s.stop_name_english AS boarding_stop,
  r.destination_english AS destination,
  d.time_hhmm AS departure_time
FROM bus_stops s
JOIN timetable_routes r ON r.stop_id = s.stop_id
JOIN bus_departures d ON d.route_id = r.route_id
WHERE s.stop_name_english LIKE '%Bindu Chowk%'
  AND r.destination_english LIKE '%Kadamwadi%'
ORDER BY d.time_minutes;
```

## Integration
Use SQLite as the runtime data store in the Capacitor app. Import the database into the app's local SQLite storage on first launch, then perform all core timetable searches locally. Keep a versioned update mechanism for future schedule corrections.
