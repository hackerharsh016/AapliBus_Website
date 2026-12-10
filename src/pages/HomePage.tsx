import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bus,
  Compass,
  Info,
  LocateFixed,
  MapPin,
  Navigation,
  Search,
} from 'lucide-react';
import {
  GlassAutocomplete,
  type AutocompleteOption,
} from '@/components/ui/GlassAutocomplete';
import { GlassButton } from '@/components/ui/GlassButton';
import { GlassCard } from '@/components/ui/GlassCard';
import { getTimetableRepository } from '@/db/repository';
import type { DestinationGroup } from '@/db/types';
import { getTranslations } from '@/i18n/translations';
import { buildStopAutocompleteOptions } from '@/lib/stop-helpers';
import { formatDistance, pickLocalized } from '@/lib/utils';
import { findNearbyStopsWithCoordinates } from '@/services/location-service';
import { useAppStore } from '@/store/useAppStore';

export function HomePage() {
  const navigate = useNavigate();
  const {
    language,
    stops,
    dbReady,
    initializeApp,
    locationPermission,
    userCoords,
    requestUserLocation,
  } = useAppStore();
  const t = getTranslations(language);

  const [fromStopId, setFromStopId] = React.useState('');
  const [fromInput, setFromInput] = React.useState('');
  const [toInput, setToInput] = React.useState('');
  const [destinations, setDestinations] = React.useState<DestinationGroup[]>([]);
  const [nearbyChecked, setNearbyChecked] = React.useState(false);

  React.useEffect(() => {
    if (!dbReady) return;
    void (async () => {
      const repo = await getTimetableRepository();
      const destGroups = await repo.getAllDestinations();
      setDestinations(destGroups);
    })();
  }, [dbReady]);

  const stopOptions = React.useMemo(
    () => buildStopAutocompleteOptions(stops, language),
    [stops, language],
  );

  const destinationOptions: AutocompleteOption[] = React.useMemo(() => {
    const filteredGroups = fromStopId
      ? destinations.filter((g) => g.stops.some((s) => s.stop.stop_id === fromStopId))
      : destinations;

    const source = filteredGroups.length > 0 ? filteredGroups : destinations;

    return source.map((g) => {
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
  }, [destinations, fromStopId, language]);

  const hasAnyCoordinates = React.useMemo(
    () =>
      stops.some(
        (s) => typeof s.latitude === 'number' && typeof s.longitude === 'number',
      ),
    [stops],
  );

  const nearbyResult = React.useMemo(() => {
    if (!userCoords) return null;
    return findNearbyStopsWithCoordinates(stops, userCoords, 4);
  }, [stops, userCoords]);

  const handleFindBuses = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (fromStopId) params.set('stopId', fromStopId);
    if (toInput.trim()) params.set('dest', toInput.trim());
    const qs = params.toString();
    navigate(qs ? `/find/?${qs}` : '/find/');
  };

  const handleCheckNearby = async () => {
    setNearbyChecked(true);
    await requestUserLocation();
  };

  return (
    <div className="space-y-6">
      {/* Welcome Hero */}
      <section className="pt-1 sm:pt-3">
        <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-[var(--color-text-main)]">
          {t.home.heading}
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-[var(--color-text-muted)] max-w-2xl">
          {t.home.subtitle}
        </p>
      </section>

      {/* Primary Glass Search Card */}
      <section aria-label="Search buses">
        <GlassCard variant="elevated" padding="lg" className="relative">
          <form
            onSubmit={handleFindBuses}
            onFocusCapture={() => void initializeApp()}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <GlassAutocomplete
                id="home-from-stop"
                label={t.home.fromLabel}
                placeholder={t.home.fromPlaceholder}
                value={fromInput}
                selectedId={fromStopId}
                options={stopOptions}
                icon={<MapPin className="h-4 w-4 text-[#4E3FE0]" />}
                onInputChange={(val) => {
                  setFromInput(val);
                  if (!val) setFromStopId('');
                }}
                onSelect={(opt) => {
                  setFromStopId(opt.id);
                  setFromInput(opt.labelPrimary);
                }}
                onClear={() => {
                  setFromStopId('');
                  setFromInput('');
                }}
                emptyText={t.stops.emptySearch}
              />

              <GlassAutocomplete
                id="home-to-dest"
                label={t.home.toLabel}
                placeholder={t.home.toPlaceholder}
                value={toInput}
                options={destinationOptions}
                icon={<Navigation className="h-4 w-4 text-[#0CB8F2]" />}
                onInputChange={setToInput}
                onSelect={(opt) => {
                  setToInput(opt.labelPrimary);
                }}
                onClear={() => setToInput('')}
                emptyText={t.routes.emptyDestinations}
              />
            </div>

            <div className="flex items-center justify-end pt-1">
              <GlassButton
                type="submit"
                variant="primary"
                size="lg"
                className="w-full sm:w-auto sm:min-w-44"
              >
                <Search className="h-4 w-4" />
                <span>{t.home.findBusesBtn}</span>
              </GlassButton>
            </div>
          </form>
        </GlassCard>
      </section>

      {/* Quick Actions */}
      <section aria-label={t.home.quickActionsTitle}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link to="/find/" className="block group">
            <GlassCard variant="interactive" padding="md" className="h-full">
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-2xl bg-[var(--color-indigo-soft)] text-[var(--color-primary-text)] flex items-center justify-center shrink-0">
                  <Bus className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-sm text-[var(--color-text-main)] flex items-center justify-between gap-2">
                    <span className="truncate">{t.home.quickFind}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--color-text-muted)] group-hover:text-[var(--color-primary-text)] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-xs text-[var(--color-text-muted)] truncate mt-0.5">
                    {t.home.quickFindDesc}
                  </p>
                </div>
              </div>
            </GlassCard>
          </Link>

          <Link to="/stops/" className="block group">
            <GlassCard variant="interactive" padding="md" className="h-full">
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-2xl bg-[var(--color-cyan-soft)] border border-[#0CB8F2]/25 text-[var(--color-text-main)] flex items-center justify-center shrink-0">
                  <MapPin className="h-5 w-5 text-[#0CB8F2]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-sm text-[var(--color-text-main)] flex items-center justify-between gap-2">
                    <span className="truncate">{t.home.quickStops}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--color-text-muted)] group-hover:text-[var(--color-primary-text)] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-xs text-[var(--color-text-muted)] truncate mt-0.5">
                    {t.home.quickStopsDesc}
                  </p>
                </div>
              </div>
            </GlassCard>
          </Link>

          <Link to="/routes/" className="block group">
            <GlassCard variant="interactive" padding="md" className="h-full">
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] text-[var(--color-primary-text)] flex items-center justify-center shrink-0">
                  <Compass className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-sm text-[var(--color-text-main)] flex items-center justify-between gap-2">
                    <span className="truncate">{t.home.quickRoutes}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--color-text-muted)] group-hover:text-[var(--color-primary-text)] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-xs text-[var(--color-text-muted)] truncate mt-0.5">
                    {t.home.quickRoutesDesc}
                  </p>
                </div>
              </div>
            </GlassCard>
          </Link>
        </div>
      </section>

      {/* Nearby Bus Stops */}
      <section aria-label={t.home.nearbyTitle}>
        <GlassCard padding="md" className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[var(--color-indigo-soft)] text-[var(--color-primary-text)] flex items-center justify-center shrink-0">
                <LocateFixed className="h-4.5 w-4.5" />
              </div>
              <h2 className="text-base font-medium text-[var(--color-text-main)]">
                {t.home.nearbyTitle}
              </h2>
            </div>

            {hasAnyCoordinates && (
              <GlassButton
                variant="secondary"
                size="sm"
                onClick={handleCheckNearby}
                disabled={locationPermission === 'checking'}
              >
                <LocateFixed className="h-3.5 w-3.5" />
                <span>
                  {locationPermission === 'checking'
                    ? t.home.nearbyChecking
                    : t.home.nearbyEnableBtn}
                </span>
              </GlassButton>
            )}
          </div>

          {!hasAnyCoordinates ? (
            <div className="rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-4 space-y-3">
              <div className="space-y-1">
                <p className="text-sm font-medium text-[var(--color-text-main)]">
                  {t.home.nearbyNoCoordsTitle}
                </p>
                <p className="text-xs sm:text-sm text-[var(--color-text-muted)] leading-relaxed">
                  {t.home.nearbyNoCoordsDesc}
                </p>
              </div>
              <Link to="/stops/" className="inline-block">
                <GlassButton variant="secondary" size="sm">
                  <Search className="h-3.5 w-3.5" />
                  <span>{t.home.nearbyManualSearchBtn}</span>
                </GlassButton>
              </Link>
            </div>
          ) : locationPermission === 'denied' ? (
            <div className="rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-4 space-y-3">
              <p className="text-sm text-[var(--color-text-muted)]">
                {t.home.nearbyPermissionDenied}
              </p>
              <Link to="/stops/" className="inline-block">
                <GlassButton variant="secondary" size="sm">
                  <Search className="h-3.5 w-3.5" />
                  <span>{t.home.nearbyManualSearchBtn}</span>
                </GlassButton>
              </Link>
            </div>
          ) : locationPermission === 'unavailable' ? (
            <div className="rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-4 space-y-3">
              <p className="text-sm text-[var(--color-text-muted)]">{t.home.nearbyUnavailable}</p>
              <Link to="/stops/" className="inline-block">
                <GlassButton variant="secondary" size="sm">
                  <Search className="h-3.5 w-3.5" />
                  <span>{t.home.nearbyManualSearchBtn}</span>
                </GlassButton>
              </Link>
            </div>
          ) : nearbyResult && nearbyResult.nearby.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {nearbyResult.nearby.map(({ stop, distance_km }) => (
                <div
                  key={stop.stop_id}
                  className="rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--color-text-main)] truncate">
                      {stop.stop_name_english}
                    </div>
                    <div className="text-xs text-[var(--color-text-muted)] marathi-text truncate">
                      {stop.stop_name_marathi}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-[var(--color-primary-text)] font-medium">
                      <span>{formatDistance(distance_km)}</span>
                      <span className="text-[var(--color-text-muted)]">•</span>
                      <span className="text-[var(--color-text-muted)]">
                        {stop.route_count} {t.home.destinationsCount}
                      </span>
                    </div>
                  </div>
                  <Link to={`/stops/${stop.stop_id.toLowerCase()}/`}>
                    <GlassButton variant="pill" size="sm">
                      {t.home.viewTimetable}
                    </GlassButton>
                  </Link>
                </div>
              ))}
            </div>
          ) : nearbyChecked ? (
            <p className="text-sm text-[var(--color-text-muted)]">{t.home.nearbyChecking}</p>
          ) : null}
        </GlassCard>
      </section>

      {/* Informational Scheduled-Timetable Disclaimer */}
      <section aria-label="Timetable information">
        <GlassCard variant="muted" padding="sm">
          <div className="flex items-start gap-3">
            <Info className="h-4 w-4 text-[#0CB8F2] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-[var(--color-text-muted)] leading-relaxed">
              {t.status.noLiveTracking}
            </p>
          </div>
        </GlassCard>
      </section>
    </div>
  );
}
