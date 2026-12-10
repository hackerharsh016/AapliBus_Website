import { renderToString } from 'react-dom/server';
import { Route, Routes } from 'react-router-dom';
import { StaticRouter } from 'react-router-dom/server';
import { AppShell } from '@/components/layout/AppShell';
import {
  getSsgStopDetail,
  SsgDataContext,
  type SsgPreloadedData,
} from '@/context/SsgDataContext';
import {
  buildDestinationGroups,
  buildStopDetail,
  buildStopSummaries,
  normalizeTimetableJson,
} from '@/db/normalizer';
import type { RawTimetableJson } from '@/db/types';
import { getRouteSeoMetadata, type StopSeoContext } from '@/lib/seo';
import { BusStopsPage } from '@/pages/BusStopsPage';
import { DownloadAppPage } from '@/pages/DownloadAppPage';
import { FindBusPage } from '@/pages/FindBusPage';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PrivacyPage } from '@/pages/PrivacyPage';
import { RoutesPage } from '@/pages/RoutesPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { StopDetailPage } from '@/pages/StopDetailPage';
import { TermsPage } from '@/pages/TermsPage';

export function buildSsgDataset(rawJson: RawTimetableJson): SsgPreloadedData {
  const normalized = normalizeTimetableJson(rawJson);
  const stops = buildStopSummaries(
    normalized.stops,
    normalized.routes,
    normalized.departures,
  );
  const destinations = buildDestinationGroups(
    normalized.stops,
    normalized.routes,
    normalized.departures,
    normalized.notes,
  );
  const stopDetailsById: SsgPreloadedData['stopDetailsById'] = {};
  for (const stop of normalized.stops) {
    stopDetailsById[stop.stop_id] = buildStopDetail(
      stop,
      normalized.routes,
      normalized.departures,
      normalized.notes,
    );
  }
  return { stops, destinations, stopDetailsById };
}

export function renderRoute(
  url: string,
  ssgData: SsgPreloadedData,
): {
  html: string;
  seo: ReturnType<typeof getRouteSeoMetadata>;
} {
  const cleanUrl = url === '/' ? '/' : url.replace(/\/+$/, '');
  let stopContext: StopSeoContext | null = null;
  let seoUrl = url;
  if (cleanUrl.toLowerCase().startsWith('/stops/')) {
    const stopId = decodeURIComponent(cleanUrl.slice('/stops/'.length));
    const detail = getSsgStopDetail(ssgData, stopId);
    if (detail) {
      const departureCount = detail.routes.reduce(
        (sum, r) => sum + r.departures.length,
        0,
      );
      stopContext = {
        stop: detail.stop,
        routeCount: detail.routes.length,
        departureCount,
      };
    } else {
      seoUrl = '/404';
    }
  }

  const seo = getRouteSeoMetadata(seoUrl, stopContext);

  const html = renderToString(
    <SsgDataContext.Provider value={ssgData}>
      <StaticRouter location={url}>
        <AppShell>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/find" element={<FindBusPage />} />
            <Route path="/stops" element={<BusStopsPage />} />
            <Route path="/stops/:stopId" element={<StopDetailPage />} />
            <Route path="/routes" element={<RoutesPage />} />
            <Route path="/download" element={<DownloadAppPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AppShell>
      </StaticRouter>
    </SsgDataContext.Provider>,
  );

  return { html, seo };
}
