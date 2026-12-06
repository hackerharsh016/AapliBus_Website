import * as React from 'react';
import {
  CheckCircle2,
  Database,
  Globe,
  Info,
  LocateFixed,
  RefreshCw,
  Sliders,
} from 'lucide-react';
import { GlassButton } from '@/components/ui/GlassButton';
import { GlassCard } from '@/components/ui/GlassCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getTranslations } from '@/i18n/translations';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';

export function SettingsPage() {
  const {
    language,
    setLanguage,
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

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
          {t.settings.title}
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">{t.settings.subtitle}</p>
      </div>

      {/* Language Selection */}
      <GlassCard padding="md" className="space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-[#EEECFF] text-[#4E3FE0] flex items-center justify-center shrink-0">
            <Globe className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-medium text-[#0F172A]">
              {t.settings.languageTitle}
            </h2>
            <p className="text-xs text-[#64748B]">{t.settings.languageDesc}</p>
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
                : 'bg-white/70 border-[#E2E8F0] text-[#0F172A] hover:bg-white',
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
                : 'bg-white/70 border-[#E2E8F0] text-[#0F172A] hover:bg-white',
            )}
          >
            मराठी
          </button>
        </div>
      </GlassCard>

      {/* Performance & Glass Blur Mode */}
      <GlassCard padding="md" className="space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-[#E5F8FF] border border-[#0CB8F2]/25 text-[#0F172A] flex items-center justify-center shrink-0">
            <Sliders className="h-4.5 w-4.5 text-[#0CB8F2]" />
          </div>
          <div>
            <h2 className="text-base font-medium text-[#0F172A]">
              {t.settings.performanceTitle}
            </h2>
          </div>
        </div>

        <label className="flex items-center justify-between gap-4 rounded-2xl bg-white/60 border border-[#E2E8F0] p-3.5 cursor-pointer">
          <div>
            <div className="text-sm font-medium text-[#0F172A]">
              {t.settings.reducedBlurLabel}
            </div>
            <div className="text-xs text-[#64748B] mt-0.5">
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
            <div className="h-9 w-9 rounded-xl bg-[#EEECFF] text-[#4E3FE0] flex items-center justify-center shrink-0">
              <Database className="h-4.5 w-4.5" />
            </div>
            <h2 className="text-base font-medium text-[#0F172A]">
              {t.settings.datasetTitle}
            </h2>
          </div>
          <StatusBadge tone={integrity?.isValid ? 'emerald' : 'amber'}>
            {isOnline ? t.status.online : t.status.offline}
          </StatusBadge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-2xl bg-white/60 border border-[#E2E8F0] p-3">
            <div className="text-[#64748B]">{t.settings.datasetName}</div>
            <div className="font-medium text-[#0F172A] mt-0.5">
              {metadata?.dataset_name ?? t.common.notAvailable}
            </div>
          </div>
          <div className="rounded-2xl bg-white/60 border border-[#E2E8F0] p-3">
            <div className="text-[#64748B]">{t.settings.storageEngine}</div>
            <div className="font-medium text-[#0F172A] mt-0.5">
              {storageEngine ?? t.common.notAvailable}
            </div>
          </div>
          <div className="rounded-2xl bg-white/60 border border-[#E2E8F0] p-3">
            <div className="text-[#64748B]">{t.settings.datasetCreated}</div>
            <div className="font-medium text-[#0F172A] mt-0.5">
              {metadata?.created_utc ?? t.common.notAvailable}
            </div>
          </div>
          <div className="rounded-2xl bg-white/60 border border-[#E2E8F0] p-3">
            <div className="text-[#64748B]">{t.settings.datasetVersion}</div>
            <div className="font-medium text-[#0F172A] mt-0.5">
              1.0 (KMT Official Timetable)
            </div>
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-[#64748B] mb-2">
            {t.settings.recordCounts}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-2xl bg-white/75 border border-[#E2E8F0] p-3 text-center">
              <div className="text-lg font-semibold text-[#0F172A] tabular-nums">
                {integrity?.stopCount ?? 0}
              </div>
              <div className="text-[11px] text-[#64748B]">
                {t.settings.stopsCount}
              </div>
            </div>
            <div className="rounded-2xl bg-white/75 border border-[#E2E8F0] p-3 text-center">
              <div className="text-lg font-semibold text-[#0F172A] tabular-nums">
                {integrity?.routeCount ?? 0}
              </div>
              <div className="text-[11px] text-[#64748B]">
                {t.settings.routesCount}
              </div>
            </div>
            <div className="rounded-2xl bg-[#EEECFF]/70 border border-[#4E3FE0]/20 p-3 text-center">
              <div className="text-lg font-semibold text-[#4E3FE0] tabular-nums">
                {integrity?.departureCount ?? 0}
              </div>
              <div className="text-[11px] text-[#64748B]">
                {t.settings.departuresCount}
              </div>
            </div>
            <div className="rounded-2xl bg-white/75 border border-[#E2E8F0] p-3 text-center">
              <div className="text-lg font-semibold text-[#0F172A] tabular-nums">
                {integrity?.noteCount ?? 0}
              </div>
              <div className="text-[11px] text-[#64748B]">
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
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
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
            <div className="h-9 w-9 rounded-xl bg-[#EEECFF] text-[#4E3FE0] flex items-center justify-center shrink-0">
              <LocateFixed className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-medium text-[#0F172A]">
                {t.settings.locationTitle}
              </h2>
              <p className="text-xs text-[#64748B]">{t.settings.locationDesc}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white/60 border border-[#E2E8F0] p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            <span className="text-[#64748B]">{t.settings.locationStatusLabel}: </span>
            <strong className="text-[#0F172A] uppercase">{locationPermission}</strong>
          </div>
          <GlassButton
            variant="secondary"
            size="sm"
            onClick={() => void checkLocationStatus()}
          >
            {t.settings.checkPermissionBtn}
          </GlassButton>
        </div>

        <p className="text-xs text-[#64748B] leading-relaxed">
          {t.settings.coordsReadyNote}
        </p>
      </GlassCard>

      {/* About Application */}
      <GlassCard variant="muted" padding="md" className="space-y-1.5">
        <div className="flex items-center gap-2 text-sm font-medium text-[#0F172A]">
          <Info className="h-4 w-4 text-[#0CB8F2]" />
          <span>{t.settings.appInfoTitle}</span>
        </div>
        <p className="text-xs text-[#64748B] leading-relaxed">
          {t.settings.appInfoDesc}
        </p>
      </GlassCard>
    </div>
  );
}
