import { Capacitor } from '@capacitor/core';
import {
  CheckCircle2,
  Download,
  FileArchive,
  Info,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getTranslations } from '@/i18n/translations';
import { useAppStore } from '@/store/useAppStore';

export function DownloadAppPage() {
  const { language } = useAppStore();
  const t = getTranslations(language);
  const isNative = Capacitor.isNativePlatform();

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-text-main)]">
          {t.download.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          {t.download.subtitle}
        </p>
      </div>

      {isNative && (
        <GlassCard variant="muted" padding="sm">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--color-text-main)]">
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500 shrink-0" />
            <span>{t.download.alreadyNativeNotice}</span>
          </div>
        </GlassCard>
      )}

      {/* Primary APK Download Glass Card */}
      <GlassCard variant="elevated" padding="lg" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <img
            src="/icons/favicon.svg"
            alt="AapliBus Android App"
            className="h-16 w-16 rounded-2xl object-cover shadow-[0_8px_24px_rgba(78,63,224,0.16)] border border-[var(--color-border)] bg-white shrink-0"
          />
          <div className="min-w-0 flex-1 space-y-1.5">
            <h2 className="text-lg sm:text-xl font-semibold text-[var(--color-text-main)]">
              {t.download.cardTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--color-text-muted)] leading-relaxed">
              {t.download.cardDesc}
            </p>
          </div>
        </div>

        {/* File Info Badges */}
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone="indigo">
            <Smartphone className="h-3 w-3" />
            {t.download.platformLabel}
          </StatusBadge>
          <StatusBadge tone="cyan">
            <FileArchive className="h-3 w-3" />
            {t.download.fileLabel} • {t.download.sizeLabel}
          </StatusBadge>
          <StatusBadge tone="emerald">
            <ShieldCheck className="h-3 w-3" />
            {t.download.offlineBadge}
          </StatusBadge>
        </div>

        {/* Download CTA */}
        <div className="pt-1 space-y-2.5">
          <a
            href="/apk/AapliBus.apk"
            download="AapliBus.apk"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2.5 min-h-12 px-6 rounded-2xl font-medium text-base bg-[#4E3FE0] text-white shadow-[0_8px_20px_rgba(78,63,224,0.26)] hover:bg-[#3B2BB5] active:bg-[#2F2196] active:scale-[0.98] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E3FE0]/45"
          >
            <Download className="h-4.5 w-4.5" />
            <span>{t.download.downloadBtn}</span>
          </a>
          <p className="text-xs text-[var(--color-text-muted)]">
            {t.download.directLinkHint}
          </p>
        </div>
      </GlassCard>

      {/* Step-by-Step APK Installation Guide */}
      <GlassCard padding="lg" className="space-y-4">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-[var(--color-text-main)]">
            {t.download.guideTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--color-text-muted)] mt-0.5">
            {t.download.guideSubtitle}
          </p>
        </div>

        <ol className="space-y-3">
          {t.download.steps.map((step, index) => (
            <li
              key={step.title}
              className="rounded-2xl bg-[var(--color-surface-subtle)] border border-[var(--color-border)] p-4 flex items-start gap-3.5"
            >
              <div className="h-7 w-7 rounded-full bg-[var(--color-indigo-soft)] text-[var(--color-primary-text)] font-semibold text-xs flex items-center justify-center shrink-0 mt-0.5 border border-[#4E3FE0]/20">
                {index + 1}
              </div>
              <div className="min-w-0 space-y-1">
                <h3 className="text-sm font-semibold text-[var(--color-text-main)]">
                  {step.title}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--color-text-muted)] leading-relaxed">
                  {step.desc}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </GlassCard>

      {/* Helpful Notes */}
      <GlassCard variant="muted" padding="md" className="space-y-2.5">
        <div className="flex items-center gap-2 text-sm font-medium text-[var(--color-text-main)]">
          <Info className="h-4 w-4 text-[#0CB8F2] shrink-0" />
          <span>{t.download.notesTitle}</span>
        </div>
        <ul className="space-y-1.5 text-xs sm:text-sm text-[var(--color-text-muted)] leading-relaxed list-disc pl-5">
          {t.download.notesList.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </GlassCard>
    </div>
  );
}
