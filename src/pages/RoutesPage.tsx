import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  GitBranch,
  Info,
  MapPin,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { GlassButton } from '@/components/ui/GlassButton';
import { GlassCard } from '@/components/ui/GlassCard';
import { GlassModal } from '@/components/ui/GlassModal';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useSsgData } from '@/context/SsgDataContext';
import { getTimetableRepository } from '@/db/repository';
import type { DestinationGroup, ReconstructedRouteRecord } from '@/db/types';
import { getTranslations } from '@/i18n/translations';
import { formatTime12h, pickLocalized } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';

export function RoutesPage() {
  const { language, dbReady } = useAppStore();
  const ssgData = useSsgData();
  const t = getTranslations(language);

  const [query, setQuery] = React.useState('');
  const [destinations, setDestinations] = React.useState<DestinationGroup[]>(
    ssgData?.destinations ?? [],
  );
  const [reconstructedRoutes, setReconstructedRoutes] = React.useState<
    ReconstructedRouteRecord[]
  >([]);
  const [loading, setLoading] = React.useState(!ssgData);
  const [selectedGroup, setSelectedGroup] = React.useState<DestinationGroup | null>(
    null,
  );

  React.useEffect(() => {
    if (ssgData) return;
    if (!dbReady) return;
    let active = true;
    setLoading(true);
    void (async () => {
      const repo = await getTimetableRepository();
      const [dests, recon] = await Promise.all([
        repo.getAllDestinations(),
        repo.getReconstructedRoutes(),
      ]);
      if (active) {
        setDestinations(dests);
        setReconstructedRoutes(recon);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [dbReady, ssgData]);

  const filteredDestinations = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return destinations;
    return destinations.filter(
      (d) =>
        d.destination_english.toLowerCase().includes(q) ||
        d.destination_marathi.toLowerCase().includes(q) ||
        d.stops.some(
          (s) =>
            s.stop.stop_name_english.toLowerCase().includes(q) ||
            s.stop.stop_name_marathi.toLowerCase().includes(q),
        ),
    );
  }, [destinations, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-text-main)]">
            {t.routes.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">{t.routes.subtitle}</p>
        </div>

        <StatusBadge tone="neutral">
          {filteredDestinations.length} {t.routes.destinationsCount}
        </StatusBadge>
      </div>

      {/* Search Bar */}
      <GlassCard variant="elevated" padding="sm">
        <div className="glass-input flex items-center gap-2.5 rounded-2xl px-3.5 min-h-12">
          <Search className="h-4 w-4 text-[var(--color-text-muted)] shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.routes.searchPlaceholder}
            aria-label={t.routes.searchPlaceholder}
            className="w-full bg-transparent text-sm sm:text-[15px] text-[var(--color-text-main)] placeholder:text-[var(--color-text-muted)]/80 focus:outline-none py-2"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t.common.clear}
              className="h-7 w-7 inline-flex items-center justify-center rounded-full text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </GlassCard>

      {/* Reconstructed Route Sequences Section */}
      <GlassCard padding="md" className="space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-[var(--color-indigo-soft)] text-[var(--color-primary-text)] flex items-center justify-center shrink-0">
            <GitBranch className="h-4 w-4" />
          </div>
          <h2 className="text-sm sm:text-base font-medium text-[var(--color-text-main)]">
            {t.routes.reconstructedTitle}
          </h2>
        </div>

        {reconstructedRoutes.length === 0 ? (
          <div className="rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-3.5 flex items-start gap-3">
            <Info className="h-4 w-4 text-[#0CB8F2] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-[var(--color-text-main)]">
                {t.routes.reconstructedUnavailableTitle}
              </p>
              <p className="text-xs sm:text-sm text-[var(--color-text-muted)] leading-relaxed">
                {t.routes.reconstructedUnavailableDesc}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {reconstructedRoutes.map((rec) => {
              const badgeTone =
                rec.verification_status === 'Verified'
                  ? 'emerald'
                  : rec.verification_status === 'Inferred'
                    ? 'amber'
                    : 'neutral';
              return (
                <div
                  key={rec.id}
                  className="rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-medium text-[var(--color-text-main)]">
                      {rec.destination}
                      {rec.destination_marathi && (
                        <span className="ml-2 text-xs text-[var(--color-text-muted)] marathi-text">
                          {rec.destination_marathi}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge tone={badgeTone}>
                        <ShieldCheck className="h-3 w-3" />
                        {t.routes.verificationLabels[rec.verification_status]}
                      </StatusBadge>
                      <StatusBadge tone="neutral">
                        {t.routes.confidenceLabel}: {Math.round(rec.confidence * 100)}%
                      </StatusBadge>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
                    {rec.stop_sequence.map((stopItem, idx) => (
                      <React.Fragment key={`${rec.id}-${stopItem.stop_order}`}>
                        <span className="px-2 py-1 rounded-lg bg-[var(--color-surface-subtle)] border border-[var(--color-border)] text-[var(--color-text-main)]">
                          {stopItem.stop_name_english}
                          {stopItem.departure_time && (
                            <span className="ml-1 text-[var(--color-primary-text)] font-medium">
                              ({formatTime12h(stopItem.departure_time)})
                            </span>
                          )}
                        </span>
                        {idx < rec.stop_sequence.length - 1 && (
                          <ArrowRight className="h-3 w-3 text-[#0CB8F2]" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </GlassCard>

      {/* Destinations Directory */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : filteredDestinations.length === 0 ? (
        <GlassCard padding="lg" className="text-center py-10 space-y-3">
          <p className="text-sm text-[var(--color-text-muted)]">{t.routes.emptyDestinations}</p>
          <GlassButton variant="secondary" size="sm" onClick={() => setQuery('')}>
            {t.common.clear}
          </GlassButton>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredDestinations.map((group) => {
            const destLoc = pickLocalized(
              language,
              group.destination_english,
              group.destination_marathi,
            );
            return (
              <GlassCard
                key={group.key}
                variant="interactive"
                padding="md"
                className="flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="h-9 w-9 rounded-xl bg-[var(--color-indigo-soft)] text-[var(--color-primary-text)] flex items-center justify-center shrink-0 mt-0.5">
                        <Compass className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-base text-[var(--color-text-main)] leading-snug">
                          {destLoc.primary}
                        </h3>
                        <p className="text-xs sm:text-sm text-[var(--color-text-muted)] marathi-text">
                          {destLoc.secondary}
                        </p>
                      </div>
                    </div>
                    <StatusBadge tone="indigo" className="shrink-0">
                      {group.total_departures} {t.stops.timingsCount}
                    </StatusBadge>
                  </div>

                  <div className="text-xs text-[var(--color-text-muted)] pt-1">
                    {t.routes.listedAtStops}:{' '}
                    <span className="font-medium text-[var(--color-text-main)]">
                      {group.stops.length}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {group.stops.slice(0, 3).map((entry) => {
                      const stopLoc = pickLocalized(
                        language,
                        entry.stop.stop_name_english,
                        entry.stop.stop_name_marathi,
                      );
                      return (
                        <Link
                          key={`${group.key}-${entry.stop.stop_id}-${entry.route.route_id}`}
                          to={`/stops/${entry.stop.stop_id.toLowerCase()}/`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--color-surface-subtle)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-xs text-[var(--color-text-main)] transition-colors"
                        >
                          <MapPin className="h-3 w-3 text-[#0CB8F2]" />
                          <span className="truncate max-w-36">{stopLoc.primary}</span>
                        </Link>
                      );
                    })}
                    {group.stops.length > 3 && (
                      <button
                        type="button"
                        onClick={() => setSelectedGroup(group)}
                        className="px-2.5 py-1 rounded-full bg-[var(--color-indigo-soft)] text-[var(--color-primary-text)] text-xs font-medium cursor-pointer"
                      >
                        +{group.stops.length - 3} more
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--color-border)]">
                  <Link
                    to={`/find/?dest=${encodeURIComponent(group.destination_english)}`}
                    className="text-xs font-medium text-[var(--color-primary-text)] hover:underline"
                  >
                    {t.nav.find} →
                  </Link>

                  <GlassButton
                    variant="secondary"
                    size="sm"
                    onClick={() => setSelectedGroup(group)}
                  >
                    {t.stops.viewDetails}
                  </GlassButton>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Destination Boarding Stops Modal / Bottom Sheet */}
      <GlassModal
        open={Boolean(selectedGroup)}
        onClose={() => setSelectedGroup(null)}
        title={
          selectedGroup
            ? pickLocalized(
                language,
                selectedGroup.destination_english,
                selectedGroup.destination_marathi,
              ).primary
            : undefined
        }
      >
        {selectedGroup && (
          <div className="space-y-3">
            <p className="text-xs text-[var(--color-text-muted)] marathi-text">
              {
                pickLocalized(
                  language,
                  selectedGroup.destination_english,
                  selectedGroup.destination_marathi,
                ).secondary
              }
            </p>
            <div className="space-y-2.5">
              {selectedGroup.stops.map((entry) => {
                const stopLoc = pickLocalized(
                  language,
                  entry.stop.stop_name_english,
                  entry.stop.stop_name_marathi,
                );
                return (
                  <div
                    key={`${entry.stop.stop_id}-${entry.route.route_id}`}
                    className="rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[var(--color-text-main)] truncate">
                        {stopLoc.primary}
                      </div>
                      <div className="text-xs text-[var(--color-text-muted)] marathi-text truncate">
                        {stopLoc.secondary}
                      </div>
                      <div className="mt-1 text-[11px] text-[var(--color-text-muted)] flex flex-wrap gap-x-2">
                        <span>
                          {entry.departure_count} {t.stops.timingsCount}
                        </span>
                        {entry.first_departure_hhmm && entry.last_departure_hhmm && (
                          <span>
                            ({t.routes.firstBus}:{' '}
                            {formatTime12h(entry.first_departure_hhmm)} •{' '}
                            {t.routes.lastBus}:{' '}
                            {formatTime12h(entry.last_departure_hhmm)})
                          </span>
                        )}
                      </div>
                    </div>

                    <Link
                      to={`/stops/${entry.stop.stop_id}`}
                      onClick={() => setSelectedGroup(null)}
                    >
                      <GlassButton variant="pill" size="sm">
                        {t.routes.openStopTimetable}
                      </GlassButton>
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  );
}
