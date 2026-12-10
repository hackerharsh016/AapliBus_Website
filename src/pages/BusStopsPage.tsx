import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LocateFixed, MapPin, Search, X } from 'lucide-react';
import { GlassButton } from '@/components/ui/GlassButton';
import { GlassCard } from '@/components/ui/GlassCard';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useSsgData } from '@/context/SsgDataContext';
import { getTranslations } from '@/i18n/translations';
import { calculateDistanceKm, formatDistance, pickLocalized } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';

export function BusStopsPage() {
  const {
    language,
    stops,
    dbReady,
    userCoords,
    locationPermission,
    requestUserLocation,
  } = useAppStore();
  const t = getTranslations(language);

  const [query, setQuery] = React.useState('');

  const ssgData = useSsgData();
  const effectiveStops = ssgData ? ssgData.stops : stops;
  const effectiveDbReady = ssgData ? true : dbReady;

  const hasAnyCoords = React.useMemo(
    () =>
      effectiveStops.some(
        (s) => typeof s.latitude === 'number' && typeof s.longitude === 'number',
      ),
    [effectiveStops],
  );

  const filteredStops = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = q
      ? effectiveStops.filter(
          (s) =>
            s.stop_name_english.toLowerCase().includes(q) ||
            s.stop_name_marathi.toLowerCase().includes(q) ||
            s.stop_id.toLowerCase().includes(q),
        )
      : effectiveStops;

    if (userCoords && hasAnyCoords) {
      return [...matched].sort((a, b) => {
        const distA =
          a.latitude !== null && a.longitude !== null
            ? calculateDistanceKm(
                userCoords.latitude,
                userCoords.longitude,
                a.latitude,
                a.longitude,
              )
            : Number.POSITIVE_INFINITY;
        const distB =
          b.latitude !== null && b.longitude !== null
            ? calculateDistanceKm(
                userCoords.latitude,
                userCoords.longitude,
                b.latitude,
                b.longitude,
              )
            : Number.POSITIVE_INFINITY;
        return distA - distB;
      });
    }

    return matched;
  }, [effectiveStops, query, userCoords, hasAnyCoords]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-text-main)]">
            {t.stops.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">{t.stops.subtitle}</p>
        </div>

        <StatusBadge tone="neutral">
          {filteredStops.length} {t.stops.allStopsCount}
        </StatusBadge>
      </div>

      {/* Search Bar */}
      <GlassCard variant="elevated" padding="sm">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="glass-input flex-1 flex items-center gap-2.5 rounded-2xl px-3.5 min-h-12">
            <Search className="h-4 w-4 text-[var(--color-text-muted)] shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.stops.searchPlaceholder}
              aria-label={t.stops.searchPlaceholder}
              className="w-full bg-transparent text-sm sm:text-[15px] text-[var(--color-text-main)] placeholder:text-[var(--color-text-muted)]/80 focus:outline-none py-2"
            />
            {query && (
              <button
                type="button"
                aria-label={t.common.clear}
                onClick={() => setQuery('')}
                className="h-7 w-7 inline-flex items-center justify-center rounded-full text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {hasAnyCoords && (
            <GlassButton
              variant="secondary"
              onClick={() => void requestUserLocation()}
              disabled={locationPermission === 'checking'}
              className="shrink-0"
            >
              <LocateFixed className="h-4 w-4 text-[var(--color-primary-text)]" />
              <span>{t.home.nearbyEnableBtn}</span>
            </GlassButton>
          )}
        </div>
      </GlassCard>

      {!effectiveDbReady ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : filteredStops.length === 0 ? (
        <GlassCard padding="lg" className="text-center py-10 space-y-3">
          <p className="text-sm text-[var(--color-text-muted)]">{t.stops.emptySearch}</p>
          <GlassButton variant="secondary" size="sm" onClick={() => setQuery('')}>
            {t.common.clear}
          </GlassButton>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredStops.map((stop) => {
            const loc = pickLocalized(
              language,
              stop.stop_name_english,
              stop.stop_name_marathi,
            );
            const distanceKm =
              userCoords &&
              stop.latitude !== null &&
              stop.longitude !== null
                ? calculateDistanceKm(
                    userCoords.latitude,
                    userCoords.longitude,
                    stop.latitude,
                    stop.longitude,
                  )
                : null;

            return (
              <GlassCard
                key={stop.stop_id}
                variant="interactive"
                padding="md"
                className="flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2.5 pt-0.5">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="h-9 w-9 rounded-xl bg-[var(--color-indigo-soft)] text-[var(--color-primary-text)] flex items-center justify-center shrink-0 mt-0.5">
                        <MapPin className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-semibold text-base text-[var(--color-text-main)] leading-snug">
                          {loc.primary}
                        </h2>
                        <p className="text-xs sm:text-sm text-[var(--color-text-muted)] marathi-text">
                          {loc.secondary}
                        </p>
                      </div>
                    </div>
                    {distanceKm !== null && (
                      <StatusBadge tone="cyan" className="shrink-0">
                        {formatDistance(distanceKm)}
                      </StatusBadge>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--color-border)]">
                  <div className="flex items-center gap-3 text-xs text-[var(--color-text-muted)]">
                    <span>
                      <strong className="text-[var(--color-text-main)] font-medium">
                        {stop.route_count}
                      </strong>{' '}
                      {t.stops.destinationsLabel}
                    </span>
                    <span>•</span>
                    <span>
                      <strong className="text-[var(--color-text-main)] font-medium">
                        {stop.departure_count}
                      </strong>{' '}
                      {t.stops.departuresLabel}
                    </span>
                  </div>

                  <Link to={`/stops/${stop.stop_id.toLowerCase()}/`}>
                    <GlassButton variant="pill" size="sm">
                      <span>{t.stops.viewDetails}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </GlassButton>
                  </Link>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
