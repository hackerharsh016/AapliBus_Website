import * as React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpDown,
  Clock,
  MapPin,
  Navigation,
  Sparkles,
} from 'lucide-react';
import {
  GlassAutocomplete,
  type AutocompleteOption,
} from '@/components/ui/GlassAutocomplete';
import { GlassButton } from '@/components/ui/GlassButton';
import { GlassCard } from '@/components/ui/GlassCard';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getTimetableRepository } from '@/db/repository';
import type { BusSearchResult, DestinationGroup } from '@/db/types';
import { getTranslations } from '@/i18n/translations';
import { buildStopAutocompleteOptions } from '@/lib/stop-helpers';
import {
  cn,
  formatTime12h,
  matchesTimePeriod,
  parseTimeMinutes,
  pickLocalized,
  type TimePeriodFilter,
} from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';

const PAGE_BATCH_SIZE = 60;

export function FindBusPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { language, stops, dbReady } = useAppStore();
  const t = getTranslations(language);

  const initialStopId = searchParams.get('stopId') ?? '';
  const initialDest = searchParams.get('dest') ?? '';

  const [selectedStopId, setSelectedStopId] = React.useState(initialStopId);
  const [boardingInput, setBoardingInput] = React.useState('');
  const [destInput, setDestInput] = React.useState(initialDest);
  const [afterTime, setAfterTime] = React.useState('');
  const [periodFilter, setPeriodFilter] = React.useState<TimePeriodFilter>('all');
  const [sortMode, setSortMode] = React.useState<'chronological' | 'source'>(
    'chronological',
  );
  const [destinations, setDestinations] = React.useState<DestinationGroup[]>([]);
  const [results, setResults] = React.useState<BusSearchResult[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [visibleCount, setVisibleCount] = React.useState(PAGE_BATCH_SIZE);

  // Sync boarding input label when stops load and stopId is in URL
  React.useEffect(() => {
    if (!selectedStopId || stops.length === 0) return;
    const targetId = selectedStopId.toLowerCase();
    const found = stops.find((s) => s.stop_id.toLowerCase() === targetId);
    if (found) {
      const { primary } = pickLocalized(
        language,
        found.stop_name_english,
        found.stop_name_marathi,
      );
      setBoardingInput(primary);
    }
  }, [selectedStopId, stops, language]);

  React.useEffect(() => {
    if (!dbReady) return;
    void (async () => {
      const repo = await getTimetableRepository();
      setDestinations(await repo.getAllDestinations());
    })();
  }, [dbReady]);

  const stopOptions = React.useMemo(
    () => buildStopAutocompleteOptions(stops, language),
    [stops, language],
  );

  const destinationOptions: AutocompleteOption[] = React.useMemo(() => {
    const targetId = selectedStopId.toLowerCase();
    const relevant = selectedStopId
      ? destinations.filter((d) =>
          d.stops.some((s) => s.stop.stop_id.toLowerCase() === targetId),
        )
      : destinations;
    const list = relevant.length > 0 ? relevant : destinations;

    return list.map((g) => {
      const { primary, secondary } = pickLocalized(
        language,
        g.destination_english,
        g.destination_marathi,
      );
      return {
        id: g.key,
        labelPrimary: primary,
        labelSecondary: secondary,
        meta: `${g.total_departures}`,
        searchText: `${g.destination_english} ${g.destination_marathi}`,
      };
    });
  }, [destinations, selectedStopId, language]);

  const hasSelection = Boolean(selectedStopId || destInput.trim());

  // Debounced search against local offline repository
  React.useEffect(() => {
    if (!hasSelection) {
      setResults([]);
      return;
    }
    if (!dbReady) {
      setSearching(true);
      return;
    }

    const timer = window.setTimeout(() => {
      void (async () => {
        setSearching(true);
        try {
          const repo = await getTimetableRepository();
          const fromMinutes = afterTime ? parseTimeMinutes(afterTime) : undefined;
          const rawResults = await repo.searchBuses({
            stopId: selectedStopId || undefined,
            destinationQuery: destInput.trim() || undefined,
            fromMinutes,
            sortMode,
          });
          setResults(rawResults);
          setVisibleCount(PAGE_BATCH_SIZE);
        } finally {
          setSearching(false);
        }
      })();
    }, 150);

    return () => window.clearTimeout(timer);
  }, [dbReady, hasSelection, selectedStopId, destInput, afterTime, sortMode]);

  const filteredResults = React.useMemo(
    () =>
      results.filter((item) =>
        matchesTimePeriod(item.departure.time_minutes, periodFilter),
      ),
    [results, periodFilter],
  );

  const displayedResults = filteredResults.slice(0, visibleCount);

  const syncUrlParams = (stopId: string, dest: string) => {
    const next = new URLSearchParams();
    if (stopId) next.set('stopId', stopId);
    if (dest.trim()) next.set('dest', dest.trim());
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-text-main)]">
          {t.find.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">{t.find.subtitle}</p>
      </div>

      {/* Search Controls Card */}
      <GlassCard variant="elevated" padding="md" className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <GlassAutocomplete
            id="find-boarding-stop"
            label={t.find.boardingLabel}
            placeholder={t.find.boardingPlaceholder}
            value={boardingInput}
            selectedId={selectedStopId}
            options={stopOptions}
            icon={<MapPin className="h-4 w-4 text-[#4E3FE0]" />}
            onInputChange={(val) => {
              setBoardingInput(val);
              if (!val) {
                setSelectedStopId('');
                syncUrlParams('', destInput);
              }
            }}
            onSelect={(opt) => {
              setSelectedStopId(opt.id);
              setBoardingInput(opt.labelPrimary);
              syncUrlParams(opt.id, destInput);
            }}
            onClear={() => {
              setSelectedStopId('');
              setBoardingInput('');
              syncUrlParams('', destInput);
            }}
            emptyText={t.stops.emptySearch}
          />

          <GlassAutocomplete
            id="find-destination"
            label={t.find.destinationLabel}
            placeholder={t.find.destinationPlaceholder}
            value={destInput}
            options={destinationOptions}
            icon={<Navigation className="h-4 w-4 text-[#0CB8F2]" />}
            onInputChange={(val) => {
              setDestInput(val);
              syncUrlParams(selectedStopId, val);
            }}
            onSelect={(opt) => {
              setDestInput(opt.labelPrimary);
              syncUrlParams(selectedStopId, opt.labelPrimary);
            }}
            onClear={() => {
              setDestInput('');
              syncUrlParams(selectedStopId, '');
            }}
            emptyText={t.routes.emptyDestinations}
          />
        </div>

        {/* Time & Sort Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', t.find.timeAll],
                ['morning', t.find.timeMorning],
                ['afternoon', t.find.timeAfternoon],
                ['evening', t.find.timeEvening],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPeriodFilter(key)}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer border',
                  periodFilter === key
                    ? 'bg-[#4E3FE0] border-[#4E3FE0] text-white shadow-[0_3px_10px_rgba(78,63,224,0.20)]'
                    : 'bg-[var(--color-surface-subtle)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-surface-hover)]',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 glass-input rounded-full px-3 py-1.5 text-xs text-[var(--color-text-muted)]">
              <Clock className="h-3.5 w-3.5 text-[#0CB8F2]" />
              <span>{t.find.afterTimeLabel}</span>
              <input
                type="time"
                value={afterTime}
                onChange={(e) => setAfterTime(e.target.value)}
                className="bg-transparent text-[var(--color-text-main)] font-medium focus:outline-none"
              />
              {afterTime && (
                <button
                  type="button"
                  onClick={() => setAfterTime('')}
                  className="text-[var(--color-primary-text)] font-medium cursor-pointer"
                >
                  {t.common.clear}
                </button>
              )}
            </label>

            <button
              type="button"
              onClick={() =>
                setSortMode((prev) =>
                  prev === 'chronological' ? 'source' : 'chronological',
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--color-surface-subtle)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-main)] cursor-pointer transition-colors"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-[var(--color-primary-text)]" />
              <span>
                {sortMode === 'chronological'
                  ? t.find.sortChronological
                  : t.find.sortSource}
              </span>
            </button>
          </div>
        </div>
      </GlassCard>

      {/* Results Area */}
      {!hasSelection ? (
        <GlassCard padding="lg" className="text-center space-y-2 py-10">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-[var(--color-indigo-soft)] text-[var(--color-primary-text)] flex items-center justify-center">
            <Sparkles className="h-5 w-5" />
          </div>
          <h2 className="text-base font-medium text-[var(--color-text-main)]">
            {t.find.promptSelectTitle}
          </h2>
          <p className="text-sm text-[var(--color-text-muted)] max-w-md mx-auto">
            {t.find.promptSelectDesc}
          </p>
        </GlassCard>
      ) : searching ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : filteredResults.length === 0 ? (
        <GlassCard padding="lg" className="text-center space-y-4 py-10">
          <h2 className="text-base font-medium text-[var(--color-text-main)]">
            {t.find.noResultsTitle}
          </h2>
          <p className="text-sm text-[var(--color-text-muted)] max-w-md mx-auto">
            {t.find.noResultsDesc}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {selectedStopId && (
              <GlassButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSelectedStopId('');
                  setBoardingInput('');
                  syncUrlParams('', destInput);
                }}
              >
                {t.find.changeBoarding}
              </GlassButton>
            )}
            {destInput && (
              <GlassButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  setDestInput('');
                  syncUrlParams(selectedStopId, '');
                }}
              >
                {t.find.changeDestination}
              </GlassButton>
            )}
            {(afterTime || periodFilter !== 'all') && (
              <GlassButton
                variant="pill"
                size="sm"
                onClick={() => {
                  setAfterTime('');
                  setPeriodFilter('all');
                }}
              >
                {t.find.clearTime}
              </GlassButton>
            )}
          </div>
        </GlassCard>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-medium text-[var(--color-text-muted)]">
              {filteredResults.length} {t.find.resultsCount}
            </span>
            <StatusBadge tone="cyan">{t.status.scheduledOnly}</StatusBadge>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {displayedResults.map((item) => {
              const stopLoc = pickLocalized(
                language,
                item.stop.stop_name_english,
                item.stop.stop_name_marathi,
              );
              const destLoc = pickLocalized(
                language,
                item.route.destination_english,
                item.route.destination_marathi,
              );

              return (
                <GlassCard
                  key={`${item.departure.departure_id}-${item.route.route_id}`}
                  padding="md"
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[var(--color-text-main)]">
                      <Link
                        to={`/stops/${item.stop.stop_id.toLowerCase()}/`}
                        className="font-medium text-sm sm:text-base hover:text-[var(--color-primary-text)] transition-colors"
                      >
                        {stopLoc.primary}
                      </Link>
                      <ArrowRight className="h-4 w-4 text-[#0CB8F2] shrink-0" />
                      <span className="font-semibold text-sm sm:text-base">
                        {destLoc.primary}
                      </span>
                    </div>

                    <div className="text-xs text-[var(--color-text-muted)] marathi-text flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{stopLoc.secondary}</span>
                      <span>→</span>
                      <span>{destLoc.secondary}</span>
                    </div>

                    {/* Matching departure-specific & route-level notes */}
                    {(item.matching_notes.length > 0 ||
                      item.route_notes.length > 0) && (
                      <div className="pt-1 space-y-1">
                        {item.matching_notes.map((n) => (
                          <div
                            key={n.note_id}
                            className="text-xs px-2.5 py-1.5 rounded-xl bg-[var(--color-indigo-soft)] border border-[#4E3FE0]/20 text-[var(--color-text-main)]"
                          >
                            <span className="font-medium text-[var(--color-primary-text)] mr-1.5">
                              {t.find.notesLabel}:
                            </span>
                            <span>
                              {language === 'mr'
                                ? n.note_marathi || n.note_english
                                : n.note_english || n.note_marathi}
                            </span>
                            {n.note_marathi && n.note_english && (
                              <span className="text-[var(--color-text-muted)] ml-1.5 marathi-text">
                                ({language === 'mr' ? n.note_english : n.note_marathi})
                              </span>
                            )}
                          </div>
                        ))}
                        {item.route_notes.map((n) => (
                          <div
                            key={n.note_id}
                            className="text-xs px-2.5 py-1.5 rounded-xl bg-[var(--color-cyan-soft)] border border-[#0CB8F2]/25 text-[var(--color-text-main)]"
                          >
                            <span className="font-medium text-[var(--color-primary-text)] mr-1.5">
                              {t.find.routeNoteLabel}:
                            </span>
                            <span>
                              {language === 'mr'
                                ? n.note_marathi || n.note_english
                                : n.note_english || n.note_marathi}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Departure Time Emphasis */}
                  <div className="flex sm:flex-col items-baseline sm:items-end justify-between sm:justify-center gap-1 shrink-0 border-t sm:border-t-0 sm:border-l border-[var(--color-border)] pt-3 sm:pt-0 sm:pl-5">
                    <div className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--color-primary-text)] tabular-nums">
                      {formatTime12h(item.departure.time_hhmm)}
                    </div>
                    <div className="text-[11px] text-[var(--color-text-muted)] tabular-nums">
                      24h: {item.departure.time_hhmm}
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>

          {visibleCount < filteredResults.length && (
            <div className="flex justify-center pt-2">
              <GlassButton
                variant="secondary"
                onClick={() => setVisibleCount((prev) => prev + PAGE_BATCH_SIZE)}
              >
                Show more ({filteredResults.length - visibleCount} remaining)
              </GlassButton>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
