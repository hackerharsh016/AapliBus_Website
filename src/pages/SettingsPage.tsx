import * as React from 'react';
import {
  CheckCircle2,
  Database,
  Globe,
  Info,
  LocateFixed,
  Monitor,
  Moon,
  RefreshCw,
  Sliders,
  Sun,
} from 'lucide-react';
import { GlassButton } from '@/components/ui/GlassButton';
import { GlassCard } from '@/components/ui/GlassCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getTranslations } from '@/i18n/translations';
import { getRuntimeAppVersion } from '@/lib/version';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import type { ThemeMode } from '@/types/app';

export function SettingsPage() {
  const {
    language,
    setLanguage,
    themeMode,
    setThemeMode,
    reducedBlur,
    setReducedBlur,
    storageEngine,
    metadata,
    integrity,
    isOnline,
    locationPermission,
    reverifyDatabase,
    checkLocationStatus,
  } = useAppStore();
  const t = getTranslations(language);
  const appVersion = React.useMemo(() => getRuntimeAppVersion(), []);

  const [verifying, setVerifying] = React.useState(false);
  const [verifiedNotice, setVerifiedNotice] = React.useState(false);

  React.useEffect(() => {
    void checkLocationStatus();
  }, [checkLocationStatus]);

  const handleReverify = async () => {
    setVerifying(true);
    setVerifiedNotice(false);
    try {
      const ok = await reverifyDatabase();
      if (ok) setVerifiedNotice(true);
    } finally {
      setVerifying(false);
    }
  };

  const themeOptions: Array<{
    mode: ThemeMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { mode: 'system', label: t.settings.themeSystem, icon: Monitor },
    { mode: 'light', label: t.settings.themeLight, icon: Sun },
    { mode: 'dark', label: t.settings.themeDark, icon: Moon },
  ];

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-text-main)]">
          {t.settings.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          {t.settings.subtitle}
        </p>
      </div>

      {/* Theme Selection (Light, Dark, System - defaults to System) */}
      <GlassCard padding="md" className="space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-[var(--color-indigo-soft)] text-[var(--color-primary-text)] flex items-center justify-center shrink-0">
            <Monitor className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-medium text-[var(--color-text-main)]">
              {t.settings.themeTitle}
            </h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              {t.settings.themeDesc}
            </p>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label={t.settings.themeTitle}
          className="grid grid-cols-3 gap-2.5 pt-1"
        >
          {themeOptions.map((option) => {
            const Icon = option.icon;
            const isSelected = themeMode === option.mode;
            return (
              <button
                key={option.mode}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setThemeMode(option.mode)}
                className={cn(
                  'flex items-center justify-center gap-2 px-3 py-3 rounded-2xl border text-sm font-medium transition-all cursor-pointer',
                  isSelected
                    ? 'bg-[#4E3FE0] border-[#4E3FE0] text-white shadow-[0_6px_16px_rgba(78,63,224,0.24)]'
                    : 'bg-[var(--color-surface-subtle)] border-[var(--color-border)] text-[var(--color-text-main)] hover:bg-[var(--color-surface-hover)]',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* Language Selection */}
      <GlassCard padding="md" className="space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-[var(--color-indigo-soft)] text-[var(--color-primary-text)] flex items-center justify-center shrink-0">
            <Globe className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-medium text-[var(--color-text-main)]">
              {t.settings.languageTitle}
            </h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              {t.settings.languageDesc}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={cn(
              'px-4 py-3 rounded-2xl border text-sm font-medium transition-all cursor-pointer',
              language === 'en'
                ? 'bg-[#4E3FE0] border-[#4E3FE0] text-white shadow-[0_6px_16px_rgba(78,63,224,0.24)]'
                : 'bg-[var(--color-surface-subtle)] border-[var(--color-border)] text-[var(--color-text-main)] hover:bg-[var(--color-surface-hover)]',
            )}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLanguage('mr')}
            className={cn(
              'px-4 py-3 rounded-2xl border text-sm font-medium marathi-text transition-all cursor-pointer',
              language === 'mr'
                ? 'bg-[#4E3FE0] border-[#4E3FE0] text-white shadow-[0_6px_16px_rgba(78,63,224,0.24)]'
                : 'bg-[var(--color-surface-subtle)] border-[var(--color-border)] text-[var(--color-text-main)] hover:bg-[var(--color-surface-hover)]',
            )}
          >
            मराठी
          </button>
        </div>
      </GlassCard>

      {/* Performance & Glass Blur Mode */}
      <GlassCard padding="md" className="space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-[var(--color-cyan-soft)] border border-[#0CB8F2]/25 text-[var(--color-text-main)] flex items-center justify-center shrink-0">
            <Sliders className="h-4.5 w-4.5 text-[#0CB8F2]" />
          </div>
          <div>
            <h2 className="text-base font-medium text-[var(--color-text-main)]">
              {t.settings.performanceTitle}
            </h2>
          </div>
        </div>

        <label className="flex items-center justify-between gap-4 rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-3.5 cursor-pointer">
          <div>
            <div className="text-sm font-medium text-[var(--color-text-main)]">
              {t.settings.reducedBlurLabel}
            </div>
            <div className="text-xs text-[var(--color-text-muted)] mt-0.5">
              {t.settings.reducedBlurDesc}
            </div>
          </div>
          <input
            type="checkbox"
            checked={reducedBlur}
            onChange={(e) => setReducedBlur(e.target.checked)}
            className="h-5 w-5 accent-[#4E3FE0] cursor-pointer shrink-0"
          />
        </label>
      </GlassCard>

      {/* Dataset & Offline Storage Status */}
      <GlassCard padding="md" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[var(--color-indigo-soft)] text-[var(--color-primary-text)] flex items-center justify-center shrink-0">
              <Database className="h-4.5 w-4.5" />
            </div>
            <h2 className="text-base font-medium text-[var(--color-text-main)]">
              {t.settings.datasetTitle}
            </h2>
          </div>
          <StatusBadge tone={integrity?.isValid ? 'emerald' : 'amber'}>
            {isOnline ? t.status.online : t.status.offline}
          </StatusBadge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-3">
            <div className="text-[var(--color-text-muted)]">{t.settings.datasetName}</div>
            <div className="font-medium text-[var(--color-text-main)] mt-0.5">
              {metadata?.dataset_name ?? t.common.notAvailable}
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-3">
            <div className="text-[var(--color-text-muted)]">{t.settings.storageEngine}</div>
            <div className="font-medium text-[var(--color-text-main)] mt-0.5">
              {storageEngine ?? t.common.notAvailable}
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-3">
            <div className="text-[var(--color-text-muted)]">{t.settings.datasetCreated}</div>
            <div className="font-medium text-[var(--color-text-main)] mt-0.5">
              {metadata?.created_utc ?? t.common.notAvailable}
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-3">
            <div className="text-[var(--color-text-muted)]">{t.settings.datasetVersion}</div>
            <div className="font-medium text-[var(--color-text-main)] mt-0.5">
              1.0 (KMT Official Timetable)
            </div>
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-[var(--color-text-muted)] mb-2">
            {t.settings.recordCounts}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-3 text-center">
              <div className="text-lg font-semibold text-[var(--color-text-main)] tabular-nums">
                {integrity?.stopCount ?? 0}
              </div>
              <div className="text-[11px] text-[var(--color-text-muted)]">
                {t.settings.stopsCount}
              </div>
            </div>
            <div className="rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-3 text-center">
              <div className="text-lg font-semibold text-[var(--color-text-main)] tabular-nums">
                {integrity?.routeCount ?? 0}
              </div>
              <div className="text-[11px] text-[var(--color-text-muted)]">
                {t.settings.routesCount}
              </div>
            </div>
            <div className="rounded-2xl bg-[var(--color-indigo-soft)] border border-[#4E3FE0]/25 p-3 text-center">
              <div className="text-lg font-semibold text-[var(--color-primary-text)] tabular-nums">
                {integrity?.departureCount ?? 0}
              </div>
              <div className="text-[11px] text-[var(--color-text-muted)]">
                {t.settings.departuresCount}
              </div>
            </div>
            <div className="rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-3 text-center">
              <div className="text-lg font-semibold text-[var(--color-text-main)] tabular-nums">
                {integrity?.noteCount ?? 0}
              </div>
              <div className="text-[11px] text-[var(--color-text-muted)]">
                {t.settings.notesCount}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <GlassButton
            variant="secondary"
            size="sm"
            onClick={handleReverify}
            disabled={verifying}
          >
            <RefreshCw className={cn('h-3.5 w-3.5', verifying && 'animate-spin')} />
            <span>{t.settings.reverifyBtn}</span>
          </GlassButton>

          {verifiedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              {t.settings.reverifySuccess}
            </span>
          )}
        </div>
      </GlassCard>

      {/* Location Permission */}
      <GlassCard padding="md" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[var(--color-indigo-soft)] text-[var(--color-primary-text)] flex items-center justify-center shrink-0">
              <LocateFixed className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-medium text-[var(--color-text-main)]">
                {t.settings.locationTitle}
              </h2>
              <p className="text-xs text-[var(--color-text-muted)]">
                {t.settings.locationDesc}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            <span className="text-[var(--color-text-muted)]">
              {t.settings.locationStatusLabel}:{' '}
            </span>
            <strong className="text-[var(--color-text-main)] uppercase">
              {locationPermission}
            </strong>
          </div>
          <GlassButton
            variant="secondary"
            size="sm"
            onClick={() => void checkLocationStatus()}
          >
            {t.settings.checkPermissionBtn}
          </GlassButton>
        </div>

        <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
          {t.settings.coordsReadyNote}
        </p>
      </GlassCard>

      {/* About Application */}
      <GlassCard variant="muted" padding="md" className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-[var(--color-text-main)]">
            <Info className="h-4 w-4 text-[#0CB8F2]" />
            <span>{t.settings.appInfoTitle}</span>
          </div>
          <StatusBadge tone="indigo">
            {t.settings.appVersionLabel} {appVersion.version}
          </StatusBadge>
        </div>
        <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
          {t.settings.appInfoDesc}
        </p>
        <div className="text-[11px] text-[var(--color-text-muted)] font-mono">
          {t.settings.pwaBuildLabel}: {appVersion.buildId}
        </div>
      </GlassCard>
    </div>
  );
}
