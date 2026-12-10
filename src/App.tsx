import * as React from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { GlassButton } from '@/components/ui/GlassButton';
import { GlassCard } from '@/components/ui/GlassCard';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { getTranslations } from '@/i18n/translations';
import { usePageSeo } from '@/lib/seo';
import { HomePage } from '@/pages/HomePage';
import { useAppStore } from '@/store/useAppStore';

// Lazy-load secondary screens for fast initial client loading
const FindBusPage = React.lazy(() =>
  import('@/pages/FindBusPage').then((m) => ({ default: m.FindBusPage })),
);
const BusStopsPage = React.lazy(() =>
  import('@/pages/BusStopsPage').then((m) => ({ default: m.BusStopsPage })),
);
const StopDetailPage = React.lazy(() =>
  import('@/pages/StopDetailPage').then((m) => ({ default: m.StopDetailPage })),
);
const RoutesPage = React.lazy(() =>
  import('@/pages/RoutesPage').then((m) => ({ default: m.RoutesPage })),
);
const DownloadAppPage = React.lazy(() =>
  import('@/pages/DownloadAppPage').then((m) => ({
    default: m.DownloadAppPage,
  })),
);
const SettingsPage = React.lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const PrivacyPage = React.lazy(() =>
  import('@/pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })),
);
const TermsPage = React.lazy(() =>
  import('@/pages/TermsPage').then((m) => ({ default: m.TermsPage })),
);
const NotFoundPage = React.lazy(() =>
  import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);

function RouteFallback() {
  return (
    <div className="space-y-4">
      <CardSkeleton />
      <CardSkeleton />
    </div>
  );
}

function isImmediateDbRoute(pathname: string): boolean {
  return (
    pathname.startsWith('/find') ||
    pathname.startsWith('/stops') ||
    pathname.startsWith('/routes') ||
    pathname.startsWith('/settings')
  );
}

function AppLifecycleController() {
  const location = useLocation();
  const initializeApp = useAppStore((s) => s.initializeApp);
  const dbReady = useAppStore((s) => s.dbReady);

  const isStopDetail = /^\/stops\/.+/i.test(location.pathname);
  // StopDetailPage supplies stop-specific SEO once stop metadata is loaded
  usePageSeo(location.pathname, null, { enabled: !isStopDetail });

  React.useEffect(() => {
    if (dbReady) return;

    if (isImmediateDbRoute(location.pathname)) {
      void initializeApp();
      return;
    }

    // Defer offline DB initialization on landing/static routes until after LCP & idle
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(
        () => void initializeApp(),
        { timeout: 1200 },
      );
      return () => win.cancelIdleCallback?.(idleId);
    }

    const timerId = window.setTimeout(() => void initializeApp(), 350);
    return () => window.clearTimeout(timerId);
  }, [location.pathname, dbReady, initializeApp]);

  return null;
}

export function App() {
  const {
    language,
    dbError,
    initializeApp,
    setOnlineStatus,
    syncSystemTheme,
  } = useAppStore();
  const t = getTranslations(language);

  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => syncSystemTheme();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [syncSystemTheme]);

  React.useEffect(() => {
    const onOnline = () => setOnlineStatus(true);
    const onOffline = () => setOnlineStatus(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [setOnlineStatus]);

  return (
    <BrowserRouter>
      <AppLifecycleController />
      <AppShell>
        {dbError ? (
          <GlassCard padding="lg" className="text-center py-10 space-y-4">
            <h1 className="text-lg font-semibold text-[var(--color-text-main)]">
              {t.common.errorTitle}
            </h1>
            <p className="text-sm text-[var(--color-text-muted)]">{dbError}</p>
            <GlassButton
              variant="primary"
              onClick={() => void initializeApp()}
            >
              {t.common.retry}
            </GlassButton>
          </GlassCard>
        ) : (
          <React.Suspense fallback={<RouteFallback />}>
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
          </React.Suspense>
        )}
      </AppShell>
    </BrowserRouter>
  );
}

export default App;
