import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpDown,
  Clock,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { GlassButton } from '@/components/ui/GlassButton';
import { GlassCard } from '@/components/ui/GlassCard';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useSsgData } from '@/context/SsgDataContext';
import { getTimetableRepository } from '@/db/repository';
import type { StopDetail } from '@/db/types';
import { getTranslations } from '@/i18n/translations';
import { usePageSeo } from '@/lib/seo';
import { cn, formatTime12h, pickLocalized } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';

export function StopDetailPage() {
  const { stopId } = useParams<{ stopId: string }>();
  const { language, dbReady } = useAppStore();
  const ssgData = useSsgData();
  const t = getTranslations(language);

  const preloadedDetail =
    stopId && ssgData ? (ssgData.stopDetailsById[stopId] ?? null) : null;

  const [detail, setDetail] = React.useState<StopDetail | null>(preloadedDetail);
  const [loading, setLoading] = React.useState(!preloadedDetail);
  const [destFilter, setDestFilter] = React.useState('');
  const [sortChronological, setSortChronological] = React.useState(true);

  const stopSeoContext = React.useMemo(() => {
    if (!detail) return null;
    const departureCount = detail.routes.reduce(
      (sum, r) => sum + r.departures.length,
      0,
    );
    return {
      stop: detail.stop,
      routeCount: detail.routes.length,
      departureCount,
    };
  }, [detail]);

  usePageSeo(stopId ? `/stops/${stopId}` : '/stops', stopSeoContext);

  React.useEffect(() => {
    if (preloadedDetail) {
      setDetail(preloadedDetail);
      setLoading(false);
      return;
    }
    if (!dbReady || !stopId) return;
    let active = true;
    setLoading(true);
    void (async () => {
      const repo = await getTimetableRepository();
      const result = await repo.getStopDetail(stopId);
      if (active) {
        setDetail(result);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [dbReady, stopId, preloadedDetail]);

  const filteredRoutes = React.useMemo(() => {
    if (!detail) return [];
    const q = destFilter.trim().toLowerCase();
    if (!q) return detail.routes;
    return detail.routes.filter(
      (r) =>
        r.destination_english.toLowerCase().includes(q) ||
        r.destination_marathi.toLowerCase().includes(q),
    );
  }, [detail, destFilter]);

  if (loading) {
    return (
      <div className="space-y-4">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (!detail) {
    return (
      <GlassCard padding="lg" className="text-center py-10 space-y-4">
        <p className="text-base font-medium text-[var(--color-text-main)]">
          {t.stops.emptySearch}
        </p>
        <Link to="/stops">
          <GlassButton variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" />
            <span>{t.stops.backToStops}</span>
          </GlassButton>
        </Link>
      </GlassCard>
    );
  }

  const stopLoc = pickLocalized(
    language,
    detail.stop.stop_name_english,
    detail.stop.stop_name_marathi,
  );

  return (
    <div className="space-y-5">
      <div>
        <Link
          to="/stops"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-primary-text)] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.stops.backToStops}</span>
        </Link>
      </div>

      {/* Stop Hero Header */}
      <GlassCard variant="elevated" padding="lg" className="space-y-3">
        <div className="flex items-start gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-[var(--color-indigo-soft)] text-[var(--color-primary-text)] flex items-center justify-center shrink-0">
            <MapPin className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl font-semibold text-[var(--color-text-main)]">
              {stopLoc.primary}
            </h1>
            <p className="text-sm sm:text-base text-[var(--color-text-muted)] marathi-text mt-0.5">
              {stopLoc.secondary}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)]">
              <StatusBadge tone="indigo">
                {detail.routes.length} {t.stops.destinationsLabel}
              </StatusBadge>
            </div>
          </div>
        </div>

        {/* Search within stop + Sort order toggle */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <div className="glass-input flex-1 flex items-center gap-2.5 rounded-2xl px-3.5 min-h-11">
            <Search className="h-4 w-4 text-[var(--color-text-muted)] shrink-0" />
            <input
              type="search"
              value={destFilter}
              onChange={(e) => setDestFilter(e.target.value)}
              placeholder={t.stops.searchDestinationsPlaceholder}
              className="w-full bg-transparent text-sm text-[var(--color-text-main)] placeholder:text-[var(--color-text-muted)]/80 focus:outline-none py-2"
            />
            {destFilter && (
              <button
                type="button"
                onClick={() => setDestFilter('')}
                className="h-7 w-7 inline-flex items-center justify-center rounded-full text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSortChronological((prev) => !prev)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-11 rounded-2xl bg-[var(--color-surface-subtle)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-main)] cursor-pointer transition-colors shrink-0"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-[var(--color-primary-text)]" />
            <span>
              {sortChronological
                ? t.stops.showChronological
                : t.stops.showSourceOrder}
            </span>
          </button>
        </div>
      </GlassCard>

      {/* Destinations & Timings */}
      <div className="space-y-4">
        {filteredRoutes.map((route) => {
          const destLoc = pickLocalized(
            language,
            route.destination_english,
            route.destination_marathi,
          );
          const sortedDeps = sortChronological
            ? [...route.departures].sort(
                (a, b) =>
                  a.time_minutes - b.time_minutes ||
                  a.source_order - b.source_order,
              )
            : route.departures;

          const timedNoteMap = new Map<string, typeof route.notes>();
          const generalNotes: typeof route.notes = [];
          for (const n of route.notes) {
            if (n.time_hhmm) {
              const arr = timedNoteMap.get(n.time_hhmm) ?? [];
              arr.push(n);
              timedNoteMap.set(n.time_hhmm, arr);
            } else {
              generalNotes.push(n);
            }
          }

          return (
            <GlassCard key={route.route_id} padding="md" className="space-y-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-[var(--color-text-main)]">
                    {destLoc.primary}
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--color-text-muted)] marathi-text">
                    {destLoc.secondary}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge tone="indigo">
                    <Clock className="h-3 w-3" />
                    {route.departures.length} {t.stops.timingsCount}
                  </StatusBadge>
                </div>
              </div>

              {/* Departure Timings Grid */}
              <div className="flex flex-wrap gap-2">
                {sortedDeps.map((dep) => {
                  const hasNote = timedNoteMap.has(dep.time_hhmm);
                  return (
                    <div
                      key={dep.departure_id}
                      title={`24h: ${dep.time_hhmm}`}
                      className={cn(
                        'px-2.5 py-1.5 rounded-xl text-xs font-medium tabular-nums border flex items-center gap-1.5',
                        hasNote
                          ? 'bg-[var(--color-indigo-soft)] border-[#4E3FE0]/25 text-[var(--color-text-main)]'
                          : 'bg-[var(--color-surface-subtle)] border-[var(--color-border)] text-[var(--color-text-main)]',
                      )}
                    >
                      <span>{formatTime12h(dep.time_hhmm)}</span>
                      {hasNote && (
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-[#0CB8F2]"
                          aria-label="Has departure note"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Notes Section */}
              {route.notes.length > 0 && (
                <div className="pt-2 border-t border-[var(--color-border)] space-y-2">
                  {generalNotes.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-text-muted)]">
                        {t.stops.generalNotes}
                      </div>
                      {generalNotes.map((n) => (
                        <div
                          key={n.note_id}
                          className="text-xs px-3 py-2 rounded-xl bg-[var(--color-cyan-soft)] border border-[#0CB8F2]/25 text-[var(--color-text-main)]"
                        >
                          <span>
                            {language === 'mr'
                              ? n.note_marathi || n.note_english
                              : n.note_english || n.note_marathi}
                          </span>
                          {n.note_english && n.note_marathi && (
                            <span className="text-[var(--color-text-muted)] ml-1.5 marathi-text">
                              ({language === 'mr' ? n.note_english : n.note_marathi})
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {timedNoteMap.size > 0 && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-text-muted)]">
                        {t.stops.timedNotes}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {route.notes
                          .filter((n) => Boolean(n.time_hhmm))
                          .map((n) => (
                            <div
                              key={n.note_id}
                              className="text-xs px-3 py-1.5 rounded-xl bg-[var(--color-indigo-soft)] border border-[#4E3FE0]/20 text-[var(--color-text-main)]"
                            >
                              <span className="font-semibold text-[var(--color-primary-text)] mr-1.5 tabular-nums">
                                {n.time_hhmm ? formatTime12h(n.time_hhmm) : ''}
                              </span>
                              <span>
                                {language === 'mr'
                                  ? n.note_marathi || n.note_english
                                  : n.note_english || n.note_marathi}
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
